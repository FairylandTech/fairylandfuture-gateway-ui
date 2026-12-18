// 检查两种语言的 key 完全一致。缺少或多余时以非零状态退出,CI 失败。
// 复数形式(_one、_other 等)按同一个 key 处理:英文有 _one 和 _other,中文只有 _other。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SOURCE_DIR = join(ROOT, 'src');
const LANGUAGES = ['en', 'zh-CN'] as const;
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function flattenKeys(value: Json, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return [prefix.replace(PLURAL_SUFFIX, '')];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

function readKeys(file: string): Set<string> {
  return new Set(flattenKeys(JSON.parse(readFileSync(file, 'utf8')) as Json));
}

function findLocaleDirectories(directory: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      if (name === 'locales') {
        found.push(path);
      } else if (name !== 'generated') {
        found.push(...findLocaleDirectories(path));
      }
    }
  }
  return found;
}

/** 两种布局:locales/en.json,或 locales/en/<命名空间>.json */
function findLocalePairs(directory: string): [string, string][] {
  const englishFile = join(directory, 'en.json');
  try {
    statSync(englishFile);
    return [[englishFile, join(directory, 'zh-CN.json')]];
  } catch {
    const englishDirectory = join(directory, 'en');
    try {
      statSync(englishDirectory);
    } catch {
      // 目录里没有语言文件,下面报告缺少 en.json
      return [[englishFile, join(directory, 'zh-CN.json')]];
    }
    return readdirSync(englishDirectory)
      .filter((name) => name.endsWith('.json'))
      .map((name) => [join(englishDirectory, name), join(directory, 'zh-CN', name)]);
  }
}

let problemCount = 0;
let fileCount = 0;
for (const directory of findLocaleDirectories(SOURCE_DIR)) {
  for (const [englishFile, chineseFile] of findLocalePairs(directory)) {
    fileCount += 2;
    let english: Set<string>;
    let chinese: Set<string>;
    try {
      english = readKeys(englishFile);
      chinese = readKeys(chineseFile);
    } catch (error) {
      problemCount += 1;
      console.error(`✗ ${relative(ROOT, englishFile)}:${String(error)}`);
      continue;
    }
    const files: Record<(typeof LANGUAGES)[number], [string, Set<string>, Set<string>]> = {
      en: [chineseFile, english, chinese],
      'zh-CN': [englishFile, chinese, english],
    };
    for (const language of LANGUAGES) {
      const [otherFile, own, other] = files[language];
      for (const key of own) {
        if (!other.has(key)) {
          problemCount += 1;
          console.error(`✗ ${relative(ROOT, otherFile)} 缺少 ${key}`);
        }
      }
    }
  }
}

if (problemCount > 0) {
  console.error(`\n两种语言的 key 不一致:${String(problemCount)} 处`);
  process.exit(1);
}
console.log(`✓ ${String(fileCount)} 个语言文件,两种语言的 key 一致`);
