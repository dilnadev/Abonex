/**
 * Services index: a label that tracks the pointer across the rows.
 *
 * Desktop pointers only. Touch devices have no hover state to annotate, and
 * reduced-motion users have opted out of exactly this kind of flourish — both
 * are excluded in CSS and again here so the listeners are never attached.
 */
export function initServices() {
  const list = document.getElementById('servicesList');
  if (!list) return;

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reduced) return;

  const label = document.createElement('div');
  label.className = 'services__cursor';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = 'Enquire';
  document.body.appendChild(label);

  let x = 0;
  let y = 0;
  let queued = false;

  const paint = () => {
    queued = false;
    label.style.transform =
      `translate(${x}px, ${y}px) translate(-50%, -150%) scale(${
        label.classList.contains('is-active') ? 1 : 0.85
      })`;
  };

  const onMove = (e) => {
    x = e.clientX;
    y = e.clientY;
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  };

  list.addEventListener('pointerenter', (e) => {
    onMove(e);
    label.classList.add('is-active');
  });

  list.addEventListener('pointermove', onMove);

  list.addEventListener('pointerleave', () => {
    label.classList.remove('is-active');
    paint();
  });
}
