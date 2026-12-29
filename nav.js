(() => {
  const current = document.querySelector('nav [aria-current="page"]');
  const other = document.querySelector('nav a:not([aria-current]):not(.contact)');
  const line = current.querySelector('.nav-line');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 420;
  const key = 'nav-slide:';
  let slide;

  function move(from, to, elapsed = 0) {
    if (reduced.matches || !line.animate || elapsed < 0 || elapsed >= duration) return;
    const origin = current.getBoundingClientRect().left;
    const frames = [from, to].map(link => {
      const { left, width } = link.getBoundingClientRect();
      return { left: `${left - origin}px`, width: `${width}px` };
    });
    slide?.cancel();
    slide = line.animate(frames, {
      duration, delay: -elapsed, easing: 'cubic-bezier(.4, 0, .2, 1)',
      fill: to === current ? 'none' : 'forwards'
    });
  }

  // Start immediately and let the browser follow the link normally.
  other.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || reduced.matches) return;
    move(current, other);
    try {
      sessionStorage.setItem(key + other.pathname, String(Date.now()));
    } catch {
      // Navigation still works when storage is disabled.
    }
  });

  // Consume the click once. A slow navigation may have already finished the slide.
  function elapsedSinceClick() {
    const arrival = key + location.pathname;
    try {
      const start = sessionStorage.getItem(arrival);
      if (!start) return duration;
      sessionStorage.removeItem(arrival);
      return Date.now() - Number(start);
    } catch {
      const navigation = performance.getEntriesByType('navigation')[0];
      if (navigation?.type === 'navigate' && document.referrer.startsWith(location.origin + '/')) {
        return performance.now();
      }
      return duration;
    }
  }
  move(other, current, elapsedSinceClick());

  // Discard the departing position before the browser caches this page for Back.
  window.addEventListener('pagehide', () => slide?.cancel());
})();
