// Copies the files that make up the website into dist/ (or the folder given as an argument).
// Only dist/ is uploaded to Netlify, so tests, README and other repo files stay private.
// Usage: npm run build
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || 'dist');

// Everything the live site needs. Add new top-level files or folders here.
const SITE_FILES = [
  'index.html',
  'styles.css',
  'script.js',
  'site-utils.js',
  'photos.js',
  'locales',
  'images',
  '_headers', // Netlify response headers (security settings)
];

const SKIP = new Set(['.DS_Store', '.gitkeep']);

function copy(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      if (!SKIP.has(name)) copy(path.join(src, name), path.join(dest, name));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

function build(outDir = OUT) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  for (const item of SITE_FILES) {
    const src = path.join(ROOT, item);
    if (!fs.existsSync(src)) throw new Error(`Missing ${item}; it is listed in tools/build.js`);
    copy(src, path.join(outDir, item));
  }
  return outDir;
}

if (require.main === module) {
  const out = build();
  console.log(`Built site into ${path.relative(ROOT, out) || out}`);
}

module.exports = { build, SITE_FILES };
