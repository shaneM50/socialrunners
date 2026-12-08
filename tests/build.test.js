// Checks that `npm run build` produces a complete site, and nothing private.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { build } = require('../tools/build.js');

const out = build(fs.mkdtempSync(path.join(os.tmpdir(), 'socialrunners-build-')));
const has = (p) => fs.existsSync(path.join(out, p));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));

test('the build contains the page, its scripts, styles and images', () => {
  for (const file of ['index.html', 'styles.css', 'script.js', 'site-utils.js', 'photos.js', 'locales/en.js', '_headers']) {
    assert.ok(has(file), file + ' is missing from the build');
  }
});

test('every local file referenced by the built page is in the build', () => {
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const refs = [
    ...[...html.matchAll(/\s(?:src|href)="([^"#]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) =>
      m[1].split(',').map((c) => c.trim().split(/\s+/)[0])),
  ].filter((ref) => !/^(https?:|mailto:|tel:|data:)/.test(ref));
  assert.deepEqual(refs.filter((ref) => !has(ref)), []);
});

test('every photo in photos.js is in the build', () => {
  const window = {};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(out, 'photos.js'), 'utf8'), { window });
  const missing = (window.PHOTOS || []).filter((p) => p && p.file && !has('images/gallery/' + p.file));
  assert.equal(missing.length, 0);
});

test('repo-only files are not published', () => {
  for (const file of ['tests', 'tools', 'package.json', 'README.md', '.github', '.git', '.gitignore']) {
    assert.ok(!has(file), file + ' should not be in the build');
  }
});

test('macOS and placeholder files are left out', () => {
  const all = [];
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : all.push(e.name));
  walk(out);
  assert.deepEqual(all.filter((n) => n === '.DS_Store' || n === '.gitkeep'), []);
});

test('_headers locks the page to files from this site', () => {
  const headers = fs.readFileSync(path.join(out, '_headers'), 'utf8');
  assert.match(headers, /^\/\*$/m);
  assert.match(headers, /Content-Security-Policy: default-src 'self'/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
});
