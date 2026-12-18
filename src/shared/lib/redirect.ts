const DELETE_CHARACTER = 0x7f;
const FIRST_PRINTABLE_CHARACTER = 0x20;

function hasUnsafeCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code < FIRST_PRINTABLE_CHARACTER || code === DELETE_CHARACTER || character === '\\') {
      return true;
    }
  }
  return false;
}

/**
 * 登录后回跳的地址只接受站内的相对路径,避免被利用跳到其他网站。
 */
export function isSafeRedirectPath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) {
    return false;
  }
  // 必须以单个 / 开头:'//evil.com' 和 '/\evil.com' 在浏览器里会变成其他网站
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return false;
  }
  // 控制字符和反斜杠可能被浏览器解释成其他地址
  if (hasUnsafeCharacter(value)) {
    return false;
  }
  try {
    const url = new URL(value, 'https://gateway.invalid');
    return url.origin === 'https://gateway.invalid';
  } catch {
    return false;
  }
}
