// Checks on the source files: the Spanish template (index.html), translations, links, images and photos.js.
// These catch the usual mistakes when editing by hand. The finished pages are checked in build.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { read, exists, loadBrowserScript, html, textKeys, attrKeys, localRefs } = require('./helpers.js');
const site = require('../site.config.js');
const U = require('../site-utils.js');

const EN = { ...require('../locales/en.js') };

test('locales/en.js defines an English dictionary', () => {
  assert.equal(typeof EN, 'object');
  assert.ok(Object.keys(EN).length > 0);
});

test('every translatable text in index.html has an English version', () => {
  const missing = [...textKeys(), ...attrKeys()].filter((key) => !(key in EN));
  assert.deepEqual(missing, [], 'Add these keys to locales/en.js');
});

test('locales/en.js has no leftover keys that the page no longer uses', () => {
  const used = new Set([...textKeys(), ...attrKeys()]);
  const unused = Object.keys(EN).filter((key) => !used.has(key));
  assert.deepEqual(unused, [], 'Remove these keys from locales/en.js or use them in index.html');
});

test('no English translation is empty', () => {
  const empty = Object.entries(EN).filter(([, value]) => !U.normaliseText(value)).map(([key]) => key);
  assert.deepEqual(empty, []);
});

test('each data-i18n key is used only once in the page', () => {
  const seen = new Map();
  textKeys().forEach((key) => seen.set(key, (seen.get(key) || 0) + 1));
  const repeated = [...seen].filter(([, n]) => n > 1).map(([key]) => key);
  assert.deepEqual(repeated, []);
});

test('data-i18n elements contain only text (the English build replaces everything inside)', () => {
  const offenders = [];
  for (const m of html.matchAll(/<(\w+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
    if (m[3].includes('<')) offenders.push(m[2]);
  }
  assert.deepEqual(offenders, []);
});

test('Spanish text exists for every data-i18n element', () => {
  const empty = [];
  for (const m of html.matchAll(/<(\w+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
    if (!U.normaliseText(m[3])) empty.push(m[2]);
  }
  assert.deepEqual(empty, []);
});

test('ids are unique', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
});

test('every #anchor link points to something on the page', () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const broken = [...html.matchAll(/\shref="#([^"]*)"/g)].map((m) => m[1]).filter((id) => !ids.has(id));
  assert.deepEqual(broken, []);
});

test('every local file the page references exists', () => {
  const missing = localRefs(html)
    .filter(({ ref }) => !ref.endsWith('/')) // language pages (./ and en/) only exist after the build
    .filter(({ file }) => !exists(file))
    .map(({ ref }) => ref);
  assert.deepEqual(missing, []);
});
test('the page loads nothing from other servers (fonts, scripts, styles and images are local)', () => {
  // External <a href> links are fine; anything the browser fetches on load is not,
  // because a slow outside server can make the page slow (and sends visitors' IPs elsewhere).
  const page = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const fetched = [
    ...[...page.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).filter((tag) => !/rel="canonical"/.test(tag)),
    ...[...page.matchAll(/<(?:script|img|source|iframe)\b[^>]*>/g)].map((m) => m[0]),
  ];
  const external = fetched.filter((tag) => /(?:src|href|srcset)="(?:https?:)?\/\//.test(tag));
  assert.deepEqual(external, []);
});

test('every file referenced in styles.css exists', () => {
  const css = read('styles.css');
  const refs = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)]
    .map((m) => m[1])
    .filter((ref) => !/^(https?:|data:)/.test(ref));
  assert.deepEqual(refs.filter((ref) => !exists(ref)), []);
});

test('styles.css uses only fonts already on the device and imports nothing', () => {
  const css = read('styles.css');
  assert.doesNotMatch(css, /@import/);
  assert.doesNotMatch(css, /@font-face/);
  assert.doesNotMatch(css, /url\(\s*["']?https?:/);
});

test('the hero photo has a smaller version for phones', () => {
  const hero = html.slice(html.indexOf('class="hero-photo"'), html.indexOf('</figure>'));
  assert.match(hero, /800w/);
  assert.match(hero, /\ssizes="/);
});

test('external links that open a new tab use rel="noopener"', () => {
  const tags = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
  assert.ok(tags.length > 0);
  const unsafe = tags.filter((tag) => !/rel="[^"]*noopener/.test(tag));
  assert.deepEqual(unsafe, []);
});

test('images have width/height and alt attributes', () => {
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  for (const img of imgs) {
    assert.match(img, /\salt="/, img);
  }
  const content = imgs.filter((img) => !/alt=""/.test(img));
  for (const img of content) {
    assert.match(img, /\swidth="\d+"/, img);
    assert.match(img, /\sheight="\d+"/, img);
  }
});

test('scripts load in the right order (data and helpers before script.js)', () => {
  const order = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['photos.js', 'site-utils.js', 'script.js']);
});

test('translations are not sent to the browser (each page is built in its own language)', () => {
  assert.doesNotMatch(html, /locales\//);
});

test('the template has the SEO placeholder the build fills in', () => {
  assert.match(html, /<!-- build:seo/);
  assert.doesNotMatch(html, /rel="canonical"/, 'canonical links are added by the build');
});

test('the ES/EN switch links to both language pages', () => {
  assert.match(html, /<a class="lang-btn" href="\.\/"[^>]*data-lang="es"/);
  assert.match(html, /<a class="lang-btn" href="en\/"[^>]*data-lang="en"/);
});

test('old preview images are gone', () => {
  for (const old of ['images/share.jpg', 'images/share-es.jpg', 'images/share-en.jpg',
    'images/illustration.webp', 'images/social-runners-share.png']) {
    assert.ok(!exists(old), old + ' should be deleted');
  }
  assert.ok(exists('images/og-image.jpg'));
});

/* ---------- Run details live only in site.config.js ---------- */

const ENGLISH_SOURCE = read('locales/en.js');

test('index.html and locales/en.js only use placeholders that site.config.js defines', () => {
  const used = [...(html + ENGLISH_SOURCE).matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]);
  assert.ok(used.length > 0);
  assert.deepEqual([...new Set(used)].filter((name) => !(name in site.details)), []);
});

test('run details are not written out by hand (use the {{placeholders}})', () => {
  for (const [name, value] of Object.entries(site.details)) {
    for (const [file, text] of [['index.html', html], ['locales/en.js', ENGLISH_SOURCE]]) {
      assert.ok(!text.includes(value), `${file} contains "${value}"; write {{${name}}} instead`);
    }
  }
});

test('site.config.js details are filled in', () => {
  for (const [name, value] of Object.entries(site.details)) {
    assert.ok(typeof value === 'string' && value.trim(), name + ' is empty');
  }
  for (const key of ['meetupUrl', 'meetupEventsUrl', 'mapUrl']) {
    assert.match(site.details[key], /^https:\/\//, key);
  }
});

/* ---------- photos.js ---------- */

const PHOTOS = loadBrowserScript('photos.js').PHOTOS;

test('photos.js defines a list', () => {
  assert.ok(Array.isArray(PHOTOS), 'window.PHOTOS must be an array [ ... ]');
});

test('every photo entry is complete', () => {
  const problems = PHOTOS.flatMap((photo, i) =>
    U.photoProblems(photo).map((p) => `photo ${i + 1} (${photo && photo.file}): ${p}`));
  assert.deepEqual(problems, []);
});

test('every photo file exists in images/gallery/', () => {
  const missing = PHOTOS.filter((p) => p && p.file && !exists('images/gallery/' + p.file)).map((p) => p.file);
  assert.deepEqual(missing, []);
});

test('no photo is listed twice', () => {
  const files = PHOTOS.map((p) => p && p.file);
  assert.deepEqual(files.filter((f, i) => files.indexOf(f) !== i), []);
});

test('photos are listed newest first', () => {
  const dates = PHOTOS.map((p) => p && p.date).filter(Boolean);
  assert.deepEqual(dates, [...dates].sort().reverse());
});
