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

// Run a browser script (like locales/en.js or photos.js) and return what it put on `window`.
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

module.exports = { ROOT, read, exists, loadBrowserScript, html, textKeys, attrKeys };
