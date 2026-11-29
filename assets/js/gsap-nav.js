/**
 * Navbar entrance: the lockup, links and actions settle in before the hero
 * headline starts, so the bar reads as part of the page rather than something
 * that was already there.
 *
 * The hidden start state is set at runtime by gsap.set(), never in CSS. If
 * GSAP fails to load, this module never runs and the nav simply renders —
 * there is no stylesheet rule that could leave it stuck invisible.
 *
 * Shrink-on-scroll lives in components.css, driven by the .is-stuck class
 * nav.js already manages. No JS needed for it.
 */

export function initNavMotion() {
  // Drops the CSS hold. Must run on every path out of this function, or a
  // bar that was hidden for the entrance would stay hidden.
  const reveal = () => document.documentElement.classList.remove('nav-intro');

  const { gsap } = window;
  const nav = document.getElementById('nav');

  if (!gsap || !nav) {
    reveal();
    return false;
  }

  // Nothing to reveal: the bar is already correct, and animating it would be
  // exactly the motion the visitor asked not to see.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return true;
  }

  const logo = nav.querySelector('.logo');
  const links = nav.querySelectorAll('.nav__link');
  const actions = nav.querySelectorAll('.nav__actions > *');
  const parts = [logo, ...links, ...actions].filter(Boolean);

  if (!parts.length) {
    reveal();
    return true;
  }

  // Take the hidden state over as inline style BEFORE dropping the class, so
  // there is never a frame where the bar is painted at full opacity.
  gsap.set(parts, { opacity: 0, y: -10 });
  reveal();

  const tl = gsap.timeline({
    delay: 0.05,
    // Hand the elements back once settled, so no inline transform lingers to
    // interfere with the CSS hover and focus states.
    onComplete: () => gsap.set(parts, { clearProps: 'opacity,transform' }),
  });

  tl.to(logo, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' })
    .to(links, { opacity: 1, y: 0, duration: 0.5, stagger: 0.055, ease: 'power3.out' }, '-=0.35')
    .to(actions, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, '-=0.3');

  return true;
}
