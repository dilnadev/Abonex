/**
 * GSAP enhancements: the stat count-up and the scroll-scrubbed process rail.
 *
 * Deliberately additive. The existing reveal, nav and services modules are
 * untouched — they are 5.5KB, they work, and swapping them for library calls
 * would buy nothing a visitor can see.
 *
 * Progressive by design: returns false when GSAP is unavailable (CDN blocked,
 * offline, script error), and main.js then falls back to its own hand-rolled
 * process sync. Nothing here is load-bearing for content.
 */

const RAIL_BAR = '#processProgress';
const RAIL_SECTION = '#process';

/** Final resting state, used for reduced motion and as the failure fallback. */
function settle() {
  const bar = document.querySelector(RAIL_BAR);
  if (bar) bar.style.setProperty('--p', '1');
  document.querySelectorAll('[data-step]').forEach((step) => step.classList.add('is-active'));
}

/**
 * Counts each stat up from zero as it scrolls into view.
 *
 * The digits are never zeroed until the tween actually starts, so a trigger
 * that never fires leaves the real number on screen rather than a stuck "0".
 */
function countUpStats(gsap, ScrollTrigger) {
  document.querySelectorAll('.stat__num').forEach((el) => {
    const end = Number(el.dataset.count);

    // "0 templates used" has nothing to count to, and a non-numeric value
    // means the markup changed — leave both exactly as authored.
    if (!Number.isFinite(end) || end === 0) return;

    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        const counter = { value: 0 };

        gsap.to(counter, {
          value: end,
          duration: 1.3,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(counter.value));
          },
          // Guarantees the exact authored figure, never a rounding artefact
          onComplete: () => {
            el.textContent = String(end);
          },
        });
      },
    });
  });
}

/**
 * Drives the process rail from scroll position with a little smoothing.
 *
 * Writes the same `--p` custom property the CSS already reads (scaleY on
 * mobile, scaleX on desktop), so one value still serves both orientations.
 * A proxy object is tweened rather than the variable directly — unregistered
 * custom properties are strings to the browser, and this keeps the numeric
 * interpolation in JS where it is predictable.
 */
function scrubProcessRail(gsap) {
  const bar = document.querySelector(RAIL_BAR);
  const section = document.querySelector(RAIL_SECTION);
  const steps = Array.from(document.querySelectorAll('[data-step]'));

  if (!bar || !section || !steps.length) return;

  const progress = { value: 0 };

  const paint = () => {
    bar.style.setProperty('--p', progress.value.toFixed(4));

    // Same threshold as the module this replaces: a step lights slightly
    // before the line reaches it, so the dot never appears to lag the rule.
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', progress.value >= (i + 0.35) / steps.length);
    });
  };

  gsap.to(progress, {
    value: 1,
    ease: 'none',
    onUpdate: paint,
    scrollTrigger: {
      trigger: section,
      start: 'top 70%',
      end: 'bottom 45%',
      scrub: 0.5,
    },
  });
}

/**
 * Idle float on the About artwork. Desktop only.
 *
 * Applied to the <img>, not the <figure>: the figure carries `.reveal`, which
 * owns its transform. Stacking a second animation on the same property is
 * what left the hero parallax silently doing nothing.
 *
 * The period is deliberately out of step with the hero's 3.4s drift, so the
 * two never bob in lockstep as you scroll between them.
 *
 * Held to the pointer breakpoint by gsap.matchMedia() rather than a one-off
 * matchMedia read, because the read happens once at boot: a window crossing
 * 1024px afterwards would keep whichever answer it gave then, and crossing
 * downward would strand the image wherever the loop had got to. matchMedia
 * reverts the tween and the trigger it made when the query stops matching,
 * so the artwork is left at rest, not frozen mid-bob.
 */
function floatAbout(gsap, ScrollTrigger) {
  const img = document.querySelector('.about__visual img');
  const section = document.getElementById('about');

  if (!img || !section) return;

  // Degrade to no float rather than throwing. This runs before the load
  // listener below, so an exception here would take the ScrollTrigger
  // refresh with it and leave every trigger under the fold mismeasured.
  if (!gsap.matchMedia) return;

  gsap.matchMedia().add('(min-width: 1024px)', () => {
    const drift = gsap.to(img, {
      y: -14,
      duration: 4.2,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    });

    // An infinite tween running while the visitor reads the footer is wasted
    // battery, so it only ticks while the section is on screen.
    const gate = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (self.isActive ? drift.play() : drift.pause()),
    });

    return () => {
      gate.kill();
      drift.kill();
    };
  });
}

export function initGsapMotion() {
  const { gsap, ScrollTrigger } = window;

  if (!gsap || !ScrollTrigger) return false;

  gsap.registerPlugin(ScrollTrigger);

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    settle();
    return true;
  }

  countUpStats(gsap, ScrollTrigger);
  scrubProcessRail(gsap);
  floatAbout(gsap, ScrollTrigger);

  // The hero image settles late and shifts everything below it; without this
  // every trigger below the fold is measured against a stale layout.
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  return true;
}
