(function () {
  'use strict';

  const U = window.SiteUtils;

  /* ---------- Storage (guarded: can throw in some private modes) ---------- */
  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
    },
  };

  /* ---------- Localisation ---------- */
  // Spanish is the text already written in index.html, so we read it from the page.
  const metaDescription = document.querySelector('meta[name="description"]');
  const textNodes = document.querySelectorAll('[data-i18n]');
  const attrNodes = document.querySelectorAll('[data-i18n-attr]');

  const ES = {
    'meta.title': document.title,
    'meta.description': metaDescription ? metaDescription.content : '',
    'photos.open': 'Abrir foto',
  };

  textNodes.forEach((el) => {
    ES[el.dataset.i18n] = U.normaliseText(el.textContent);
  });

  attrNodes.forEach((el) => {
    U.parseAttrSpec(el.dataset.i18nAttr).forEach(([attr, key]) => {
      if (!(key in ES)) ES[key] = el.getAttribute(attr) || '';
    });
  });

  const LOCALES = { es: ES, en: window.LOCALE_EN || {} };
  let currentLang = 'es';
  const t = (key) => U.translate(LOCALES, currentLang, key);

  function setLanguage(lang) {
    if (!LOCALES[lang]) return;
    currentLang = lang;

    textNodes.forEach((el) => {
      const value = t(el.dataset.i18n);
      if (value) el.textContent = value;
    });

    attrNodes.forEach((el) => {
      U.parseAttrSpec(el.dataset.i18nAttr).forEach(([attr, key]) => {
        const value = t(key);
        if (value) el.setAttribute(attr, value);
      });
    });

    document.title = t('meta.title');
    if (metaDescription) metaDescription.content = t('meta.description');
    document.documentElement.lang = lang;

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    });

    renderGallery();
    store.set('preferredLanguage', lang);
  }

  /* ---------- Photo gallery (data in photos.js) ---------- */
  const photos = U.validPhotos(window.PHOTOS);
  const photoSection = document.getElementById('photos');
  const photoGrid = photoSection ? photoSection.querySelector('.photo-grid') : null;
  const lightbox = document.querySelector('.lightbox');

  function openPhoto(photo) {
    if (!lightbox) return;
    const img = lightbox.querySelector('img');
    const text = U.photoText(photo, currentLang);
    img.src = 'images/gallery/' + photo.file;
    img.alt = text;
    lightbox.querySelector('.lightbox-caption').textContent =
      [text, U.formatPhotoDate(photo.date, currentLang)].filter(Boolean).join(', ');
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
    else window.open(img.src, '_blank');
  }

  function renderGallery() {
    if (!photoSection || !photoGrid || !photos.length) return;
    photoSection.hidden = false;
    const navItem = document.querySelector('.nav-photos');
    if (navItem) navItem.hidden = false;

    photoGrid.replaceChildren();
    photos.forEach((photo) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-thumb';
      btn.setAttribute('aria-label', t('photos.open') + ': ' + U.photoText(photo, currentLang));

      const img = document.createElement('img');
      img.src = 'images/gallery/' + photo.file;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      btn.appendChild(img);
      btn.addEventListener('click', () => openPhoto(photo));
      li.appendChild(btn);

      const date = U.formatPhotoDate(photo.date, currentLang);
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

  /* ---------- Language buttons ---------- */
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  const startLang = U.pickLanguage(store.get('preferredLanguage'), navigator.language);
  if (startLang !== 'es') setLanguage(startLang);
  else renderGallery();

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
