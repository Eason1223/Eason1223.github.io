(() => {
  const current = document.querySelector('nav [aria-current="page"]');
  const other = document.querySelector('nav a:not([aria-current]):not(.contact)');
  const line = current.querySelector('.nav-line');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 420;
  const navigation = performance.getEntriesByType('navigation')[0];
  const key = 'nav-played:';
  let slide;
  let leaving = false;

  function move(from, to, elapsed = 0) {
    if (reduced.matches || !line.animate || !Number.isFinite(elapsed) || elapsed >= duration) return;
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
    leaving = true;
    move(current, other);
  });

  // Transfer only the animation time played before the old page disappeared.
  // Fetching styles and scripts on the new page must not use up the slide.
  window.addEventListener('pagehide', () => {
    if (leaving) {
      try {
        sessionStorage.setItem(key + other.pathname, String(slide?.currentTime ?? 0));
      } catch {
        // The destination can still recognize the previous page by its URL.
      }
      leaving = false;
    }
    slide?.cancel();
  });

  function playedTime() {
    const arrival = key + location.pathname;
    let fallback = 0;
    try {
      const saved = sessionStorage.getItem(arrival);
      if (saved !== null) {
        sessionStorage.removeItem(arrival);
        // Let a fast page swap cover the gentle start, never the whole slide.
        return Math.max(Number(saved), Math.min(performance.now(), 50));
      }
    } catch {
      // Without storage, estimate how long the previous page was still visible.
      fallback = navigation?.responseStart ?? 0;
    }

    // An older cached homepage has no handoff. Treat / and /index.html alike.
    if (!document.referrer) return null;
    const previous = new URL(document.referrer);
    if (previous.origin !== location.origin) return null;
    return previous.pathname.replace(/\/$/, '/index.html') === other.pathname ? fallback : null;
  }

  if (!navigation || navigation.type === 'navigate') {
    move(other, current, playedTime());
  }
})();
