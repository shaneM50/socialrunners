// Checks the finished site that `npm run build` creates: both language pages, SEO files,
// the 404 page, and that nothing private is published.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { build } = require('../tools/build.js');
const { render, fillPlaceholders, spanishStrings, prefixRelativeUrls } = require('../tools/render.js');
const { localRefs } = require('./helpers.js');
const site = require('../site.config.js');
const U = require('../site-utils.js');
const EN_RAW = { ...require('../locales/en.js') };

const out = build(fs.mkdtempSync(path.join(os.tmpdir(), 'socialrunners-build-')));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));

const has = (p) => fs.existsSync(path.join(out, p));
const readOut = (p) => fs.readFileSync(path.join(out, p), 'utf8');
const pages = { es: readOut('index.html'), en: readOut('en/index.html') };
const pageFile = { es: 'index.html', en: 'en/index.html' };

function textOf(html, key) {
  const m = new RegExp(`<(\\w+)\\b[^>]*\\sdata-i18n="${key.replace(/\./g, '\\.')}"[^>]*>([\\s\\S]*?)</\\1>`).exec(html);
  return m ? U.normaliseText(m[2]) : undefined;
}

function decode(s) {
  return s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// English text as it should appear on the page: placeholders filled in.
const EN = Object.fromEntries(Object.entries(EN_RAW).map(([k, v]) => [k, decode(fillPlaceholders(v))]));

/* ---------- Files ---------- */

test('the build contains both pages, shared files, 404, sitemap and robots', () => {
  for (const file of ['index.html', 'en/index.html', '404.html', 'sitemap.xml', 'robots.txt', '_headers',
    'styles.css', 'script.js', 'site-utils.js', 'photos.js', 'images/og-image.jpg']) {
    assert.ok(has(file), file + ' is missing from the build');
  }
});

test('repo-only files are not published', () => {
  for (const file of ['tests', 'tools', 'locales', 'package.json', 'README.md', 'site.config.js', '.github', '.git', '.gitignore']) {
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

for (const [lang, file] of Object.entries(pageFile)) {
  test(`${file}: every local file it references exists`, () => {
    const missing = localRefs(pages[lang], file).filter(({ file: f }) => !has(f)).map(({ ref }) => ref);
    assert.deepEqual(missing, []);
  });
}

test('404.html: links start with "/" (it is shown at any address) and point at real files', () => {
  const html = readOut('404.html');
  const refs = localRefs(html, '404.html');
  assert.ok(refs.length > 0);
  assert.deepEqual(refs.filter(({ ref }) => !ref.startsWith('/')).map(({ ref }) => ref), []);
  assert.deepEqual(refs.filter(({ file }) => !has(file)).map(({ ref }) => ref), []);
  assert.match(html, /<meta name="robots" content="noindex"/);
});

test('every photo in photos.js is in the build', () => {
  const window = {};
  vm.runInNewContext(readOut('photos.js'), { window });
  const missing = (window.PHOTOS || []).filter((p) => p && p.file && !has('images/gallery/' + p.file));
  assert.equal(missing.length, 0);
});

/* ---------- Languages ---------- */

test('each page declares its own language', () => {
  assert.match(pages.es, /<html lang="es">/);
  assert.match(pages.en, /<html lang="en">/);
});

test('the English page is fully translated', () => {
  const wrong = Object.keys(EN).filter((key) => {
    const text = textOf(pages.en, key);
    return text !== undefined && decode(text) !== U.normaliseText(EN[key]);
  });
  assert.deepEqual(wrong, []);
  assert.equal(textOf(pages.en, 'hero.title'), EN['hero.title']);
});

test('the English page has translated attributes (alt text, labels, description)', () => {
  const page = decode(pages.en);
  assert.ok(page.includes(`content="${EN['meta.description']}"`));
  assert.ok(page.includes(`alt="${EN['hero.photoAlt']}"`));
  assert.ok(page.includes(`data-open-label="${EN['photos.open']}"`));
});

test('the Spanish page keeps the Spanish text', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const es = spanishStrings(template);
  assert.equal(textOf(pages.es, 'hero.title'), es['hero.title']);
  assert.ok(!pages.es.includes(EN['hero.title']));
});

test('the ES/EN switch marks the current page and links to the other one', () => {
  assert.match(pages.es, /href="\.\/"[^>]*data-lang="es"[^>]*aria-current="page"/);
  assert.match(pages.es, /href="en\/"[^>]*data-lang="en"(?![^>]*aria-current)/);
  assert.match(pages.en, /href="\.\.\/"[^>]*data-lang="es"(?![^>]*aria-current)/);
  assert.match(pages.en, /href="\.\.\/en\/"[^>]*data-lang="en"[^>]*aria-current="page"/);
});

/* ---------- SEO ---------- */

for (const [lang, html] of Object.entries(pages)) {
  const url = site.baseUrl + site.pages[lang].path;

  test(`${lang}: canonical points at itself`, () => {
    assert.ok(html.includes(`<link rel="canonical" href="${url}" />`));
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
  });

  test(`${lang}: lists both language versions (hreflang) and a default`, () => {
    for (const [code, p] of Object.entries(site.pages)) {
      assert.ok(html.includes(`hreflang="${code}" href="${site.baseUrl}${p.path}"`), code);
    }
    assert.ok(html.includes(`hreflang="x-default" href="${site.baseUrl}/"`));
  });

  test(`${lang}: social preview uses the group photo`, () => {
    assert.ok(html.includes(`<meta property="og:image" content="${site.baseUrl}/images/og-image.jpg" />`));
    assert.ok(html.includes(`<meta property="og:url" content="${url}" />`));
    assert.ok(html.includes(`<meta property="og:locale" content="${site.pages[lang].locale}" />`));
    assert.match(html, /og:title" content="[^"]+"/);
    assert.match(html, /og:description" content="[^"]+"/);
  });

  test(`${lang}: structured data is valid and points at this page`, () => {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(m);
    const data = JSON.parse(m[1]);
    assert.equal(data['@context'], 'https://schema.org');
    assert.equal(data.url, url);
    assert.equal(data.inLanguage, lang);
  });

  test(`${lang}: no build placeholder is left behind`, () => {
    assert.doesNotMatch(html, /build:seo/);
    assert.doesNotMatch(html, /\{\{|\}\}/);
  });

  test(`${lang}: shows the run details from site.config.js`, () => {
    const page = decode(html);
    for (const key of ['time', 'place', 'distance', 'meetupUrl', 'meetupEventsUrl', 'mapUrl']) {
      assert.ok(page.includes(site.details[key]), key);
    }
  });
}

test('the preview image is a 1200x630 JPEG', () => {
  {
    const buf = fs.readFileSync(path.join(out, 'images/og-image.jpg'));
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8); // JPEG
    // Find the frame header (SOF) and read height/width.
    let i = 2;
    while (i < buf.length) {
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        assert.equal(buf.readUInt16BE(i + 7), 1200, 'width');
        assert.equal(buf.readUInt16BE(i + 5), 630, 'height');
        break;
      }
      i += 2 + len;
    }
  }
});

test('sitemap.xml lists both pages with their language versions', () => {
  const xml = readOut('sitemap.xml');
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  for (const p of Object.values(site.pages)) {
    assert.ok(xml.includes(`<loc>${site.baseUrl}${p.path}</loc>`));
  }
  assert.equal((xml.match(/<url>/g) || []).length, Object.keys(site.pages).length);
  assert.equal((xml.match(/hreflang="x-default"/g) || []).length, Object.keys(site.pages).length);
});

test('robots.txt allows crawling and points at the sitemap', () => {
  const robots = readOut('robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${site.baseUrl}/sitemap.xml`));
});

test('_headers locks the page to files from this site', () => {
  const headers = readOut('_headers');
  assert.match(headers, /^\/\*$/m);
  assert.match(headers, /Content-Security-Policy: default-src 'self'/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
});

/* ---------- Renderer details ---------- */

test('render stops the build if an English translation is missing', () => {
  const template = '<html lang="es"><p data-i18n="a.b">Hola</p></html>';
  assert.throws(() => render(template, 'en', {}), /a\.b/);
});

test('render escapes translations so they cannot break the HTML', () => {
  const template = '<html lang="es"><head>    <!-- build:seo --></head><p data-i18n="hero.title">Hola</p>' +
    '<img alt="x" data-i18n-attr="alt:hero.photoAlt"></html>';
  const html = render(template, 'en', { 'hero.title': 'Fish & <chips>', 'hero.photoAlt': 'A "quote"' });
  assert.ok(html.includes('Fish &amp; &lt;chips&gt;'));
  assert.ok(html.includes('alt="A &quot;quote&quot;"'));
});

test('prefixRelativeUrls only changes relative links', () => {
  const html = '<a href="./"></a><a href="en/"></a><img src="images/a.jpg" srcset="a.webp 800w, b.webp 1600w">' +
    '<a href="#top"></a><a href="https://x.es/"></a><a href="/404.html"></a>';
  const outHtml = prefixRelativeUrls(html, '../');
  assert.ok(outHtml.includes('href="../"'));
  assert.ok(outHtml.includes('href="../en/"'));
  assert.ok(outHtml.includes('src="../images/a.jpg"'));
  assert.ok(outHtml.includes('srcset="../a.webp 800w, ../b.webp 1600w"'));
  assert.ok(outHtml.includes('href="#top"'));
  assert.ok(outHtml.includes('href="https://x.es/"'));
  assert.ok(outHtml.includes('href="/404.html"'));
});

test('fillPlaceholders fills known values, escapes them, and rejects unknown names', () => {
  const details = { time: '10:00', place: 'A & B' };
  assert.equal(fillPlaceholders('At {{time}} on {{ place }}', details), 'At 10:00 on A &amp; B');
  assert.throws(() => fillPlaceholders('{{tiem}}', details), /tiem/);
});
