/**
 * Navigation: sticky state, mobile overlay, and scroll-spy.
 *
 * Smooth anchor scrolling is handled in CSS (`scroll-behavior` plus
 * `scroll-padding-top` on <html>), so there is no scroll hijacking here.
 */

const STUCK_AT = 24;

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

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Let the anchor navigate, then close — otherwise the page jumps behind
    // a still-open overlay.
    menu.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => close());
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close({ refocus: true });
    });

    // A resize into desktop layout leaves the overlay orphaned.
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches) close();
    });
  }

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
