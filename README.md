# Social Runners Valencia

Bilingual (Spanish/English) one-page website for Social Runners Valencia, a relaxed running group that
meets one Saturday a month at 10:00 on Puente de Serranos for an easy 5 km run, followed by coffee.

- Live site: [socialrunners.es](https://socialrunners.es/)
- Meetup: [Social Runners Valencia](https://www.meetup.com/valencia-social-runners/)

Plain HTML, CSS and JavaScript. No framework and no dependencies to install.

## Languages

The site has two real pages, so search engines can find both:

- **Spanish** at `/`, written directly in `index.html` (the template)
- **English** at `/en/`, created by `npm run build` from `index.html` plus the translations in `locales/en.js`

Every translatable element in `index.html` has a `data-i18n` key; `locales/en.js` has the English for
each key. The tests fail if a key is missing on either side, and the build stops if an English
translation is missing.

The ES/EN switch links between the two pages and remembers the choice. A visitor whose browser is in the
other language sees a small "This page is also available in English" bar instead of being redirected,
so search engines always see both pages.

## Editing content

**Run details** (time, meeting place, distance, Meetup and map links) live in one place:
`details` in `site.config.js`. In `index.html` and `locales/en.js` they are written as placeholders
(`{{time}}`, `{{place}}`, `{{distance}}`, `{{meetupUrl}}`, `{{meetupEventsUrl}}`, `{{mapUrl}}`),
which the build fills in on both pages. To change the time, change it once in `site.config.js`.
The tests fail if a detail is typed out by hand or a placeholder name is misspelled.

The domain is also in `site.config.js` (`baseUrl`).

Because of the placeholders, opening `index.html` directly shows `{{time}}` etc. To see the finished
pages, run `npm run build` and open `dist/index.html`.

## Photos

The main photo is `images/group.jpg`, with `group.webp`, `group-800.jpg` and `group-800.webp`
(smaller versions for phones). Replace all four to change it.

Link previews (WhatsApp, social media) use `images/og-image.jpg`: the group photo with the
group's name, 1200×630. It has no dates, times or places, so it doesn't go out of date.

To add a photo to the gallery:

1. Resize it to about 1600px on the long side and save it in `images/gallery/`.
   On a Mac this works for JPG, HEIC and AVIF:
   `sips -s format jpeg -Z 1600 photo.heic --out images/gallery/2026-11-puente.jpg`
2. Add a line to `photos.js`, newest first:
   `{ file: '2026-11-puente.jpg', date: '2026-11', es: 'El grupo en el puente', en: 'The group on the bridge' },`

The Photos section and its menu link appear automatically once `photos.js` has at least one photo.
Clicking a photo opens it larger.

## Tests

```bash
npm test
```

Needs Node.js 20 or newer; nothing to install. The tests check:

- the helpers in `site-utils.js` (language choice, photo dates, captions, photo validation)
- that every text in `index.html` has an English version in `locales/en.js`, with no leftover keys
- that links, anchors, images and scripts point at files and sections that exist
- that the page loads nothing from other servers
- that every entry in `photos.js` is complete, its file is in `images/gallery/`, and the list is newest first
- the built site: both pages fully in their language, canonical and hreflang links, social previews,
  structured data, sitemap, robots.txt, the 404 page, and that no repo-only files are published

## Build

```bash
npm run build
```

Creates `dist/`, which is what gets published:

- `index.html` (Spanish) and `en/index.html` (English), each with its own canonical link, language
  links (hreflang), social preview tags and structured data
- `sitemap.xml` and `robots.txt` for search engines
- `404.html`, shown by Netlify for any address that doesn't exist
- the shared styles, scripts and images, and `_headers` (security headers for Netlify)

Tests, translations, README and other repo files are left out. If you add a new top-level file or
folder to the site, add it to `STATIC_FILES` in `tools/build.js`.

## Deploying

The site is hosted on Netlify and deployed by GitHub Actions (`.github/workflows/test.yml`):

1. Every push and pull request runs `npm test`.
2. On a push to `main`, if the tests pass, it builds `dist/` and deploys it to Netlify.
3. If a test fails, nothing is deployed and the live site stays as it was.

You can follow each run in the repo's **Actions** tab, and re-run a deploy there with **Run workflow**.

The Netlify CLI version used for deploying is pinned (`NETLIFY_CLI_VERSION` in the workflow), so a new
release can't change deploys unexpectedly; update it now and then. Dependabot
(`.github/dependabot.yml`) opens a pull request each month when a GitHub Action has a new version;
the tests run on it, and you merge it if they pass.

### One-time setup

- **Netlify:** stop Netlify's own builds so it doesn't deploy untested code. At app.netlify.com, open the
  project, then Project configuration → Developer settings → Continuous deployment → Build settings →
  Configure → Build status → **Stopped builds** → Save. (Older menus call "Developer settings" "Build & deploy".)
- **Netlify token:** User settings → Applications → Personal access tokens → New access token.
- **Netlify project ID:** Project configuration → General → Project details → Project ID.
- **GitHub secrets:** in the repo, Settings → Secrets and variables → Actions → New repository secret.
  Add `NETLIFY_AUTH_TOKEN` (the token) and `NETLIFY_SITE_ID` (the project ID).

## Structure

```text
index.html          Spanish page, and the template for the English one
locales/en.js       English translations (used by the build)
site.config.js      Run details, links, domain, language page paths
styles.css          Styles
site-utils.js       Small helpers used by script.js (tested in tests/)
script.js           Language switch, mobile menu, gallery, footer year
photos.js           List of gallery photos
404.html            Page-not-found page
images/             Photos, icons and the link-preview image (og-image.jpg)
_headers            Netlify security headers
tools/build.js      Builds dist/ for deployment
tools/render.js     Creates each language's page from the template
tests/              Tests, run with npm test
.github/workflows/  Test and deploy workflow
.github/dependabot.yml  Monthly update checks for GitHub Actions
package.json        npm test and npm run build
```
