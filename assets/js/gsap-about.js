/**
 * About motion: the artwork wipes in, the copy rises in sequence beside it,
 * and the two glass chips drift.
 *
 * The wipe is a clip-path, not a width or a mask on the image. Animating the
 * figure's width would relayout the grid on every frame and drag the copy
 * with it; clip-path is composited and touches nothing else on the page.
 *
 * The drift on the chips is the only thing here that loops. It is 6px and
 * four seconds, which is slow enough to read as the cards hovering rather
 * than as something animating, and it stops when the section leaves the
 * viewport rather than running against the battery behind the footer.
 *
 * Transform ownership: this file owns `transform` on the chips, `clip-path`
 * on the figure, and the entrance on the copy. The image's own hover zoom is
 * CSS on a different element, so the two never meet.
 *
 * Progressive by design: the markup carries no `.reveal` on the media block
 * and nothing is hidden in CSS, so if this never runs the artwork and both
 * chips are simply on the page.
 */

const SECTION = '#about';
const FIGURE = '.about__visual';
const CHIP = '.about__chip';
const COPY = ['.about__eyebrow', '.about__title', '.about__body > *'];

/* Vertical travel of the chips, within the 5-8px asked for. */
const DRIFT = 6;

export function initAboutMotion() {
  const { gsap, ScrollTrigger } = window;
  const section = document.querySelector(SECTION);
  if (!section) return false;

  // The section reads correctly standing still, so reduced motion gets it
  // exactly as it loads rather than a lesser version of the animation.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (!gsap || !ScrollTrigger || !gsap.matchMedia) return false;

  const figure = section.querySelector(FIGURE);
  const chips = Array.from(section.querySelectorAll(CHIP));
  const copy = COPY.flatMap((sel) => Array.from(section.querySelectorAll(sel)));

  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      isMobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
    },
    (ctx) => {
      const { isDesktop } = ctx.conditions;

      /* ------------------------------------------------------- artwork */

      if (figure) {
        if (isDesktop) {
          gsap.fromTo(
            figure,
            { clipPath: 'inset(0 100% 0 0)' },
            {
              clipPath: 'inset(0 0% 0 0)',
              duration: 1.1,
              ease: 'power3.out',
              scrollTrigger: { trigger: figure, start: 'top 85%', once: true },
              // Left behind, a clip-path keeps its own stacking context and
              // the chips that overlap the figure would be clipped by it.
              clearProps: 'clipPath',
            }
          );
        } else {
          // A wipe on a phone reads as the image loading in rather than as a
          // reveal, so narrow screens get the same fade-up as everything else.
          gsap.fromTo(
            figure,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: figure, start: 'top 85%', once: true },
            }
          );
        }
      }

      /* ---------------------------------------------------------- copy */

      if (copy.length) {
        gsap.fromTo(
          copy,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: 'power3.out',
            stagger: 0.1,
            scrollTrigger: { trigger: section, start: 'top 80%', once: true },
          }
        );
      }

      /* --------------------------------------------------------- chips */

      const drifts = chips.map((chip, i) => {
        gsap.fromTo(
          chip,
          { opacity: 0, scale: 0.94 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: 'power3.out',
            delay: 0.45 + i * 0.12,
            scrollTrigger: { trigger: figure || section, start: 'top 85%', once: true },
          }
        );

        // Opposite phase, so the pair never rise and fall together - two
        // cards moving in lockstep read as the whole image breathing.
        return gsap.to(chip, {
          y: i % 2 === 0 ? -DRIFT : DRIFT,
          duration: 3.6 + i * 0.5,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 1 + i * 0.4,
        });
      });

      // Nothing loops while the section is off screen.
      const gate = ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => drifts.forEach((t) => (self.isActive ? t.play() : t.pause())),
      });

      return () => {
        gate.kill();
        drifts.forEach((t) => t.kill());
        gsap.set([...chips, ...copy, figure].filter(Boolean), { clearProps: 'all' });
      };
    }
  );

  return true;
}
