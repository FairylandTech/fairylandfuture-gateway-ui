import { describe, expect, it } from 'vitest';

import { isValidIpOrCidr } from './ip-address';
import { parseUniqueLines } from './lines';

describe('parseUniqueLines', () => {
  it('去掉空行和重复,列出格式不正确的行', () => {
    expect(
      parseUniqueLines('203.0.113.9\n\n 203.0.113.9 \nbad\n2001:db8::/32', isValidIpOrCidr),
    ).toEqual({ entries: ['203.0.113.9', '2001:db8::/32'], invalidLines: ['bad'] });
  });

  it('先统一写法再去重', () => {
    expect(
      parseUniqueLines(
        'A\na',
        () => true,
        (line) => line.toLowerCase(),
      ),
    ).toEqual({ entries: ['a'], invalidLines: [] });
  });
});
