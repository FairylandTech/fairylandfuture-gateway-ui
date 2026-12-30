export interface ParsedLines {
  /** 去掉空行和重复后的内容 */
  entries: string[];
  invalidLines: string[];
}

/** 多行文本,一行一个。normalize 在去重之前处理每一行 */
export function parseUniqueLines(
  text: string,
  isValid: (line: string) => boolean,
  normalize: (line: string) => string = (line) => line,
): ParsedLines {
  const entries = new Set<string>();
  const invalidLines: string[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (line === '') {
      continue;
    }
    if (isValid(line)) {
      entries.add(normalize(line));
    } else {
      invalidLines.push(line);
    }
  }
  return { entries: [...entries], invalidLines };
}
