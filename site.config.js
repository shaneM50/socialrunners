// Site-wide settings used when building the pages (tools/build.js).
// If the domain changes, change baseUrl here: canonical links, language links,
// the sitemap and social previews all use it.
module.exports = {
  name: 'Social Runners Valencia',
  baseUrl: 'https://socialrunners.es',
  meetupUrl: 'https://www.meetup.com/valencia-social-runners/',
  mapUrl: 'https://maps.app.goo.gl/UsYmmwjTz7rKwkni6',
  pages: {
    es: { path: '/', locale: 'es_ES' },
    en: { path: '/en/', locale: 'en_GB' },
  },
};
