/* 由 design/tools/render-screens.mjs 从 design/tools/runtime.js 复制而来,不要改这一份。 */
/* Fairyland Gateway 设计稿的小型运行时。
 *
 * 画布源文件(design/canvas/*.dc.html)是“模板 + 一小段逻辑”。这个文件做两件事:
 *   1. 把模板渲染成 HTML。生成脚本在 Node 里用它得到静态画面。
 *   2. 在浏览器里接管页面:响应点击和输入,状态变化后重新渲染,并只更新发生变化的节点。
 *
 * 源文件在 design/tools/runtime.js。design/screens/js/runtime.js 是生成时复制过去的,不要改那一份。
 * 不依赖任何第三方库。
 */
(function (global) {
  'use strict';

  const WHOLE_HOLE = /^\{\{([^}]+)\}\}$/;
  const definitions = new Map(); // 组件名 -> 定义
  const iconNames = new Map(); // 路径数据 -> Ant Design 图标组件名
  const iconPaths = new Map(); // 图标组件名 -> 路径数据

  // 画布运行时提供的基类。
  class DCLogic {
    constructor(props) { this.props = props; this.state = {}; }
    setState(patch) {
      this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state, this.props) : patch);
      if (this.__renderer) this.__renderer.schedule();
    }
    forceUpdate() { if (this.__renderer) this.__renderer.schedule(); }
  }

  const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');
  const decodeEntities = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const camelCase = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

  const attributesOf = (source) => {
    const attrs = {};
    const pattern = /([^\s=]+)="([^"]*)"/g;
    let m;
    while ((m = pattern.exec(source))) attrs[m[1]] = m[2];
    return attrs;
  };

  // 把模板拆成一棵树:<sc-if>、<sc-for>、<dc-import> 是节点,其余是文本。
  function parseTemplate(source, name) {
    const root = { type: 'root', children: [] };
    const stack = [root];
    const pattern = /<(sc-if|sc-for|dc-import)\b([^>]*)>|<\/(sc-if|sc-for|dc-import)>/g;
    let last = 0;
    let nextId = 0;
    let m;
    while ((m = pattern.exec(source))) {
      if (m.index > last) stack[stack.length - 1].children.push({ type: 'text', text: source.slice(last, m.index) });
      last = pattern.lastIndex;
      if (m[1]) {
        const node = { type: m[1], attrs: attributesOf(m[2]), children: [], id: nextId++ };
        stack[stack.length - 1].children.push(node);
        stack.push(node);
      } else {
        const open = stack.pop();
        if (open.type !== m[3]) throw new Error(name + ': </' + m[3] + '> 没有对应的开始标签');
      }
    }
    if (last < source.length) root.children.push({ type: 'text', text: source.slice(last) });
    if (stack.length !== 1) throw new Error(name + ': <' + stack[stack.length - 1].type + '> 没有结束标签');
    return root;
  }

  // 图标:源文件里每个图标是一段路径数据。按路径反查出 Ant Design 的组件名,
  // 画面里写成 <use href="#CheckCircleOutlined">,路径数据集中放在页面末尾。
  const antdIconName = (key) => {
    const filled = /Fill$/.test(key);
    const base = filled ? key.slice(0, -4) : key;
    return base.charAt(0).toUpperCase() + base.slice(1) + (filled ? 'Filled' : 'Outlined');
  };

  function define(name, definition) {
    const def = Object.assign({ defaults: {}, lang: 'en', title: name }, definition);
    def.name = name;
    def.tree = parseTemplate(def.template, name);
    def.Component = def.logic(DCLogic);
    const probe = new def.Component({});
    if (typeof probe._I === 'function') {
      const icons = probe._I();
      Object.keys(icons).forEach((key) => {
        const icon = antdIconName(key);
        iconNames.set(icons[key], icon);
        iconPaths.set(icon, icons[key]);
      });
    }
    definitions.set(name, def);
  }

  // {{a.b.c}}:先在循环变量里找,再在组件的渲染数据里找。
  function lookup(expression, scope) {
    const expr = expression.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    const parts = expr.split('.');
    let value;
    for (let i = scope.length - 1; i >= 0; i--) {
      if (parts[0] in scope[i]) { value = scope[i][parts[0]]; break; }
    }
    for (let i = 1; i < parts.length; i++) value = value == null ? undefined : value[parts[i]];
    return value;
  }
  const interpolate = (text, scope) => text.replace(/\{\{([^}]+)\}\}/g, (_, expr) => {
    const value = lookup(expr, scope);
    return value == null ? '' : String(value);
  });

  /* ---------- 渲染成 HTML ---------- */

  function Renderer(live) {
    this.live = live; // true:浏览器里,保留事件和组件状态;false:只要静态 HTML
    this.instances = new Map();
    this.handlers = [];
    this.usedIcons = new Map();
    this.seen = new Set();
    this.preferences = {};
  }

  Renderer.prototype.renderTag = function (name, rawAttrs, scope, state) {
    const out = [];
    let textareaValue = null;
    let controlled = false;
    const pattern = /([^\s=<>"]+)(?:="([^"]*)")?/g;
    let m;
    while ((m = pattern.exec(rawAttrs))) {
      let key = m[1];
      const raw = m[2];
      if (raw === undefined) { out.push(key); continue; }
      const whole = raw.match(WHOLE_HOLE);
      const dynamic = raw.indexOf('{{') !== -1;
      let value = whole ? lookup(whole[1], scope) : dynamic ? interpolate(raw, scope) : raw;
      if (/^on[A-Z]/.test(key)) {
        // 事件处理:静态画面里没有;浏览器里登记下来,由根节点统一分发
        if (this.live && typeof value === 'function') {
          out.push('data-dc-' + key.slice(2).toLowerCase() + '="' + (this.handlers.push(value) - 1) + '"');
        }
        continue;
      }
      if (typeof value === 'function' || value === undefined || value === null) continue;
      if (name === 'path' && key === 'd' && iconNames.has(value)) {
        const icon = iconNames.get(value);
        this.usedIcons.set(icon, value);
        state.closeAsUse = true;
        return '<use href="#' + icon + '">';
      }
      if (key === 'defaultValue') key = 'value';
      else if (whole && (key === 'value' || key === 'checked') && /^(input|textarea|select)$/.test(name)) controlled = true;
      if (key === 'value' && name === 'textarea') { textareaValue = String(value); continue; }
      if (key === 'value' && name === 'select') { state.select = String(value); continue; }
      if (key === 'href' && typeof value === 'string') value = value.replace(/\.dc\.html(?=$|#)/, '.html');
      if (typeof value === 'boolean') {
        if (/^(aria-|data-)/.test(key)) value = String(value);
        else { if (value) out.push(key); continue; }
      }
      out.push(key + '="' + (dynamic ? escapeAttr(value) : value) + '"');
    }
    if (name === 'option' && state.select !== undefined) {
      const optionValue = (rawAttrs.match(/value="([^"]*)"/) || [])[1];
      if (optionValue === state.select) out.push('selected');
    }
    if (this.live && controlled) {
      // 受控的输入:值由状态决定,更新节点时要同步到控件上
      out.push(name === 'select' ? 'data-dc-value="' + escapeAttr(state.select) + '"' : 'data-dc-controlled');
    }
    return '<' + name + (out.length ? ' ' + out.join(' ') : '') + '>' + (textareaValue !== null ? escapeText(textareaValue) : '');
  };

  Renderer.prototype.renderText = function (text, scope, state) {
    const plain = (part) => {
      if (state.closeAsUse) { part = part.replace('</path>', '</use>'); state.closeAsUse = false; }
      if (part.indexOf('</select>') !== -1) state.select = undefined;
      return part.replace(/\{\{([^}]+)\}\}/g, (_, expr) => {
        const value = lookup(expr, scope);
        return value == null ? '' : escapeText(value);
      });
    };
    const pattern = /<([a-zA-Z][\w-]*)((?:\s+[^\s=<>"]+(?:="[^"]*")?)*)\s*>/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = pattern.exec(text))) {
      out += plain(text.slice(last, m.index));
      last = pattern.lastIndex;
      out += this.renderTag(m[1], m[2], scope, state);
    }
    return out + plain(text.slice(last));
  };

  Renderer.prototype.renderNodes = function (nodes, scope, state, key, loop) {
    let out = '';
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.type === 'text') {
        out += this.renderText(node.text, scope, state);
      } else if (node.type === 'sc-if') {
        const whole = node.attrs.value.match(WHOLE_HOLE);
        if (whole ? lookup(whole[1], scope) : node.attrs.value) out += this.renderNodes(node.children, scope, state, key, loop);
      } else if (node.type === 'sc-for') {
        const list = lookup(node.attrs.list.match(WHOLE_HOLE)[1], scope) || [];
        for (let index = 0; index < list.length; index++) {
          const frame = { $index: index };
          frame[node.attrs.as] = list[index];
          out += this.renderNodes(node.children, scope.concat([frame]), state, key, loop + '.' + index);
        }
      } else if (node.type === 'dc-import') {
        const props = {};
        Object.keys(node.attrs).forEach((attr) => {
          if (attr === 'name' || attr.indexOf('hint-') === 0) return;
          const raw = node.attrs[attr];
          const whole = raw.match(WHOLE_HOLE);
          const value = whole ? lookup(whole[1], scope) : raw.indexOf('{{') !== -1 ? interpolate(raw, scope) : decodeEntities(raw);
          if (value !== undefined) props[camelCase(attr)] = value;
        });
        // 被引用的组件拿不到自己声明的默认值,只拿到传进来的属性,和画布里一致
        out += this.renderComponent(node.attrs.name, props, key + '/' + node.id + loop, false);
      }
    }
    return out;
  };

  Renderer.prototype.renderComponent = function (name, props, key, isRoot) {
    const def = definitions.get(name);
    if (!def) throw new Error('没有加载组件 ' + name);
    let instance;
    if (this.live) {
      instance = this.instances.get(key);
      if (!instance || instance.constructor !== def.Component) {
        instance = new def.Component(props);
        instance.__renderer = this;
        this.instances.set(key, instance);
        this.seedPreferences(instance, props, isRoot);
      } else {
        instance.props = props;
      }
      this.seen.add(key);
    } else {
      instance = new def.Component(props);
    }
    return this.renderNodes(def.tree.children, [instance.renderVals()], {}, key, '');
  };

  // 主题和语言跟着链接带到下一个画面(见 decorateLink)。画板自己固定了主题或语言时,以画板为准。
  Renderer.prototype.seedPreferences = function (instance, props, isRoot) {
    if (typeof instance._b !== 'function') return;
    const seed = {};
    if (this.preferences.mode && (isRoot || props.mode === undefined)) seed.mode = this.preferences.mode;
    if (this.preferences.lang && (isRoot || props.lang === undefined)) seed.lang = this.preferences.lang;
    instance.state = Object.assign({}, instance.state, seed);
    if (!this.pageInstance) this.pageInstance = instance;
  };

  function sprite(icons) {
    const names = Array.from(icons.keys()).sort();
    if (!names.length) return '';
    return '<svg id="dc-sprite" width="0" height="0" style="position: absolute" aria-hidden="true">\n' +
      names.map((icon) => '<symbol id="' + icon + '" viewBox="64 64 896 896"><path d="' + icons.get(icon) + '"></path></symbol>').join('\n') +
      '\n</svg>\n';
  }

  // 生成脚本用:一张画板的静态 HTML 和它用到的图标。
  function renderStatic(name) {
    const def = definitions.get(name);
    const renderer = new Renderer(false);
    const html = renderer.renderComponent(name, Object.assign({}, def.defaults), 'root', true);
    return { html: html, sprite: sprite(renderer.usedIcons), title: def.title, lang: def.lang };
  }

  /* ---------- 浏览器:只更新变化的节点 ---------- */

  // 兄弟节点靠“标签名 + id + 第一个类名”对应。第一个类名是组件的类(alert、fi、inp…),不随状态变化,
  // 所以前面插入或删掉一个提示条时,后面的输入框还是原来的节点,焦点和光标不会丢。
  const signature = (node) => (node.nodeType === 1
    ? node.nodeName + '|' + (node.id || '') + '|' + ((node.getAttribute('class') || '').split(' ')[0])
    : '#' + node.nodeType);

  function morphChildren(oldParent, newParent) {
    let old = oldParent.firstChild;
    const incoming = Array.prototype.slice.call(newParent.childNodes);
    for (let i = 0; i < incoming.length; i++) {
      const next = incoming[i];
      const wanted = signature(next);
      let match = old;
      while (match && signature(match) !== wanted) match = match.nextSibling;
      if (match) {
        while (old !== match) { const skipped = old; old = old.nextSibling; oldParent.removeChild(skipped); }
        morphNode(match, next);
        old = match.nextSibling;
      } else {
        oldParent.insertBefore(next, old);
      }
    }
    while (old) { const extra = old; old = old.nextSibling; oldParent.removeChild(extra); }
  }

  function morphNode(old, next) {
    if (old.nodeType !== 1) {
      if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
      return;
    }
    const nextAttrs = next.attributes;
    for (let i = 0; i < nextAttrs.length; i++) {
      if (old.getAttribute(nextAttrs[i].name) !== nextAttrs[i].value) old.setAttribute(nextAttrs[i].name, nextAttrs[i].value);
    }
    const oldAttrs = Array.prototype.slice.call(old.attributes);
    for (let i = 0; i < oldAttrs.length; i++) {
      const attr = oldAttrs[i].name;
      if (next.hasAttribute(attr)) continue;
      if (attr === 'open' && old.nodeName === 'DETAILS') continue; // 展开状态是用户点出来的,不在模板里
      old.removeAttribute(attr);
    }
    const tag = old.nodeName;
    if (next.hasAttribute('data-dc-controlled')) {
      if (tag === 'TEXTAREA') {
        if (old.value !== next.textContent) old.value = next.textContent;
        return;
      }
      if (old.type === 'checkbox' || old.type === 'radio') old.checked = next.hasAttribute('checked');
      else { const value = next.getAttribute('value') || ''; if (old.value !== value) old.value = value; }
    }
    morphChildren(old, next);
    if (tag === 'SELECT' && next.hasAttribute('data-dc-value')) old.value = next.getAttribute('data-dc-value');
  }

  /* ---------- 浏览器:接管页面 ---------- */

  function mount(name, rootElement) {
    const doc = global.document;
    const root = rootElement || doc.getElementById('dc-root');
    const def = definitions.get(name);
    if (!root || !def) return null;
    // 索引页的缩略图带 #thumb,只显示静态画面,不运行脚本
    if (global.location && global.location.hash === '#thumb') return null;

    const renderer = new Renderer(true);
    const query = new URLSearchParams(global.location ? global.location.search : '');
    if (/^(light|dark|system)$/.test(query.get('mode') || '')) renderer.preferences.mode = query.get('mode');
    if (/^(en|zh)$/.test(query.get('lang') || '')) renderer.preferences.lang = query.get('lang');
    const rootProps = Object.assign({}, def.defaults);

    renderer.render = function () {
      renderer.pending = false;
      renderer.handlers = [];
      renderer.seen = new Set();
      renderer.usedIcons = new Map();
      const html = renderer.renderComponent(name, rootProps, 'root', true);
      renderer.instances.forEach((instance, key) => {
        if (renderer.seen.has(key)) return;
        if (typeof instance.componentWillUnmount === 'function') instance.componentWillUnmount();
        renderer.instances.delete(key);
      });
      const focused = describeFocus(root, doc.activeElement);
      const holder = doc.createElement('template');
      holder.innerHTML = html;
      morphChildren(root, holder.content);
      syncSprite(doc, renderer.usedIcons);
      restoreFocus(root, doc, focused);
    };
    renderer.schedule = function () {
      if (renderer.pending) return;
      renderer.pending = true;
      Promise.resolve().then(renderer.render);
    };

    const dispatch = (type, event, accept) => {
      const start = event.target && event.target.nodeType === 1 ? event.target : event.target && event.target.parentElement;
      const element = start && start.closest('[data-dc-' + type + ']');
      if (!element || !root.contains(element) || (accept && !accept(element))) return false;
      const handler = renderer.handlers[Number(element.getAttribute('data-dc-' + type))];
      if (typeof handler !== 'function') return false;
      handler({
        type: event.type,
        target: event.target,
        currentTarget: element,
        key: event.key,
        nativeEvent: event,
        preventDefault: () => event.preventDefault(),
        stopPropagation: () => event.stopPropagation(),
      });
      return true;
    };
    const isToggle = (element) => element.nodeName === 'SELECT' || element.type === 'checkbox' || element.type === 'radio';
    root.addEventListener('click', (event) => {
      decorateLink(renderer, event);
      dispatch('click', event);
    });
    // 文本输入每敲一个字触发一次;复选框、单选框、下拉框在选择变化时触发
    root.addEventListener('input', (event) => dispatch('change', event, (element) => !isToggle(element)));
    root.addEventListener('change', (event) => dispatch('change', event, isToggle));
    // 组件自己处理过的按键(例如搜索框里的 Esc)不再交给下面的全局快捷键
    root.addEventListener('keydown', (event) => { if (dispatch('keydown', event)) event.dcHandled = true; });

    doc.addEventListener('keydown', (event) => {
      if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 'k') {
        // 全局搜索的快捷键
        const search = root.querySelector('.tb-search');
        if (search) { event.preventDefault(); search.click(); }
      } else if (event.key === 'Escape' && !event.dcHandled) {
        closeTopLayer(root);
      }
    });

    renderer.render();
    return renderer;
  }

  // Esc 关掉最上面的一层:下拉菜单,或者有关闭按钮、取消按钮的对话框。
  // “只显示一次”的密钥对话框两者都没有,所以关不掉,这正是设计的要求。
  function closeTopLayer(root) {
    const masks = root.querySelectorAll('.mask');
    const mask = masks[masks.length - 1];
    const target = mask
      ? mask.querySelector('.modal-t > .btn-ic') || mask.querySelector('.dd-x') || mask.querySelector('.modal-f > .btn-d')
      : root.querySelector('.dd-x, .drw-x');
    if (target) target.click();
  }

  // 点击站内链接时,把当前的主题和语言带到下一个画面。
  function decorateLink(renderer, event) {
    const start = event.target && event.target.nodeType === 1 ? event.target : null;
    const link = start && start.closest('a[href]');
    const page = renderer.pageInstance;
    if (!link || !page) return;
    const href = link.getAttribute('href');
    if (!/^[\w.-]+\.html$/.test(href)) return;
    const current = page._b();
    const query = [];
    if (current.modePref !== 'light') query.push('mode=' + current.modePref);
    if (current.lang !== 'en') query.push('lang=' + current.lang);
    if (query.length) link.setAttribute('href', href + '?' + query.join('&'));
  }

  function syncSprite(doc, icons) {
    let holder = doc.getElementById('dc-sprite');
    icons.forEach((pathData, icon) => {
      if (doc.getElementById(icon)) return;
      if (!holder) {
        holder = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
        holder.setAttribute('id', 'dc-sprite');
        holder.setAttribute('width', '0');
        holder.setAttribute('height', '0');
        holder.setAttribute('aria-hidden', 'true');
        holder.style.position = 'absolute';
        doc.body.appendChild(holder);
      }
      const symbol = doc.createElementNS('http://www.w3.org/2000/svg', 'symbol');
      symbol.setAttribute('id', icon);
      symbol.setAttribute('viewBox', '64 64 896 896');
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', pathData);
      symbol.appendChild(path);
      holder.appendChild(symbol);
    });
  }

  // 万一正在输入的控件被换成了新节点,按“标签 + 名称”找回它并恢复光标。
  const focusKey = (element) => element.nodeName + '|' + (element.id || '') + '|' + (element.getAttribute('aria-label') || '') + '|' + (element.getAttribute('placeholder') || '');
  function describeFocus(root, element) {
    if (!element || element === root || !root.contains(element)) return null;
    const key = focusKey(element);
    const same = Array.prototype.filter.call(root.querySelectorAll(element.nodeName), (candidate) => focusKey(candidate) === key);
    let selection = null;
    try { selection = [element.selectionStart, element.selectionEnd]; } catch (error) { selection = null; }
    return { element: element, key: key, index: same.indexOf(element), selection: selection };
  }
  function restoreFocus(root, doc, focused) {
    if (!focused || root.contains(focused.element)) return;
    const tag = focused.key.split('|')[0];
    const same = Array.prototype.filter.call(root.querySelectorAll(tag), (candidate) => focusKey(candidate) === focused.key);
    const target = same[focused.index] || same[0];
    if (!target) return;
    target.focus();
    if (focused.selection && focused.selection[0] != null) {
      try { target.setSelectionRange(focused.selection[0], focused.selection[1]); } catch (error) { /* 这种输入框不支持设置光标 */ }
    }
  }

  global.DCR = { define: define, mount: mount, renderStatic: renderStatic, DCLogic: DCLogic };
})(typeof globalThis !== 'undefined' ? globalThis : this);
