// Small, pure helpers used by script.js. They don't touch the page,
// so they can be tested in Node (see tests/). Works in the browser as
// window.SiteUtils and in Node via require().
(function (root) {
  'use strict';

  const LANGUAGES = ['es', 'en'];
  const IMAGE_FILE = /^[\w.-]+\.(jpe?g|png|webp|avif)$/i;
  const YEAR_MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

  // Collapse the line breaks and indentation that HTML formatting adds.
  function normaliseText(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  }

  // Saved choice wins; otherwise Spanish for Spanish/Catalan/Valencian/Basque/Galician
  // browsers and English for everyone else.
  function pickLanguage(saved, browserLanguage) {
    if (LANGUAGES.includes(saved)) return saved;
    const browser = String(browserLanguage || 'es').toLowerCase();
    return /^(es|ca|eu|gl)\b/.test(browser) ? 'es' : 'en';
  }

  // "alt:hero.photoAlt, aria-label:nav.toggle" -> [['alt', 'hero.photoAlt'], ['aria-label', 'nav.toggle']]
  function parseAttrSpec(spec) {
    return String(spec || '')
      .split(',')
      .map((pair) => pair.split(':').map((s) => s.trim()))
      .filter((pair) => pair.length === 2 && pair[0] && pair[1]);
  }

  // Look a key up in the chosen language, falling back to Spanish.
  function translate(dictionaries, lang, key) {
    const dict = dictionaries[lang] || {};
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    return (dictionaries.es || {})[key];
  }

  // '2026-11' -> 'noviembre de 2026' / 'November 2026'; anything else -> ''
  function formatPhotoDate(date, lang) {
    const match = YEAR_MONTH.exec(String(date || ''));
    if (!match) return '';
    const locale = lang === 'en' ? 'en-GB' : 'es-ES';
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
  }

  function photoText(photo, lang) {
    if (!photo) return '';
    return normaliseText(photo[lang] || photo.es || photo.en || '');
  }

  // Returns a list of problems with one photos.js entry ([] means it's fine).
  function photoProblems(photo) {
    const problems = [];
    if (!photo || typeof photo !== 'object') return ['entry is not an object'];
    if (typeof photo.file !== 'string' || !IMAGE_FILE.test(photo.file)) {
      problems.push('file must be a plain image file name like "2026-11-puente.jpg"');
    }
    if (photo.date !== undefined && !YEAR_MONTH.test(photo.date)) {
      problems.push('date must look like "2026-11"');
    }
    if (!normaliseText(photo.es)) problems.push('missing Spanish description (es)');
    if (!normaliseText(photo.en)) problems.push('missing English description (en)');
    return problems;
  }

  // Keep only entries that are safe to show.
  function validPhotos(list) {
    if (!Array.isArray(list)) return [];
    return list.filter((photo) => photo && typeof photo.file === 'string' && IMAGE_FILE.test(photo.file));
  }

  const api = {
    LANGUAGES,
    normaliseText,
    pickLanguage,
    parseAttrSpec,
    translate,
    formatPhotoDate,
    photoText,
    photoProblems,
    validPhotos,
  };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SiteUtils = api;
})(typeof window !== 'undefined' ? window : globalThis);
