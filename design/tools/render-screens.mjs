#!/usr/bin/env node
// 由 design/canvas/ 里的画布源文件生成 design/screens/ 里可以直接打开的画面。
//
//   node design/tools/render-screens.mjs
//
// 画布源文件(*.dc.html)是模板加一小段逻辑,离开 Claude 的设计画布不能直接打开。这个脚本为每张画板生成:
//   - 一个 HTML 文件,里面是初始状态的静态内容(不开脚本也能看,也方便阅读结构和文案);
//   - 每个组件一个脚本(screens/js/c/),页面加载后由 runtime.js 接管,点击和输入都能用。
// 只依赖 Node,没有第三方依赖。screens/ 整个目录都是生成的,不要手改。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CANVAS = path.join(HERE, '..', 'canvas');
const OUT = path.join(HERE, '..', 'screens');

// “跟随系统”在生成静态内容时按亮色处理。
globalThis.matchMedia ??= () => ({ matches: false });
// 运行时是一个普通脚本,浏览器和这里共用同一份。
new Function(fs.readFileSync(path.join(HERE, 'runtime.js'), 'utf8')).call(globalThis);
const { DCR } = globalThis;

const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');

// ---- 读取画布源文件
const sources = new Map();
for (const file of fs.readdirSync(CANVAS)) {
  if (!file.endsWith('.dc.html')) continue;
  const stem = file.replace(/\.dc\.html$/, '');
  const html = fs.readFileSync(path.join(CANVAS, file), 'utf8');
  const declared = JSON.parse(html.match(/data-props='([^']*)'/)[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  const defaults = {};
  for (const [key, spec] of Object.entries(declared)) {
    if (key !== '$preview' && spec && 'default' in spec) defaults[key] = spec.default;
  }
  const template = html.match(/<x-dc>([\s\S]*?)<\/x-dc>/)[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '').trim();
  sources.set(stem, {
    stem,
    title: (html.match(/<title>([^<]*)<\/title>/) || [])[1] || stem,
    lang: (html.match(/<html lang="([^"]*)"/) || [])[1] || 'en',
    defaults,
    template,
    logic: html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1].trim(),
    imports: [...new Set([...template.matchAll(/<dc-import name="([^"]+)"/g)].map((m) => m[1]))],
  });
}
for (const source of sources.values()) {
  DCR.define(source.stem, {
    title: source.title,
    lang: source.lang,
    defaults: source.defaults,
    template: source.template,
    logic: new Function('DCLogic', `${source.logic}\nreturn Component;`),
  });
}

// 一张画板需要加载的全部组件:它自己,以及它直接或间接引用的。
function dependenciesOf(stem, seen = new Set()) {
  if (seen.has(stem)) return seen;
  for (const name of sources.get(stem).imports) dependenciesOf(name, seen);
  seen.add(stem);
  return seen;
}

function componentScript(source) {
  return `/* 由 design/tools/render-screens.mjs 根据 design/canvas/${source.stem}.dc.html 生成,不要手改。 */
DCR.define(${JSON.stringify(source.stem)}, {
title: ${JSON.stringify(source.title)},
lang: ${JSON.stringify(source.lang)},
defaults: ${JSON.stringify(source.defaults)},
template: ${JSON.stringify(source.template)},
logic: function (DCLogic) {
${source.logic}
return Component;
}
});
`;
}

function pageHtml(stem) {
  const page = DCR.renderStatic(stem);
  const scripts = ['js/runtime.js', ...[...dependenciesOf(stem)].map((name) => `js/c/${name}.js`)]
    .map((src) => `<script src="${src}"></script>`)
    .join('\n');
  return `<!doctype html>
<html lang="${page.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeText(page.title)} · Fairyland Gateway 设计稿</title>
<link rel="stylesheet" href="gw.css">
</head>
<body style="margin: 0">
<div id="dc-root">
${page.html}
</div>
${page.sprite}${scripts}
<script>DCR.mount(${JSON.stringify(stem)});</script>
</body>
</html>
`;
}

function indexHtml(index) {
  const firstPage = index.pages[0].id;
  const boardsOf = (pageId) => index.order
    .filter((file) => (index.boards[file].page || firstPage) === pageId)
    .map((file) => ({ file, stem: file.replace(/\.dc\.html$/, ''), ...index.boards[file] }));
  const THUMB = 360;
  const sections = index.pages.map((page) => {
    const cards = boardsOf(page.id).map((board) => {
      const scale = THUMB / board.w;
      const height = Math.min(Math.round(board.h * scale), 520);
      return `<a class="card" href="${board.stem}.html">
<span class="thumb" style="height: ${height}px"><iframe src="${board.stem}.html#thumb" loading="lazy" tabindex="-1" title="${escapeAttr(board.title || board.stem)}" style="width: ${board.w}px; height: ${board.h}px; transform: scale(${scale.toFixed(4)})"></iframe></span>
<span class="name">${escapeText(board.title || board.stem)}</span>
<span class="meta">${board.stem}.html · ${board.w} × ${board.h}</span>
</a>`;
    }).join('\n');
    return `<section id="${page.id}">
<h2>${escapeText(page.name)} <small>${boardsOf(page.id).length}</small></h2>
<div class="grid">
${cards}
</div>
</section>`;
  }).join('\n');
  const nav = index.pages.map((page) => `<a href="#${page.id}">${escapeText(page.name)}</a>`).join('\n');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Fairyland Gateway 管理前端 · 设计稿索引</title>
<style>
body { margin: 0; padding: 32px 40px 80px; background: #f3f4f8; color: #1a1b25; font: 14px/1.5714 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif; }
h1 { margin: 0 0 4px; font-size: 24px; line-height: 32px; }
p { margin: 0; color: #4c4f60; max-width: 760px; }
nav { display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 20px 0 8px; }
a { color: #5145c7; text-decoration: none; }
a:hover { color: #3f35a3; }
a:focus-visible { outline: 2px solid #5145c7; outline-offset: 2px; }
h2 { margin: 40px 0 16px; font-size: 16px; line-height: 24px; }
h2 small { margin-left: 4px; color: #686b7d; font-weight: 400; font-size: 14px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(${THUMB}px, 1fr)); gap: 24px 20px; align-items: start; }
.card { display: flex; flex-direction: column; gap: 4px; color: inherit; }
.thumb { display: block; width: ${THUMB}px; max-width: 100%; overflow: hidden; border: 1px solid #e4e5ec; border-radius: 8px; background: #fff; }
.thumb iframe { display: block; border: 0; transform-origin: 0 0; pointer-events: none; }
.name { margin-top: 4px; font-weight: 600; }
.meta { color: #686b7d; font-size: 12px; line-height: 20px; font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace; }
</style>
</head>
<body>
<h1>Fairyland Gateway 管理前端 · 设计稿</h1>
<p>全部画面,按画布的分页排列。点开后可以操作:按钮、表单、对话框、搜索、主题和语言切换都能用,页面之间的链接也能跳转。窄屏的画板请把浏览器窗口缩到对应宽度再看。由 <code>design/tools/render-screens.mjs</code> 生成,不要手改。</p>
<nav>
${nav}
</nav>
${sections}
</body>
</html>
`;
}

// ---- 生成
const index = JSON.parse(fs.readFileSync(path.join(CANVAS, 'canvas.json'), 'utf8'));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js', 'c'), { recursive: true });
fs.copyFileSync(path.join(CANVAS, 'gw.css'), path.join(OUT, 'gw.css'));
fs.writeFileSync(
  path.join(OUT, 'js', 'runtime.js'),
  `/* 由 design/tools/render-screens.mjs 从 design/tools/runtime.js 复制而来,不要改这一份。 */\n${fs.readFileSync(path.join(HERE, 'runtime.js'), 'utf8')}`,
);
for (const source of sources.values()) {
  fs.writeFileSync(path.join(OUT, 'js', 'c', `${source.stem}.js`), componentScript(source));
}
for (const file of index.order) {
  const stem = file.replace(/\.dc\.html$/, '');
  fs.writeFileSync(path.join(OUT, `${stem}.html`), pageHtml(stem));
}
fs.writeFileSync(path.join(OUT, 'index.html'), indexHtml(index));
console.log(`已生成 ${index.order.length} 张画面、${sources.size} 个组件脚本和 index.html → ${path.relative(process.cwd(), OUT) || '.'}`);
