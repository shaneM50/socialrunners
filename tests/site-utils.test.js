// Unit tests for the pure helpers in site-utils.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const U = require('../site-utils.js');

test('normaliseText collapses whitespace from HTML formatting', () => {
  assert.equal(U.normaliseText('\n   Hola\n      mundo  '), 'Hola mundo');
  assert.equal(U.normaliseText(null), '');
  assert.equal(U.normaliseText(undefined), '');
});

test('pickLanguage prefers a saved choice', () => {
  assert.equal(U.pickLanguage('en', 'es-ES'), 'en');
  assert.equal(U.pickLanguage('es', 'en-GB'), 'es');
});

test('pickLanguage ignores unknown saved values', () => {
  assert.equal(U.pickLanguage('fr', 'en-US'), 'en');
  assert.equal(U.pickLanguage('', 'es-ES'), 'es');
});

test('pickLanguage uses Spanish for languages spoken in Spain', () => {
  for (const lang of ['es', 'es-ES', 'es-419', 'ca', 'ca-ES-valencia', 'eu', 'gl', 'ES-es']) {
    assert.equal(U.pickLanguage(null, lang), 'es', lang);
  }
});

test('pickLanguage uses English for everyone else', () => {
  for (const lang of ['en', 'en-GB', 'de-DE', 'fr', 'it', 'nl', 'pt-BR']) {
    assert.equal(U.pickLanguage(null, lang), 'en', lang);
  }
});

test('pickLanguage defaults to Spanish when the browser gives no language', () => {
  assert.equal(U.pickLanguage(null, undefined), 'es');
  assert.equal(U.pickLanguage(null, ''), 'es');
});

test('parseAttrSpec reads one or more attr:key pairs', () => {
  assert.deepEqual(U.parseAttrSpec('alt:hero.photoAlt'), [['alt', 'hero.photoAlt']]);
  assert.deepEqual(U.parseAttrSpec('alt:a.b, aria-label:c.d'), [
    ['alt', 'a.b'],
    ['aria-label', 'c.d'],
  ]);
});

test('parseAttrSpec skips broken pairs', () => {
  assert.deepEqual(U.parseAttrSpec(''), []);
  assert.deepEqual(U.parseAttrSpec('alt'), []);
  assert.deepEqual(U.parseAttrSpec('alt:,:key,ok:yes'), [['ok', 'yes']]);
});

test('translate falls back to Spanish when English is missing', () => {
  const dicts = { es: { a: 'Hola', b: 'Adiós' }, en: { a: 'Hello' } };
  assert.equal(U.translate(dicts, 'en', 'a'), 'Hello');
  assert.equal(U.translate(dicts, 'en', 'b'), 'Adiós');
  assert.equal(U.translate(dicts, 'es', 'a'), 'Hola');
  assert.equal(U.translate(dicts, 'xx', 'a'), 'Hola');
  assert.equal(U.translate(dicts, 'en', 'missing'), undefined);
});

test('formatPhotoDate shows month and year in each language', () => {
  assert.equal(U.formatPhotoDate('2026-11', 'en'), 'November 2026');
  assert.equal(U.formatPhotoDate('2026-11', 'es'), 'noviembre de 2026');
  assert.equal(U.formatPhotoDate('2027-01', 'en'), 'January 2027');
});

test('formatPhotoDate returns nothing for missing or bad dates', () => {
  for (const bad of [undefined, '', '2026', '2026-13', '2026-00', '11-2026', '2026-1', '2026-11-05']) {
    assert.equal(U.formatPhotoDate(bad, 'en'), '', String(bad));
  }
});

test('photoText uses the chosen language, then falls back', () => {
  const photo = { es: 'El grupo', en: 'The group' };
  assert.equal(U.photoText(photo, 'en'), 'The group');
  assert.equal(U.photoText(photo, 'es'), 'El grupo');
  assert.equal(U.photoText({ es: 'Solo español' }, 'en'), 'Solo español');
  assert.equal(U.photoText(null, 'en'), '');
});

test('photoProblems accepts a complete entry', () => {
  assert.deepEqual(U.photoProblems({ file: '2026-11-puente.jpg', date: '2026-11', es: 'a', en: 'b' }), []);
  assert.deepEqual(U.photoProblems({ file: 'run.webp', es: 'a', en: 'b' }), []);
});

test('photoProblems explains what is wrong', () => {
  assert.equal(U.photoProblems(null).length, 1);
  assert.match(U.photoProblems({ file: 'photo.heic', es: 'a', en: 'b' })[0], /file/);
  assert.match(U.photoProblems({ file: '../secret.jpg', es: 'a', en: 'b' })[0], /file/);
  assert.match(U.photoProblems({ file: 'a.jpg', date: 'Nov 2026', es: 'a', en: 'b' })[0], /date/);
  assert.deepEqual(U.photoProblems({ file: 'a.jpg' }).length, 2);
});

test('validPhotos keeps only entries with a usable file name', () => {
  const list = [{ file: 'a.jpg' }, { file: 'b.txt' }, null, { file: 'sub/c.jpg' }, { file: 'd.PNG' }];
  assert.deepEqual(U.validPhotos(list).map((p) => p.file), ['a.jpg', 'd.PNG']);
  assert.deepEqual(U.validPhotos(undefined), []);
});
