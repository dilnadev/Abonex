/**
 * Navigation: sticky state, mobile overlay, anchor scrolling, and scroll-spy.
 */

const STUCK_AT = 24;

/* How far, in viewport heights, counts as a long jump. */
const LONG_JUMP = 2.5;

/**
 * Scroll to a same-page target.
 *
 * This used to be left entirely to the browser - CSS `scroll-behavior:
 * smooth` plus `scroll-padding-top`, no JavaScript. That breaks on Android.
 * The URL bar collapses as soon as the page starts moving, the viewport
 * grows, the layout shifts underneath the running animation, and the scroll
 * lands short: measured 229px off on the jump from the top to #contact. The
 * longer the animation, the wider the window for it to happen, and that
 * particular jump is 11,000px and took 2.6 seconds.
 *
 * So long jumps go instantly. That removes the window completely, and it is
 * the better interaction anyway - nobody wants to watch two and a half
 * seconds of scenery to reach the contact form. Short hops keep the smooth
 * animation, where the toolbar has no real chance to move.
 *
 * `instant` rather than `auto` is deliberate: `auto` defers to the CSS
 * scroll-behavior, which is `smooth`, so it would not jump at all.
 *
 * scrollIntoView rather than scrollTo, because it honours the
 * scroll-padding-top that keeps headings clear of the sticky bar.
 */
function scrollToHash(hash) {
  const target = hash && hash.length > 1 ? document.querySelector(hash) : null;
  if (!target) return false;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const distance = Math.abs(target.getBoundingClientRect().top);
  const far = distance > window.innerHeight * LONG_JUMP;

  target.scrollIntoView({ behavior: reduced || far ? 'instant' : 'smooth', block: 'start' });

  // Keep the address bar and the back button honest, without the second jump
  // that assigning location.hash would cause.
  if (location.hash !== hash) history.pushState(null, '', hash);



  /* The second half of the Android problem, and a different fault from the
     first: the URL bar collapses as the page moves, the viewport grows, and
     every vh-sized section below grows with it. The target slides down after
     we have already arrived - about 125px, so the heading sits above the fold
     with no scrolling left to do about it.

     Going instantly does not help here, because the shift happens after the
     scroll rather than during it. The fix is to notice the resize and
     re-align, briefly, and only while the target is still on screen: if the
     reader has already scrolled somewhere else, dragging the page back under
     them is far worse than being 125px out. */
  const deadline = Date.now() + 1500;

  const realign = () => {
    if (Date.now() > deadline) return stopWatching();
    if (Math.abs(target.getBoundingClientRect().top) > window.innerHeight) return stopWatching();
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
  };

  const stopWatching = () => window.removeEventListener('resize', realign);

  window.addEventListener('resize', realign);
  setTimeout(stopWatching, 1500);

  return true;
}

export function initNav() {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('mobileMenu');
  if (!nav) return;

  /* ---------------------------------------------------- sticky nav state */

  let stuck = false;
  const syncStuck = () => {
    const should = window.scrollY > STUCK_AT;
    if (should !== stuck) {
      stuck = should;
      nav.classList.toggle('is-stuck', stuck);
    }
  };
  syncStuck();

  /* -------------------------------------------------------- mobile menu */

  let closeMenu = () => {};

  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('is-locked', open);
    };

    const close = ({ refocus = false } = {}) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      setOpen(false);
      if (refocus) toggle.focus();
    };
    closeMenu = close;

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close({ refocus: true });
    });

    // A resize into desktop layout leaves the overlay orphaned.
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches) close();
    });
  }

  /* --------------------------------------------------- anchor navigation */

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      // Leave modified clicks alone - they are someone opening a new tab.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const hash = link.getAttribute('href');
      if (!hash || hash === '#' || !document.querySelector(hash)) return;

      event.preventDefault();

      if (menu && menu.contains(link)) {
        closeMenu();
        // One frame before scrolling, so the body unlock has actually taken
        // effect. Scrolling while overflow:hidden is still applied is the
        // other half of the Android bug - the close and the scroll were
        // landing in the same tick, and the scroll was computed against the
        // locked layout.
        requestAnimationFrame(() => scrollToHash(hash));
        return;
      }

      scrollToHash(hash);
    });
  });

  /* ------------------------------------------------------------ scroll-spy */

  const links = Array.from(nav.querySelectorAll('.nav__link[href^="#"]'));
  const sections = links
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const syncSpy = () => {
    if (!sections.length) return;

    // The section occupying the line just below the nav is the current one.
    const line = window.scrollY + window.innerHeight * 0.3;
    let current = null;

    sections.forEach((section) => {
      if (section.offsetTop <= line) current = section;
    });

    // At the very bottom, always highlight the last section — short final
    // sections otherwise never activate.
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;
    if (atBottom) current = sections[sections.length - 1];

    links.forEach((link) => {
      const active = current && link.getAttribute('href') === `#${current.id}`;
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  syncSpy();

  return { syncStuck, syncSpy };
}
