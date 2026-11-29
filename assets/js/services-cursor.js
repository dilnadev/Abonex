/**
 * The "Enquire" label that tracks the pointer across the services grid.
 *
 * Carried over from the predecessor editorial services index, where the label
 * annotated eight hairline rows. The rows became a bento grid and the module
 * was left behind in _source/ — the behaviour is still the right one, so this
 * is the same code with its listeners handed upward.
 *
 * It deliberately attaches nothing itself. gsap-services.js owns the single
 * pointermove feed for the grid and calls in here, because two effects reading
 * the same pointer through two handlers is how a page ends up doing the same
 * work twice. The gating that used to live here — fine pointers only, and
 * never under reduced motion — now lives in that module's matchMedia query,
 * which also reverts this label when the query stops matching.
 */
export function createCursorLabel() {
  const label = document.createElement('div');
  label.className = 'services__cursor';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = 'Enquire';
  document.body.appendChild(label);

  let x = 0;
  let y = 0;
  let active = false;
  let queued = false;

  const paint = () => {
    queued = false;
    // Sits above and centred on the cursor rather than under it, so the label
    // never covers the card edge the pointer is reading.
    label.style.transform =
      `translate(${x}px, ${y}px) translate(-50%, -150%) scale(${active ? 1 : 0.85})`;
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };

  return {
    move(clientX, clientY) {
      x = clientX;
      y = clientY;
      schedule();
    },

    enter() {
      active = true;
      label.classList.add('is-active');
      schedule();
    },

    leave() {
      active = false;
      label.classList.remove('is-active');
      schedule();
    },

    destroy() {
      label.remove();
    },
  };
}
