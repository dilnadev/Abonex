/**
 * Hero motion: scroll parallax, the floating icon tiles, scroll-out exit and
 * a per-character headline reveal.
 *
 * The device artwork does not move under its own power. It had an idle bob
 * and a pointer tilt once; both are gone, because a product render that
 * sways reads as a sticker rather than as hardware sitting in the scene.
 * Floating belongs to the icons alone - that contrast is the whole effect.
 *
 * Transform ownership is the rule that keeps this working. `.reveal` owns
 * .hero__composition, ScrollTrigger owns .hero__parallax, and the icon layer
 * splits its own two jobs across .hero__icon and .hero__icon-tile. Stacking
 * two of them on one element is what left the original parallax writing --py
 * into a transform that never applied.
 *
 * Every piece degrades independently: no GSAP at all falls back to the manual
 * parallax in main.js, and no SplitText falls back to the CSS line reveal.
 */

const EASE = 'power3.out';

/* ---------------------------------------------------- scroll parallax */

function parallax(gsap) {
  const el = document.getElementById('heroParallax');
  const hero = document.querySelector('.hero');
  if (!el || !hero) return;

  gsap.to(el, {
    y: -70,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* ------------------------------------------------------ pointer feed

   One pointermove listener for the hero, reporting the cursor as -1..1 from
   the centre. Nothing here moves anything: it only measures, and the icon
   layer is the sole subscriber.

   This is what is left of the old tilt() / float() pair. The artwork used to
   bob on a loop and lean toward the cursor, which fought the realism of the
   render - a photographed laptop that sways is a laptop that is not resting
   on anything. The devices are now completely still and only the tiles move
   around them, so the motion reads as tiles floating rather than the whole
   scene wobbling. */

function pointerFeed(hero, onPointer) {
  if (!onPointer) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let box = null;
  const measure = () => (box = hero.getBoundingClientRect());
  measure();

  const onMove = (event) => {
    if (!box) measure();
    if (event.clientY > box.bottom) return;

    onPointer(
      (event.clientX - (box.left + box.width / 2)) / (box.width / 2),
      (event.clientY - (box.top + box.height / 2)) / (box.height / 2)
    );
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  // Layout shifts as the hero image settles, so re-read rather than trust the
  // measurement taken at boot.
  window.addEventListener('scroll', () => (box = null), { passive: true });
}

/* ------------------------------------------------------ floating icons */

/**
 * The tiles orbiting the artwork: entrance, an idle drift, and depth under
 * the cursor.
 *
 * Per-tile drift is a fixed table rather than gsap.utils.random, so the
 * composition looks the same on every load and a tile that misbehaves can be
 * found by index. The point of the varied durations is that the five never
 * fall into step - a group breathing in unison reads as one object.
 *
 * Two elements, two owners, same as everywhere else in this file:
 *   .hero__icon       x / y      - pointer depth
 *   .hero__icon-tile  opacity, scale (entrance) then yPercent, rotation (idle)
 * The entrance and the idle loop share the tile but never touch the same
 * transform component, so neither has to wait for the other.
 *
 * Returns the handler pointerFeed() should call, or null when there is
 * nothing to move.
 */

const ICON_DRIFT = [
  { y: -13, rotation: -3.5, duration: 3.6 },
  { y: 11, rotation: 3.0, duration: 4.3 },
  { y: -15, rotation: 2.5, duration: 3.1 },
  { y: 12, rotation: -2.8, duration: 4.8 },
  { y: -10, rotation: 3.2, duration: 3.9 },
];

function icons(gsap, ScrollTrigger) {
  const layer = document.getElementById('heroIcons');
  const hero = document.querySelector('.hero');
  if (!layer || !hero) return null;

  // Only the tiles the current breakpoint actually shows: the CSS hides two
  // of them under 1024px, and animating a display:none element burns frames
  // to move something nobody can see.
  const visible = () =>
    Array.from(layer.querySelectorAll('.hero__icon')).filter((el) => el.offsetParent !== null);

  const shown = visible();
  if (!shown.length) return null;

  const tiles = shown.map((el) => el.querySelector('.hero__icon-tile'));

  /* entrance - outward from the artwork, just behind the composition reveal */
  gsap.from(tiles, {
    opacity: 0,
    scale: 0.4,
    duration: 0.85,
    ease: 'back.out(1.6)',
    stagger: { each: 0.09, from: 'center' },
    delay: 0.7,
  });

  /* idle drift - one loop per tile, each on its own clock */
  const drifts = tiles.map((tile, i) => {
    const d = ICON_DRIFT[i % ICON_DRIFT.length];

    return gsap.to(tile, {
      yPercent: d.y,
      rotation: d.rotation,
      duration: d.duration,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      // Offsetting the start matters more than the durations: identical
      // phases would still look synchronised for the first few seconds.
      delay: i * 0.35,
    });
  });

  // No infinite tween runs while someone is reading the FAQ: the loops stop
  // the moment the hero leaves the viewport.
  ScrollTrigger.create({
    trigger: hero,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => drifts.forEach((t) => (self.isActive ? t.play() : t.pause())),
  });

  /* pointer depth - --depth is how far this tile travels, so they separate */
  const movers = shown.map((el) => ({
    depth: parseFloat(getComputedStyle(el).getPropertyValue('--depth')) || 1,
    toX: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3' }),
    toY: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3' }),
  }));

  return (dx, dy) => {
    movers.forEach((m) => {
      // Against the cursor, and further than the artwork's own 10px, so the
      // tiles sit in front of it rather than on it.
      m.toX(dx * -26 * m.depth);
      m.toY(dy * -18 * m.depth);
    });
  };
}

/**
 * Touch counterpart to the pointer depth above, for the same reason
 * tiltOnScroll() exists: no cursor, so scroll progress drives the drift.
 */
function iconsOnScroll(gsap) {
  const layer = document.getElementById('heroIcons');
  const hero = document.querySelector('.hero');
  if (!layer || !hero) return;
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const shown = Array.from(layer.querySelectorAll('.hero__icon')).filter(
    (el) => el.offsetParent !== null
  );
  if (!shown.length) return;

  shown.forEach((el) => {
    const depth = parseFloat(getComputedStyle(el).getPropertyValue('--depth')) || 1;

    // yPercent, not y: a fixed pixel travel is a different fraction of the
    // composition at every breakpoint - 22px is ~4% of the 414px desktop box
    // but ~8% of the 224px phone box, which was enough swing to throw the
    // security tile clear off the laptop corner it is meant to sit on.
    // Against the tile's own size it stays proportional, because the tiles
    // shrink with the layout too (68px -> 46px -> 40px).
    gsap.fromTo(
      el,
      { yPercent: 30 * depth },
      {
        yPercent: -30 * depth,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 },
      }
    );
  });
}

/* -------------------------------------------------------- scroll out */

function exit(gsap) {
  const content = document.querySelector('.hero__content');
  const hero = document.querySelector('.hero');
  if (!content || !hero) return;

  gsap.to(content, {
    y: -55,
    opacity: 0.35,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* ------------------------------------------------ headline by letter */

function headline(gsap, SplitText) {
  const title = document.querySelector('.hero__title');
  if (!title || !SplitText) return false;

  const lines = title.querySelectorAll('.line-mask > span');
  if (!lines.length) return false;

  // Tell the CSS line reveal to stand down before splitting, so the two never
  // animate the same spans at once.
  title.classList.add('hero__title--split');

  const split = new SplitText(lines, { type: 'chars', charsClass: 'hero__char' });

  gsap.set(split.chars, { display: 'inline-block', willChange: 'transform' });

  gsap.from(split.chars, {
    yPercent: 118,
    duration: 0.85,
    ease: EASE,
    stagger: { each: 0.016 },
    // Hand the DOM back once the reveal is done; the parent spans are already
    // resting at transform:none, so the text simply stays put.
    onComplete: () => {
      split.revert();
      gsap.set(lines, { clearProps: 'all' });
    },
  });

  return true;
}

/* -------------------------------------------------------------- boot */

export function initHeroMotion() {
  const { gsap, ScrollTrigger, SplitText } = window;

  if (!gsap || !ScrollTrigger) return false;

  // The static hero is already correct under reduced motion: .reveal shows
  // everything and the CSS kill-switch neutralises the masks.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;

  parallax(gsap);
  // The devices themselves get nothing: no bob, no tilt. Only the icon layer
  // moves, and the pointer feed exists purely to drive it.
  const onPointer = icons(gsap, ScrollTrigger);
  pointerFeed(document.querySelector('.hero'), onPointer);
  iconsOnScroll(gsap);
  exit(gsap);

  // Splitting before webfonts land measures the fallback face and lays the
  // characters out wrong, so wait - but never indefinitely.
  const run = () => headline(gsap, SplitText);

  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(run);
  } else {
    run();
  }

  return true;
}
