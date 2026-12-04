/**
 * ABONEX Solutions — entry point.
 *
 * Everything that reacts to scroll shares ONE rAF-throttled listener. Separate
 * scroll handlers per module is the usual way these pages end up janky.
 */

import { initReveal, initHeroLoad } from './reveal.js?v=228';
import { initNav } from './nav.js?v=228';
import { initProcess } from './process.js?v=228';
import { initForm } from './form.js?v=228';
import { initGsapMotion } from './gsap-motion.js?v=228';
import { initHeroMotion } from './gsap-hero.js?v=228';
import { initNavMotion } from './gsap-nav.js?v=228';
import { initServicesMotion } from './gsap-services.js?v=228';
import { initWorkMotion } from './gsap-work.js?v=228';
import { initFeatureDeck } from './gsap-features.js?v=228';
import { initAboutMotion } from './gsap-about.js?v=228';
import { initCtaWaves } from './gsap-cta.js?v=228';

/* ------------------------------------------------------------ scroll bar */

function initScrollProgress() {
  const bar = document.getElementById('scrollbar');
  if (!bar) return;

  return () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const p = scrollable > 0 ? window.scrollY / scrollable : 0;
    bar.style.transform = `scaleX(${Math.min(Math.max(p, 0), 1).toFixed(4)})`;
  };
}

/* --------------------------------------------------------- hero parallax */

function initHeroParallax() {
  const el = document.getElementById('heroParallax');
  if (!el) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  return () => {
    // Only while the hero is on screen, and only a gentle drift.
    if (window.scrollY > window.innerHeight * 1.2) return;
    el.style.setProperty('--py', `${(window.scrollY * -0.06).toFixed(2)}px`);
  };
}

/* ------------------------------------------------------------------ boot */

function boot() {
  initReveal();
  initHeroLoad();
  initForm();

  const nav = initNav();

  // GSAP owns the process rail when available (scrubbed, smoothed), the stat
  // count-up, and all hero motion. Falls back to the manual syncs when not.
  const gsapHandled = initGsapMotion();
  const heroHandled = initHeroMotion();
  initNavMotion();
  // The services grid carries no `.reveal` of its own, so this is the only
  // thing that animates it — and the only thing that needs to not hide it.
  initServicesMotion();
  // Same contract: the work grid carries no `.reveal` of its own.
  initWorkMotion();
  // The feature deck collapses its own list before driving it, so it must
  // not run twice and must not run at all under reduced motion.
  initFeatureDeck();
  initAboutMotion();
  // The CTA wave field is inline SVG; this only sets it moving.
  initCtaWaves();
  const syncProcess = gsapHandled ? null : initProcess();
  const syncScrollbar = initScrollProgress();
  const syncParallax = heroHandled ? null : initHeroParallax();

  const handlers = [
    nav?.syncStuck,
    nav?.syncSpy,
    syncProcess,
    syncScrollbar,
    syncParallax,
  ].filter(Boolean);

  if (handlers.length) {
    let queued = false;

    const run = () => {
      queued = false;
      handlers.forEach((fn) => fn());
    };

    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    run();
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
