// Site-wide settings used when building the pages (tools/build.js).
//
// Run details: change them here and every mention on both pages updates.
// In index.html and locales/en.js they are written as {{time}}, {{place}}, {{distance}},
// {{meetupUrl}}, {{meetupEventsUrl}} and {{mapUrl}}.
//
// If the domain changes, change baseUrl: canonical links, language links,
// the sitemap and social previews all use it.
module.exports = {
  name: 'Social Runners Valencia',
  baseUrl: 'https://socialrunners.es',

  details: {
    time: '10:00',
    place: 'Puente de Serranos',
    distance: '5 km',
    meetupUrl: 'https://www.meetup.com/valencia-social-runners/',
    meetupEventsUrl: 'https://www.meetup.com/valencia-social-runners/events/',
    mapUrl: 'https://maps.app.goo.gl/UsYmmwjTz7rKwkni6',
  },

  pages: {
    es: { path: '/', locale: 'es_ES' },
    en: { path: '/en/', locale: 'en_GB' },
  },
};
