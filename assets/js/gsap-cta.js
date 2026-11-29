/**
 * CTA wave field.
 *
 * Transforms cannot reshape a path, so one drifting ribbon would read as a
 * sliding picture. The flow comes from interference instead: four layers of
 * phase-stepped curves, each travelling at a different speed in a different
 * direction while slowly skewing. Where they cross, the moire shifts every
 * frame, and the surface appears to morph even though every path is
 * geometrically frozen. Only the four parent groups are animated - never the
 * 76 <use> elements inside them.
 *
 * Each drift covers exactly one wavelength of the curve that layer repeats, so
 * the restart lands pixel-identical and the loop has no visible seam. The
 * durations are deliberately non-harmonic (19/23/31/41s): with round numbers
 * the four layers resynchronise on a short cycle and the eye starts to catch
 * the repeat.
 *
 * Progressive by design: the SVG is inline markup, so it renders with no JS at
 * all. This module only moves it.
 */

const SECTION = '#cta';

/** The wave SVG's own coordinate system, needed to convert below. */
const VB_W = 1600;
const VB_H = 800;

/**
 * shift: one wavelength of that layer's curve, in *viewBox* units
 *        (1600 / frequency). Sign sets the direction. Converted to CSS pixels
 *        at build time - see wavelengthPx().
 */
const LAYERS = [
  // The bloom shares layer a's curve and must share its motion exactly, or the
  // halo slides off the lines it is meant to be lighting.
  { sel: '.cta__wave--glow', shift: 1185.2, drift: 19, skew:  2.4, skewDur: 13 },
  { sel: '.cta__wave--a', shift:  1185.2, drift: 19, skew:  2.4, skewDur: 13 },
  { sel: '.cta__wave--b', shift:  -941.2, drift: 23, skew: -1.8, skewDur: 17 },
  { sel: '.cta__wave--c', shift:  1523.8, drift: 31, skew:  2.0, skewDur: 21 },
  { sel: '.cta__wave--d', shift: -1185.2, drift: 41, skew: -1.4, skewDur: 29 },
];

export function initCtaWaves() {
  const { gsap, ScrollTrigger } = window;
  const section = document.querySelector(SECTION);

  if (!gsap || !ScrollTrigger || !section) return false;

  gsap.registerPlugin(ScrollTrigger);

  // Nothing to settle: the artwork is static markup and already correct.
  // Reduced motion means leaving it exactly as authored.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;

  /**
   * One wavelength in CSS pixels.
   *
   * The layers are now <div>s, so `x` is measured in pixels rather than in the
   * viewBox units the wavelengths are expressed in. preserveAspectRatio
   * "slice" scales by whichever axis needs more coverage, so the conversion
   * has to use that same max() or the drift stops landing on a whole
   * wavelength and the loop gains a visible jump.
   */
  const wavelengthPx = (layer, shiftUnits) => {
    // preserveAspectRatio="none" maps the viewBox to the box on each axis
    // independently, so the horizontal scale is purely width-driven. (Under
    // the old "slice" this had to be a max() of both axes - and that cropping
    // is what was shearing the ribbon edges off on wide screens.)
    const { width } = layer.getBoundingClientRect();
    return shiftUnits * (width / VB_W);
  };

  let tweens = [];

  const build = () => {
    tweens.forEach((t) => t.kill());
    tweens = [];

    LAYERS.forEach(({ sel, shift, drift, skew, skewDur }) => {
      const layer = section.querySelector(sel);
      if (!layer) return;

      gsap.set(layer, { transformOrigin: '50% 50%', x: 0, skewY: 0, scaleY: 1 });

      tweens.push(
        gsap.fromTo(layer, { x: 0 }, {
          x: wavelengthPx(layer, shift),
          duration: drift,
          ease: 'none',
          repeat: -1,
        }),
        gsap.to(layer, {
          skewY: skew,
          scaleY: 1.03,
          duration: skewDur,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
        })
      );
    });
  };

  build();
  if (!tweens.length) return true;

  /**
   * A resize changes the scale, and therefore how many pixels a wavelength is.
   * Left alone the drift would no longer wrap on a whole wave and the loop
   * would start to visibly jump, so the tweens are rebuilt - debounced, since
   * a drag-resize fires this continuously.
   */
  let resizeTimer;
  const rebuild = () => {
    build();
    tweens.forEach((t) => (st && st.isActive ? t.play() : t.pause()));
  };

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 200);
  }, { passive: true });

  // boot() runs before webfonts and the lazy images have settled, so the first
  // measurement is taken against a layout that is still moving - enough to put
  // the drift a couple of pixels off a whole wavelength. Re-measure once the
  // page has finished arriving.
  window.addEventListener('load', rebuild, { once: true });

  // Infinite tweens running while someone reads the footer is wasted battery -
  // the same rule the hero float and the About float follow.
  var st = ScrollTrigger.create({
    trigger: section,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => tweens.forEach((t) => (self.isActive ? t.play() : t.pause())),
  });

  // onToggle only fires on a *change*. The CTA is far below the fold at load,
  // so without this the tweens would spin from creation until the visitor
  // first scrolls to them - which is the whole cost the pause exists to avoid.
  tweens.forEach((t) => (st.isActive ? t.play() : t.pause()));

  return true;
}
