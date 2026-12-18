import { expect, type Page } from '@playwright/test';

export interface SignInText {
  apiKeyLabel: string;
  rememberLabel: string;
  submitLabel: string;
}

export const ENGLISH: SignInText = {
  apiKeyLabel: 'API key',
  rememberLabel: 'Remember me on this device',
  submitLabel: 'Sign in',
};

export const CHINESE: SignInText = {
  apiKeyLabel: 'API Key',
  rememberLabel: '在这台设备上记住我',
  submitLabel: '登录',
};

export async function signIn(
  page: Page,
  apiKey: string,
  { isRemembered = false, text = ENGLISH }: { isRemembered?: boolean; text?: SignInText } = {},
) {
  await page.getByLabel(text.apiKeyLabel).fill(apiKey);
  if (isRemembered) {
    await page.getByRole('checkbox', { name: text.rememberLabel }).check();
  }
  await page.getByRole('button', { name: text.submitLabel, exact: true }).click();
}

export async function expectSignedIn(page: Page, navigationLabel = 'Main navigation') {
  await expect(page.getByRole('navigation', { name: navigationLabel })).toBeVisible();
}
