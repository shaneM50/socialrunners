// Shared helpers for the tests. No dependencies: only Node's standard library.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function exists(relativePath) {
  return fs.existsSync(path.join(ROOT, relativePath));
}

// Run a browser script (like photos.js) and return what it put on `window`.
function loadBrowserScript(relativePath) {
  const window = {};
  vm.runInNewContext(read(relativePath), { window }, { filename: relativePath });
  // Copy the data into this context so assert.deepEqual compares plain arrays/objects.
  return JSON.parse(JSON.stringify(window));
}

const html = read('index.html');

// Every data-i18n="key" in the page.
function textKeys() {
  return [...html.matchAll(/\sdata-i18n="([^"]+)"/g)].map((m) => m[1]);
}

// Every key used in data-i18n-attr="attr:key,attr:key".
function attrKeys() {
  const { parseAttrSpec } = require('../site-utils.js');
  return [...html.matchAll(/\sdata-i18n-attr="([^"]+)"/g)].flatMap((m) => parseAttrSpec(m[1]).map(([, key]) => key));
}

// Local files a page asks for (src, href, srcset), resolved from where the page lives.
// Returns [{ ref, file }]: ref as written, file as a path from the site root.
// Links ending in "/" resolve to that folder's index.html; "/x" is from the site root.
function localRefs(pageHtml, fromFile = 'index.html') {
  const path = require('node:path');
  const refs = [
    ...[...pageHtml.matchAll(/\s(?:src|href)="([^"#]+)"/g)].map((m) => m[1]),
    ...[...pageHtml.matchAll(/\ssrcset="([^"]+)"/g)]
      .flatMap((m) => m[1].split(',').map((candidate) => candidate.trim().split(/\s+/)[0])),
  ].filter((ref) => !/^(https?:|mailto:|tel:|data:|\{\{)/.test(ref));
  return refs.map((ref) => {
    let file = ref.startsWith('/') ? ref.slice(1) : path.posix.join(path.posix.dirname(fromFile), ref);
    if (ref.endsWith('/') || file === '.' || file === '') file = path.posix.join(file, 'index.html');
    return { ref, file };
  });
}

module.exports = { ROOT, read, exists, loadBrowserScript, html, textKeys, attrKeys, localRefs };
