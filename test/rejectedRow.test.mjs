// R3-1352 — the marker row two corpus scans write and Grove's render-mode rule reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  FRONTMATTER_PARITY_FIXTURE,
  FRONTMATTER_REJECTED_KEY,
  parseFrontmatter,
  rejectedRow,
} from '../dist/frontmatter.js';

const REJECTED = FRONTMATTER_PARITY_FIXTURE.filter((c) => c.expected.errorKind);

test('every rejected fixture case gives a row of the marker alone, with kind, message and line', () => {
  assert.deepEqual([...new Set(REJECTED.map((c) => c.expected.errorKind))].sort(), ['not-a-map', 'not-json', 'yaml']);
  for (const c of REJECTED) {
    const { error } = parseFrontmatter(c.source);
    const row = rejectedRow(error);
    assert.deepEqual(Object.keys(row), [FRONTMATTER_REJECTED_KEY], c.name);
    assert.deepEqual(
      row[FRONTMATTER_REJECTED_KEY],
      { kind: c.expected.errorKind, message: error.message, line: error.line ?? null },
      c.name,
    );
    assert.ok(row[FRONTMATTER_REJECTED_KEY].message, `${c.name}: a message`);
  }
});

test('the real hero.mdx is marked at its line 4', () => {
  const hero = REJECTED.find((c) => c.name === 'real-grove-hero-unquoted');
  assert.equal(rejectedRow(parseFrontmatter(hero.source).error)[FRONTMATTER_REJECTED_KEY].line, 4);
});

test('a row is JSON, an unknown line and an Error argument included', () => {
  // The host hands over the transpiler's `FrontmatterParseError`: an Error with these fields.
  const thrown = Object.assign(new Error('no position'), { kind: 'not-json', code: 'X', line: undefined });
  const row = rejectedRow(thrown);
  assert.deepEqual(row, { frontmatterRejected: { kind: 'not-json', message: 'no position', line: null } });
  assert.deepEqual(JSON.parse(JSON.stringify(row)), row);
});
