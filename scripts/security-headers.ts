// 页面的内容安全策略。镜像里的 nginx(deploy/nginx/security-headers.conf)和 vite preview 使用同一份,
// scripts/security-headers.test.ts 检查两者一致。
// Ant Design 在运行时插入 <style>,style-src 只能放开 'unsafe-inline'。脚本仍然只允许同源,
// 所以 index.html 里不能有内联脚本。
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
