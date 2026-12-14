// Builds the website into dist/ (or the folder given as an argument):
//   dist/index.html      Spanish page (from index.html)
//   dist/en/index.html   English page (index.html + locales/en.js)
//   dist/404.html, robots.txt, sitemap.xml, and the shared files below.
// Only dist/ is uploaded to Netlify, so tests, README and other repo files stay private.
// Usage: npm run build
const fs = require('node:fs');
const path = require('node:path');
const site = require('../site.config.js');
const { render } = require('./render.js');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'dist');

// Files copied as they are. Add new top-level files or folders here.
const STATIC_FILES = [
  'styles.css',
  'script.js',
  'site-utils.js',
  'photos.js',
  'images',
  '404.html',
  '_headers', // Netlify response headers (security settings)
];

const SKIP = new Set(['.DS_Store', '.gitkeep']);

function copy(src, dest) {
  if (fs.statSync(src).isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      if (!SKIP.has(name)) copy(path.join(src, name), path.join(dest, name));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

function sitemap() {
  const alternates = Object.entries(site.pages)
    .map(([code, p]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${site.baseUrl}${p.path}"/>`)
    .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${site.baseUrl}${site.pages.es.path}"/>`)
    .join('\n');
  const urls = Object.values(site.pages)
    .map((p) => `  <url>\n    <loc>${site.baseUrl}${p.path}</loc>\n${alternates}\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

function robots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${site.baseUrl}/sitemap.xml\n`;
}

function build(outDir = OUT) {
  const template = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  delete require.cache[require.resolve('../locales/en.js')];
  const english = require('../locales/en.js');

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  for (const item of STATIC_FILES) {
    const src = path.join(ROOT, item);
    if (!fs.existsSync(src)) throw new Error(`Missing ${item}; it is listed in tools/build.js`);
    copy(src, path.join(outDir, item));
  }

  for (const [lang, page] of Object.entries(site.pages)) {
    const file = path.join(outDir, page.path, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(template, lang, english));
  }

  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap());
  fs.writeFileSync(path.join(outDir, 'robots.txt'), robots());
  return outDir;
}

if (require.main === module) {
  const out = build();
  console.log(`Built site into ${path.relative(ROOT, out) || out}`);
}

module.exports = { build, STATIC_FILES };
