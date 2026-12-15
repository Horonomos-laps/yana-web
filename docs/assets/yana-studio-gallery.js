/* Yana Studio screenshots: a thumbnail swaps the large picture. */
(function () {
  'use strict';
  document.querySelectorAll('[data-ys-gallery]').forEach((gallery) => {
    const main = gallery.querySelector('[data-ys-main]');
    const caption = gallery.querySelector('[data-ys-cap]');
    const thumbs = Array.from(gallery.querySelectorAll('[data-shot]'));
    thumbs.forEach((thumb) => thumb.addEventListener('click', () => {
      thumbs.forEach((other) => other.setAttribute('aria-pressed', String(other === thumb)));
      main.src = thumb.dataset.shot;
      main.alt = thumb.dataset.alt;
      caption.textContent = thumb.dataset.cap;
    }));
  });
})();
