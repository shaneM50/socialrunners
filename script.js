(function () {
  'use strict';

  const U = window.SiteUtils;
  const lang = document.documentElement.lang === 'en' ? 'en' : 'es';

  /* ---------- Storage (guarded: can throw in some private modes) ---------- */
  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
    },
  };

  /* ---------- Language ----------
     Spanish (/) and English (/en/) are separate pages, so search engines can find both.
     The ES/EN switch is a pair of links; we only remember the choice. */
  const langLinks = document.querySelectorAll('.lang-btn[data-lang]');
  const linkFor = (code) => {
    const a = document.querySelector(`.lang-btn[data-lang="${code}"]`);
    return a ? a.getAttribute('href') : null;
  };

  // When the page is opened straight from disk (file://), folders don't open their index.html.
  if (location.protocol === 'file:') {
    langLinks.forEach((a) => {
      const href = a.getAttribute('href');
      if (href.endsWith('/')) a.setAttribute('href', href + 'index.html');
    });
  }

  langLinks.forEach((a) => {
    a.addEventListener('click', () => store.set('preferredLanguage', a.dataset.lang));
  });

  const saved = store.get('preferredLanguage');

  // Someone who chose English before and lands on the Spanish home page goes to English.
  // (Only an explicit earlier choice does this, so search engines always see both pages.)
  if (lang === 'es' && saved === 'en' && linkFor('en')) {
    location.replace(linkFor('en'));
    return;
  }

  // First visit with a browser in the other language: offer a link, don't redirect.
  const SUGGEST = {
    en: { text: 'This page is also available in English.', link: 'Read in English', close: 'Dismiss' },
    es: { text: 'Esta página también está en español.', link: 'Leer en español', close: 'Cerrar' },
  };

  const suggested = U.pickLanguage(null, navigator.language);
  if (!saved && suggested !== lang && linkFor(suggested)) {
    const s = SUGGEST[suggested];
    const bar = document.createElement('div');
    bar.className = 'lang-suggest';
    bar.lang = suggested;

    const text = document.createElement('p');
    text.textContent = s.text + ' ';
    const link = document.createElement('a');
    link.href = linkFor(suggested);
    link.textContent = s.link;
    link.addEventListener('click', () => store.set('preferredLanguage', suggested));
    text.appendChild(link);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lang-suggest-close';
    close.setAttribute('aria-label', s.close);
    close.textContent = '×';
    close.addEventListener('click', () => {
      store.set('preferredLanguage', lang);
      bar.remove();
    });

    bar.append(text, close);
    const header = document.querySelector('.site-header');
    if (header) header.after(bar);
  }

  /* ---------- Photo gallery (data in photos.js) ---------- */
  const photos = U.validPhotos(window.PHOTOS);
  const photoSection = document.getElementById('photos');
  const photoGrid = photoSection ? photoSection.querySelector('.photo-grid') : null;
  const lightbox = document.querySelector('.lightbox');
  // Gallery images live next to the Spanish page; from /en/ they are one folder up.
  const imageBase = (document.querySelector('link[rel="stylesheet"]').getAttribute('href') || '')
    .replace(/styles\.css$/, '') + 'images/gallery/';

  function openPhoto(photo) {
    if (!lightbox) return;
    const img = lightbox.querySelector('img');
    const text = U.photoText(photo, lang);
    img.src = imageBase + photo.file;
    img.alt = text;
    lightbox.querySelector('.lightbox-caption').textContent =
      [text, U.formatPhotoDate(photo.date, lang)].filter(Boolean).join(', ');
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
    else window.open(img.src, '_blank');
  }

  if (photoSection && photoGrid && photos.length) {
    photoSection.hidden = false;
    const navItem = document.querySelector('.nav-photos');
    if (navItem) navItem.hidden = false;
    const openLabel = photoGrid.dataset.openLabel || 'Open photo';

    photos.forEach((photo) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-thumb';
      btn.setAttribute('aria-label', openLabel + ': ' + U.photoText(photo, lang));

      const img = document.createElement('img');
      img.src = imageBase + photo.file;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      btn.appendChild(img);
      btn.addEventListener('click', () => openPhoto(photo));
      li.appendChild(btn);

      const date = U.formatPhotoDate(photo.date, lang);
      if (date) {
        const cap = document.createElement('span');
        cap.className = 'photo-date';
        cap.textContent = date;
        li.appendChild(cap);
      }
      photoGrid.appendChild(li);
    });
  }

  if (lightbox) {
    lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
    // A click on the dark backdrop closes it.
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
  }

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('site-menu');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Footer year ---------- */
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
