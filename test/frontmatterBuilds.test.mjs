// IR-266 — a page gives the same result with yaml's Node build and with its browser build. The
// CLI runs the first and writes what it finds into a cached zip; the sandbox runs the second
// and distrusts the zip when its own answer differs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

import { FRONTMATTER_PARITY_FIXTURE, parseFrontmatter } from '../dist/frontmatter.js';

/** The built parser as a web app bundles it: esbuild takes yaml's browser build, and minifies. */
async function browserParser() {
  const { outputFiles, metafile } = await build({
    entryPoints: [fileURLToPath(new URL('../dist/frontmatter.js', import.meta.url))],
    bundle: true,
    write: false,
    metafile: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
  });
  const yamlFiles = Object.keys(metafile.inputs).filter((f) => f.includes('/yaml/'));
  assert.ok(yamlFiles.length > 0 && yamlFiles.every((f) => f.includes('/yaml/browser/')), yamlFiles[0]);
  const url = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`;
  return (await import(url)).parseFrontmatter;
}

const BLOCKS = [
  'a: !!binary aGVsbG8=',
  'a: !!binary |\n  aGVs\n  bG8=',
  'a: !!binary',
  '!!binary aGVsbG8=',
  'a: !!binary "not base64!"',
  '!!binary "not base64!"',
  '? !!binary aGVsbG8=\n: 1',
  '? !!binary "not base64!"\n: 1',
  // The first problem on the page is the one reported, also when a binary value follows it.
  'a: !!timestamp 2026-01-01\nb: !!binary "not base64!"',
  'a: !!binary "not base64!"\nb: [',
  'a: !!set {x, y}',
  'a: !!omap [x: 1]',
  'a: !!pairs [x: 1]',
  'a: !!timestamp 2026-01-01',
  'a: !!merge x',
];

test('every page reads the same with both builds of yaml', async () => {
  const inBrowser = await browserParser();
  const pages = [...BLOCKS.map((b) => `---\n${b}\n---\nBody.\n`), ...FRONTMATTER_PARITY_FIXTURE.map((c) => c.source)];
  for (const page of pages) assert.deepEqual(inBrowser(page), parseFrontmatter(page), page);
});

test('binary data is named as such, and as a key it is the text the author wrote', () => {
  const errorOf = (block) => parseFrontmatter(`---\n${block}\n---\n`).error;
  for (const text of ['aGVsbG8=', '"not base64!"']) {
    assert.deepEqual(errorOf(`a: !!binary ${text}`), {
      kind: 'not-json',
      message: '`a` is binary data — remove its explicit YAML tag; frontmatter holds JSON values only',
      line: 2,
      column: 13,
    });
  }
  assert.equal(errorOf('!!binary aGVsbG8=').message, 'frontmatter must be a map of keys, not binary data');
  assert.deepEqual(parseFrontmatter('---\n? !!binary aGVsbG8=\n: 1\n---\n').data, { 'aGVsbG8=': 1 });
});
