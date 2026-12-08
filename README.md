# Social Runners Valencia

Bilingual (Spanish/English) one-page website for Social Runners Valencia, a relaxed running group that
meets one Saturday a month at 10:00 on Puente de Serranos for an easy 5 km run, followed by coffee.

- Live site: [socialrunners.es](https://socialrunners.es/)
- Meetup: [Social Runners Valencia](https://www.meetup.com/valencia-social-runners/)

Plain HTML, CSS and JavaScript. No framework and no dependencies to install.

## Editing content

- **Spanish** text is written directly in `index.html`.
- **English** text is in `locales/en.js`. Each key matches a `data-i18n` attribute in `index.html`.
- Run details (day, time, meeting point) appear in the hero, the 5 km card, the steps, the FAQ and the
  closing section. Search for "Serranos" or "10:00" in both files to find them all.

The page picks Spanish or English from the visitor's browser and remembers their choice. It uses the
system font on each device, so it loads nothing from other servers.

To preview, open `index.html` in a browser.

## Photos

The main photo is `images/group.jpg`, with `group.webp`, `group-800.jpg` and `group-800.webp`
(smaller versions for phones). Replace all four to change it.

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
- that the build contains the whole site and none of the repo-only files

## Build

```bash
npm run build
```

Copies the website files into `dist/`, which is what gets published. Tests, README and other repo
files are left out. If you add a new top-level file or folder to the site, add it to `SITE_FILES`
in `tools/build.js` (a test will tell you if a referenced file is missing from the build).

`_headers` sets security headers on Netlify, including a policy that only lets the page load files
from this site.

## Deploying

The site is hosted on Netlify and deployed by GitHub Actions (`.github/workflows/test.yml`):

1. Every push and pull request runs `npm test`.
2. On a push to `main`, if the tests pass, it builds `dist/` and deploys it to Netlify.
3. If a test fails, nothing is deployed and the live site stays as it was.

You can follow each run in the repo's **Actions** tab, and re-run a deploy there with **Run workflow**.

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
index.html          Page markup and Spanish content
styles.css          Styles
site-utils.js       Small helpers used by script.js (tested in tests/)
script.js           Language toggle, mobile menu, gallery, footer year
photos.js           List of gallery photos
locales/en.js       English translations
images/             Photos, icons and the link-preview image (share.jpg)
_headers            Netlify security headers
tools/build.js      Builds dist/ for deployment
tests/              Tests, run with npm test
.github/workflows/  Test and deploy workflow
package.json        npm test and npm run build
```
