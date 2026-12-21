/* "New" badge, career path that fills on scroll, and the PhishGuard example scan. */
(() => {
  // Latest upgrades: mark the top entry as new for its first 30 days.
  const newest = document.querySelector('#updates .upd-list li');
  const date = newest && newest.querySelector('time');
  if (date && Date.now() - new Date(date.dateTime) < 30 * 864e5) {
    const badge = document.createElement('span');
    badge.className = 'upd-new';
    badge.textContent = 'New';
    newest.querySelector('.upd-text strong').append(' ', badge);
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Career path: the gold line follows the reader down and never rewinds.
  const rows = [...document.querySelectorAll('.edu-timeline .edu-row')].map(el => ({ el, fill: 0 }));
  if (rows.length) {
    rows.forEach(row => row.el.parentElement.classList.add('path-on'));
    let frame = 0;
    const update = () => {
      frame = 0;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const front = window.innerHeight * (atEnd ? 1 : 0.7);
      rows.forEach(row => {
        if (row.fill >= 1) return;
        const box = row.el.getBoundingClientRect();
        const fill = Math.min(1, Math.max(0, (front - box.top) / box.height));
        if (fill <= row.fill) return;
        row.fill = fill;
        row.el.style.setProperty('--path', fill.toFixed(3));
        const body = row.el.querySelector('.edu-body');
        const dot = body.offsetTop + parseFloat(getComputedStyle(body, '::before').top) + 5;
        if (fill * box.height >= dot) row.el.classList.add('is-lit');
      });
      if (rows.every(row => row.fill >= 1)) {
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
      }
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    request();
  }

  // Phishing scan: plays when the card comes into view, and again on hover or focus.
  const scan = document.querySelector('.phish-scan');
  if (scan) {
    const card = scan.closest('.project-card');
    const play = () => scan.classList.add('is-scanning');
    scan.addEventListener('animationend', event => {
      if (event.target === scan) scan.classList.remove('is-scanning');
    });
    card.addEventListener('mouseenter', play);
    card.addEventListener('focus', play);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) play();
      }), { threshold: 0.9 }).observe(scan.parentElement);
    }
  }
})();
