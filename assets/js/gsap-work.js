/**
 * Selected Work motion: each project mockup rises into place as it reaches
 * the fold.
 *
 * The grid is two columns with a large `nth-child(even)` top margin, so the
 * four items never cross the trigger line together — on a wide screen a left
 * item and the one below it arrive within a frame of each other, on a narrow
 * one they arrive alone. ScrollTrigger.batch is built for exactly that: it
 * collects whatever entered within the same interval and staggers that group,
 * so a pair gets the offset and a lone card does not sit waiting for one.
 *
 * Transform ownership splits by element rather than by time. GSAP owns
 * `.work__item` for the entrance and clears itself off when it lands; CSS owns
 * `.work__frame img` for the hover lift. They never touch the same transform,
 * which is why the hover works mid-entrance and after it without a handoff.
 *
 * Progressive by design: returns false when GSAP is unavailable. The items
 * carry no `.reveal`, so nothing has hidden them — a blocked CDN leaves four
 * readable projects rather than four blank gaps.
 */

import { hiddenState, restState, inView, failsafe } from './gsap-entrance.js?v=130';

const GRID = '.work__grid';
const ITEM = '.work__item';

/* ------------------------------------------------------------- entrance */

function enterItems(gsap, ScrollTrigger, items) {
  gsap.set(items, hiddenState({ y: 60, scale: 0.96 }));

  // Tracks what is still hidden, so the failsafe can tell a card that never
  // ran from one that already has.
  const pending = new Set(items);

  const settle = (batch) => {
    batch.forEach((el) => pending.delete(el));

    gsap.to(batch, restState({
      duration: 1.1,
      ease: 'power3.out',
      stagger: 0.18,
    }));
  };

  ScrollTrigger.batch(items, {
    start: 'top 80%',
    once: true,
    onEnter: settle,
  });

  failsafe(ScrollTrigger, () => pending.size === 0, () => {
    // Only the ones actually on screen: the staggered second column is often
    // still below the fold at load and is simply waiting its turn.
    const visible = [...pending].filter(inView);
    if (visible.length) settle(visible);
  });
}

/* ------------------------------------------------------------------ boot */

export function initWorkMotion() {
  const { gsap, ScrollTrigger } = window;
  const grid = document.querySelector(GRID);

  if (!gsap || !ScrollTrigger || !grid) return false;

  const items = gsap.utils.toArray(ITEM, grid);
  if (!items.length) return false;

  gsap.registerPlugin(ScrollTrigger);

  // Nothing to settle: the items carry no `.reveal`, so they are already in
  // their resting state. Reduced motion means leaving them there, and the CSS
  // kill-switch neutralises the hover lift to match.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;

  enterItems(gsap, ScrollTrigger, items);

  return true;
}
