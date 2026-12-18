import { describe, expect, it } from 'vitest';

import { addRecentVisit, MAX_RECENT_VISITS, parseRecentVisits } from './recent-visits';

describe('addRecentVisit', () => {
  it('放到最前面,去掉重复的,数量有上限', () => {
    let visits = addRecentVisit([], { kind: 'site', id: 1 });
    visits = addRecentVisit(visits, { kind: 'page', page: 'auditLogs' });
    visits = addRecentVisit(visits, { kind: 'site', id: 1 });
    expect(visits).toEqual([
      { kind: 'site', id: 1 },
      { kind: 'page', page: 'auditLogs' },
    ]);
    for (let id = 2; id < 10; id += 1) {
      visits = addRecentVisit(visits, { kind: 'user', id });
    }
    expect(visits).toHaveLength(MAX_RECENT_VISITS);
    expect(visits[0]).toEqual({ kind: 'user', id: 9 });
  });
});

describe('parseRecentVisits', () => {
  it('格式不对的内容丢掉', () => {
    expect(parseRecentVisits(null)).toEqual([]);
    expect(parseRecentVisits('not json')).toEqual([]);
    expect(parseRecentVisits('{"kind":"site"}')).toEqual([]);
    expect(
      parseRecentVisits(
        JSON.stringify([
          { kind: 'site', id: 3 },
          { kind: 'site', id: '3' },
          { kind: 'page', page: 'users' },
          { kind: 'secret', id: 1 },
        ]),
      ),
    ).toEqual([
      { kind: 'site', id: 3 },
      { kind: 'page', page: 'users' },
    ]);
  });
});
