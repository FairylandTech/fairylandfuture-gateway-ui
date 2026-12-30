import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  ADMIN_USER,
  apiFailure,
  apiSuccess,
  meHandler,
  REGULAR_USER,
  systemStatusHandler,
} from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderApp } from '@/test/render-app';

const KEYS = { gwk_admin_key: ADMIN_USER, gwk_user_key: REGULAR_USER };
const SESSION_STORAGE_KEY = 'fairyland-gateway:session';

function saveSession(storage: Storage, apiKey: keyof typeof KEYS) {
  storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ apiKey, user: KEYS[apiKey] }));
}

async function signIn(apiKey: string, { isRemembered = false } = {}) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('API key'), apiKey);
  if (isRemembered) {
    await user.click(screen.getByRole('checkbox', { name: 'Remember me on this device' }));
  }
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

function mainNavigation() {
  return within(screen.getByRole('navigation', { name: 'Main navigation' }));
}

describe('登录', () => {
  it('没有登录时跳到登录页,登录后回到原来的地址', async () => {
    server.use(meHandler(KEYS), systemStatusHandler);
    renderApp('/upstreams?tab=all');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(new URLSearchParams(window.location.search).get('redirect')).toBe('/upstreams?tab=all');

    await signIn('  gwk_admin_key  ');

    await waitFor(() => expect(window.location.pathname).toBe('/upstreams'));
    expect(window.location.search).toBe('?tab=all');
    await waitFor(() => expect(document.title).toBe('Upstreams · FairylandFuture Gateway'));
  });

  it('错误的密钥:说明原因,停留在登录页', async () => {
    server.use(meHandler(KEYS));
    renderApp('/login');

    await signIn('gwk_wrong_key');

    expect(await screen.findByText('That key didn’t work')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('只接受可见的 ASCII 字符,不发请求', async () => {
    renderApp('/login');
    await signIn('gwk_密钥');
    expect(
      await screen.findByText(
        'An API key only has visible ASCII characters, with no spaces inside.',
      ),
    ).toBeInTheDocument();
  });

  it('不勾选“记住我”时密钥存在 sessionStorage,勾选后存在 localStorage', async () => {
    server.use(meHandler(KEYS), systemStatusHandler);
    const first = renderApp('/login');
    await signIn('gwk_admin_key');
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toContain('gwk_admin_key');
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    first.unmount();
    window.sessionStorage.clear();

    renderApp('/login');
    await signIn('gwk_user_key', { isRemembered: true });
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toContain('gwk_user_key');
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('打开页面时用保存的密钥验证,失效时清除并说明', async () => {
    server.use(meHandler({}));
    saveSession(window.localStorage, 'gwk_admin_key');
    renderApp('/sites');

    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('任何请求返回 401:回到登录页并说明,登录后回到原来的页面', async () => {
    let isKeyValid = true;
    server.use(
      http.get('*/api/v1/me', ({ request }) =>
        isKeyValid || request.headers.get('Authorization') === 'Bearer gwk_new_key'
          ? apiSuccess(ADMIN_USER)
          : apiFailure(401, 'UNAUTHORIZED'),
      ),
      http.get('*/api/v1/system/status', () => {
        isKeyValid = false;
        return apiFailure(401, 'UNAUTHORIZED');
      }),
    );
    saveSession(window.sessionStorage, 'gwk_admin_key');
    renderApp('/audit-logs');

    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();

    await signIn('gwk_new_key');
    await waitFor(() => expect(window.location.pathname).toBe('/audit-logs'));
  });
});

describe('权限', () => {
  it('管理员看到系统管理的导航', async () => {
    server.use(meHandler(KEYS), systemStatusHandler);
    saveSession(window.sessionStorage, 'gwk_admin_key');
    renderApp('/');

    expect(await screen.findByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    for (const name of [
      'Overview',
      'Sites',
      'Upstreams',
      'API Keys',
      'Users',
      'Audit Logs',
      'System Status',
    ]) {
      expect(mainNavigation().getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
    }
    expect(await screen.findByRole('link', { name: 'System status: Healthy' })).toBeInTheDocument();
  });

  it('普通用户看不到管理员的导航,直接输入地址时显示没有权限,不发请求', async () => {
    const requests: string[] = [];
    server.use(meHandler(KEYS));
    server.events.on('request:start', ({ request }) => {
      requests.push(new URL(request.url).pathname);
    });
    saveSession(window.sessionStorage, 'gwk_user_key');
    renderApp('/users');

    expect(
      await screen.findByRole('heading', { name: 'You don’t have access to this page' }),
    ).toBeInTheDocument();
    expect(mainNavigation().queryByRole('link', { name: /Users/ })).not.toBeInTheDocument();
    expect(mainNavigation().getByRole('link', { name: /Sites/ })).toBeInTheDocument();
    expect(requests).toEqual(['/api/v1/me']);
    server.events.removeAllListeners();
  });
});

describe('语言', () => {
  it('中文在 /zh-CN 下,切换语言时路径和查询参数不变', async () => {
    server.use(meHandler(KEYS), systemStatusHandler);
    saveSession(window.sessionStorage, 'gwk_admin_key');
    renderApp('/zh-CN/upstreams?q=order');

    expect(await screen.findByRole('navigation', { name: '主导航' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('zh-CN');
    await waitFor(() => expect(document.title).toBe('后端 · FairylandFuture Gateway'));

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: '语言:简体中文' }));
    await user.click(await screen.findByRole('menuitem', { name: 'English' }));

    await waitFor(() => expect(window.location.pathname).toBe('/upstreams'));
    expect(window.location.search).toBe('?q=order');
    expect(await screen.findByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
  });

  it('不存在的地址显示 404 页面', async () => {
    server.use(meHandler(KEYS), systemStatusHandler);
    saveSession(window.sessionStorage, 'gwk_admin_key');
    renderApp('/zh-CN/nothing-here');
    expect(await screen.findByRole('heading', { name: '页面不存在' })).toBeInTheDocument();
  });
});
