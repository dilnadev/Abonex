/**
 * Process rail: a scroll-linked progress line and step activation.
 *
 * One number drives everything — `p`, the section's progress through the
 * viewport from 0 to 1. CSS maps it to scaleY on mobile and scaleX on
 * desktop, so the same value serves both orientations.
 */
export function initProcess() {
  const section = document.getElementById('process');
  const rail = document.getElementById('processRail');
  const progress = document.getElementById('processProgress');
  if (!section || !rail || !progress) return;

  const steps = Array.from(rail.querySelectorAll('[data-step]'));
  if (!steps.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Opted out of motion: show the rail complete and every step active.
  if (reduced) {
    progress.style.setProperty('--p', '1');
    steps.forEach((step) => step.classList.add('is-active'));
    return;
  }

  const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

  const sync = () => {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;

    // 0 when the section top reaches 70% of the viewport; 1 once it has
    // travelled its own height plus a short tail.
    const span = rect.height + vh * 0.2;
    const p = clamp((vh * 0.7 - rect.top) / span, 0, 1);

    progress.style.setProperty('--p', p.toFixed(4));

    // A step lights up slightly before the line reaches it, so the dot never
    // appears to lag behind the rule.
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', p >= (i + 0.35) / steps.length);
    });
  };

  sync();
  return sync;
}
