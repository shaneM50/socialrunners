// Turns the Spanish template (index.html) into a finished page for one language.
// Used by tools/build.js; tested in tests/build.test.js.
const { normaliseText, parseAttrSpec } = require('../site-utils.js');
const site = require('../site.config.js');

// A data-i18n element that contains only text: <tag ... data-i18n="key" ...>text</tag>
const TEXT_ELEMENT = /<(\w+)(\b[^>]*\sdata-i18n="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g;
// Any tag with data-i18n-attr="attr:key,..."
const ATTR_TAG = /<\w+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/g;

function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeText(value).replace(/"/g, '&quot;');
}

function unescapeAttr(value) {
  return String(value).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

// Replaces {{time}}, {{place}} etc. with the values in site.config.js (details).
// Unknown placeholders stop the build so a typo can't reach the live site.
function fillPlaceholders(text, details = site.details) {
  return String(text).replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, name) => {
    if (!Object.prototype.hasOwnProperty.call(details, name)) {
      throw new Error(`Unknown placeholder ${whole}; add "${name}" to details in site.config.js`);
    }
    return escapeAttr(details[name]);
  });
}

function attrValue(tag, attr) {
  const m = new RegExp(`\\s${attr}="([^"]*)"`).exec(tag);
  return m ? unescapeAttr(m[1]) : undefined;
}

// Reads the Spanish text out of the template, keyed like locales/en.js.
function spanishStrings(template) {
  const es = {};
  for (const m of template.matchAll(TEXT_ELEMENT)) {
    if (m[4].includes('<')) throw new Error(`data-i18n="${m[3]}" must contain only text, no tags`);
    es[m[3]] = normaliseText(m[4]);
  }
  for (const m of template.matchAll(ATTR_TAG)) {
    for (const [attr, key] of parseAttrSpec(m[1])) es[key] = normaliseText(attrValue(m[0], attr) || '');
  }
  return es;
}

function translate(template, dict) {
  const missing = [];
  let html = template.replace(TEXT_ELEMENT, (whole, tag, attrs, key, inner) => {
    if (!(key in dict)) { missing.push(key); return whole; }
    return `<${tag}${attrs}>${escapeText(dict[key])}</${tag}>`;
  });
  html = html.replace(ATTR_TAG, (tag, spec) => {
    let out = tag;
    for (const [attr, key] of parseAttrSpec(spec)) {
      if (!(key in dict)) { missing.push(key); continue; }
      out = out.replace(new RegExp(`(\\s${attr}=")[^"]*(")`), `$1${escapeAttr(dict[key]).replace(/\$/g, '$$$$')}$2`);
    }
    return out;
  });
  if (missing.length) throw new Error('Missing English translations in locales/en.js: ' + [...new Set(missing)].join(', '));
  return html;
}

// Pages below the root (like /en/) need "../" in front of relative links to shared files.
function prefixRelativeUrls(html, prefix) {
  const isRelative = (url) => url && !/^(?:[a-z]+:|\/|#)/i.test(url);
  const fix = (url) => (isRelative(url) ? prefix + url.replace(/^\.\//, '') : url);
  return html
    .replace(/(\s(?:src|href)=")([^"]*)(")/g, (m, a, url, b) => a + fix(url) + b)
    .replace(/(\ssrcset=")([^"]*)(")/g, (m, a, list, b) =>
      a + list.split(',').map((part) => {
        const [url, ...rest] = part.trim().split(/\s+/);
        return [fix(url), ...rest].join(' ');
      }).join(', ') + b);
}

function seoTags(lang, strings) {
  const page = site.pages[lang];
  const url = site.baseUrl + page.path;
  const other = lang === 'es' ? 'en' : 'es';
  const image = `${site.baseUrl}/images/og-image.jpg`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsClub',
    name: site.name,
    url,
    inLanguage: lang,
    description: strings['meta.description'],
    sport: 'Running',
    image,
    areaServed: 'Valencia, Spain',
    location: {
      '@type': 'Place',
      name: site.details.place,
      address: `${site.details.place}, Valencia, Spain`,
      hasMap: site.details.mapUrl,
    },
    sameAs: [site.details.meetupUrl],
  };
  const tags = [
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries(site.pages).map(([code, p]) =>
      `<link rel="alternate" hreflang="${code}" href="${site.baseUrl}${p.path}" />`),
    `<link rel="alternate" hreflang="x-default" href="${site.baseUrl}${site.pages.es.path}" />`,
    '',
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:site_name" content="${escapeAttr(site.name)}" />`,
    `<meta property="og:locale" content="${page.locale}" />`,
    `<meta property="og:locale:alternate" content="${site.pages[other].locale}" />`,
    `<meta property="og:title" content="${escapeAttr(strings['meta.title'])}" />`,
    `<meta property="og:description" content="${escapeAttr(strings['meta.description'])}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escapeAttr(strings['hero.photoAlt'])}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    '',
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ];
  return tags.map((t) => (t ? '    ' + t : '')).join('\n');
}

function render(rawTemplate, lang, rawEnglish) {
  const template = fillPlaceholders(rawTemplate);
  const english = Object.fromEntries(Object.entries(rawEnglish).map(([k, v]) => [k, unescapeAttr(fillPlaceholders(v))]));
  const es = spanishStrings(template);
  const strings = lang === 'en' ? { ...es, ...english } : es;
  let html = lang === 'en' ? translate(template, english) : template;

  html = html.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  html = html.replace(/ {4}<!-- build:seo[^>]*-->/, seoTags(lang, strings));

  // Mark the current language in the ES/EN switch.
  html = html.replace(/<a class="lang-btn"([^>]*)data-lang="(\w+)"([^>]*)>/g, (m, a, code, b) =>
    `<a class="lang-btn"${a}data-lang="${code}"${b}${code === lang ? ' aria-current="page"' : ''}>`);

  const depth = site.pages[lang].path.split('/').filter(Boolean).length;
  if (depth > 0) html = prefixRelativeUrls(html, '../'.repeat(depth));
  return html;
}

module.exports = { render, fillPlaceholders, spanishStrings, translate, prefixRelativeUrls, escapeText, escapeAttr };
