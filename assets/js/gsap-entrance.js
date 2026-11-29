/**
 * Shared entrance primitives.
 *
 * Two sections now bring content in on scroll — the services bento and the
 * work grid — and both want the same four things: hide, wait for a scroll
 * position, settle, and hand the transform back to CSS afterwards. Their
 * choreography is genuinely different (services waves diagonally across a
 * bento and carries a glyph per card; work batches two columns that reach the
 * fold at different times), so what lives here is the *state* and the safety
 * net, not the sequencing. Anything section-specific stays in its own module.
 */

/** The string form of --ease-out-expo, cubic-bezier(.16, 1, .3, 1). */
export const EASE = 'expo.out';

/**
 * Everything the entrance writes inline, so the resting element is clean.
 *
 * Clearing the transform is the load-bearing half: a card that keeps an inline
 * transform silently outranks the CSS `:hover` rule that is supposed to own it
 * at rest, which is the bug this codebase keeps relearning.
 */
const CLEARED = 'willChange,transform,opacity,visibility';

/**
 * Hidden state. Callers pass their own travel — the services bento rises 34px
 * at 0.975, the work grid 60px at 0.96 — because a tile in a dense grid and a
 * full-width mockup do not want the same distance.
 */
export function hiddenState(extra) {
  return { autoAlpha: 0, willChange: 'transform', ...extra };
}

/** The matching resting state. Always lands at y:0, scale:1. */
export function restState(extra) {
  return { autoAlpha: 1, y: 0, scale: 1, ease: EASE, clearProps: CLEARED, ...extra };
}

/** Has any part of the element reached the fold? */
export function inView(el) {
  return el.getBoundingClientRect().top < window.innerHeight;
}

/**
 * Last resort for a trigger that should have fired and did not — a start
 * measured against a stale layout, a refresh that lands wrong. Invisible
 * content is a failure of the page, not a missing flourish, and the inline
 * nav failsafe in index.html sets the precedent.
 *
 * `hasSettled` is what separates "never ran" from "running right now", so a
 * stagger in flight is never double-driven. The viewport test belongs to the
 * caller: below the fold is the *normal* state of a section nobody has
 * scrolled to yet, and settling on that alone throws the entrance away at
 * load, before anyone could see it.
 */
export function failsafe(ScrollTrigger, hasSettled, settleVisible) {
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    if (hasSettled()) return;

    requestAnimationFrame(() => {
      if (hasSettled()) return;
      settleVisible();
    });
  }, { once: true });
}
