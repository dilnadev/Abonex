/**
 * Scroll reveals.
 *
 * One IntersectionObserver for the whole page. Each element is unobserved the
 * moment it reveals, so the observer empties itself as the user scrolls and
 * costs nothing by the time they reach the footer.
 *
 * Stagger is CSS-side: `style="--d:2"` becomes a 140ms transition-delay.
 */
export function initReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  // No IntersectionObserver, or the user prefers reduced motion: show
  // everything immediately rather than leaving content invisible.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduced) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.1 }
  );

  targets.forEach((el) => {
    /**
     * Anything already inside the fold reveals immediately. The -12% bottom
     * rootMargin exists to hold a reveal back until the element is properly
     * in view, but it also shrinks the trigger zone — so content sitting just
     * above the fold would sit at opacity 0 waiting for a scroll that may
     * never come. The hero's credibility strip did exactly that.
     */
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('is-visible');
      return;
    }

    observer.observe(el);
  });
}

/** Releases the hero headline masks once fonts have settled. */
export function initHeroLoad() {
  const start = () => document.body.classList.add('is-loaded');

  if (document.fonts && document.fonts.ready) {
    // Never wait on fonts indefinitely.
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]).then(start);
  } else {
    requestAnimationFrame(start);
  }
}
