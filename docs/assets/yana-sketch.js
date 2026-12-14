/* Yana — sketchbook theme behaviour (shared by the v3 sub-pages) */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal cards as they scroll in. Content is visible unless JS runs and IO exists. */
  var sel = '.legal-card, .dl-card, .info-card, .ver-card, .timeline-item, .wp-section, .wp-abstract, main figure';
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    var watch = function (el) { if (!el.classList.contains('sk-reveal')) { el.classList.add('sk-reveal'); io.observe(el); } };
    document.querySelectorAll(sel).forEach(watch);
    /* Timeline entries added later by updates-live.js */
    new MutationObserver(function () { document.querySelectorAll(sel).forEach(watch); })
      .observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  }

  /* One-tap copy buttons */
  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy-text');
      if (!navigator.clipboard || !text) return;
      navigator.clipboard.writeText(text).then(function () {
        var orig = btn.textContent;
        btn.textContent = { vi: 'Đã chép! ✓', ko: '복사됨! ✓' }[document.documentElement.lang.slice(0, 2)] || 'Copied! ✓';
        btn.style.background = 'var(--mint)';
        setTimeout(function () { btn.textContent = orig; btn.style.background = ''; }, 2000);
      });
    });
  });
})();
