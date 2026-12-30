import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

import { CONTENT_SECURITY_POLICY } from './scripts/security-headers.ts';

// 本机的 manager。pnpm dev 把接口和 API 文档转发过去,页面才能同源调用
const DEFAULT_DEV_API_TARGET = 'http://127.0.0.1:8088';
const MANAGER_PATHS = ['/api/', '/ui/docs', '/ui/api-docs', '/ui/swagger-ui/'];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const configuredTarget = env.VITE_DEV_API_TARGET ?? '';
  const apiTarget = configuredTarget === '' ? DEFAULT_DEV_API_TARGET : configuredTarget;

  return {
    plugins: [react()],
    resolve: {
      tsconfigPaths: true,
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: Object.fromEntries(
        MANAGER_PATHS.map((path) => [path, { target: apiTarget, changeOrigin: true }]),
      ),
    },
    preview: {
      port: 4173,
      strictPort: true,
      // 与镜像里 nginx 的安全响应头相同,用 pnpm preview 打开页面时,控制台会报出违反内容安全策略的写法
      headers: {
        'Content-Security-Policy': CONTENT_SECURITY_POLICY,
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      },
    },
    build: {
      target: 'es2023',
      sourcemap: false,
      // 不内联成 data: 地址,内容安全策略的 img-src 只允许同源
      assetsInlineLimit: 0,
      // Ant Design 单独成块,约 1 MB(gzip 后约 330 KB),各页面共用,浏览器缓存后不再下载
      chunkSizeWarningLimit: 1200,
      rolldownOptions: {
        output: {
          // 依赖单独成块,业务代码更新时浏览器可以继续使用缓存的依赖
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
              },
              {
                name: 'vendor-antd',
                test: /node_modules[\\/](antd|@ant-design|@rc-component|rc-[^\\/]+)[\\/]/,
              },
              { name: 'vendor', test: /node_modules[\\/]/ },
            ],
          },
        },
      },
    },
    test: {
      restoreMocks: true,
      projects: [
        {
          extends: true,
          test: {
            name: 'app',
            environment: 'jsdom',
            // 组件测试在 jsdom 里渲染完整的 Ant Design 组件,并发时单个测试可能超过默认的 5 秒
            testTimeout: 20_000,
            setupFiles: ['./src/test/setup.ts'],
            include: ['src/**/*.test.{ts,tsx}'],
            css: { modules: { classNameStrategy: 'non-scoped' } },
          },
        },
        {
          extends: true,
          test: {
            name: 'scripts',
            environment: 'node',
            include: ['scripts/**/*.test.ts'],
          },
        },
      ],
    },
  };
});
