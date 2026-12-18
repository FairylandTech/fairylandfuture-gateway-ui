// 在页面第一次绘制之前执行,不能依赖打包后的代码。
// 存储的 key 和取值与 src/shared/theme/theme-preference.ts 保持一致,src/shared/theme/boot-script.test.ts 会检查。
(function () {
  var root = document.documentElement;
  var preference = 'system';
  try {
    var stored = window.localStorage.getItem('fairyland-gateway:theme');
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      preference = stored;
    }
  } catch (error) {
    // 浏览器禁用了存储时跟随系统
  }
  var isDark =
    preference === 'dark' ||
    (preference === 'system' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = isDark ? 'dark' : 'light';
  root.style.colorScheme = isDark ? 'dark' : 'light';
  // 地址是语言的唯一依据
  if (/^\/zh-CN(\/|$)/i.test(window.location.pathname)) {
    root.lang = 'zh-CN';
  }
})();
