/**
 * Features: six cards that fade up as they reach the fold.
 *
 * The markup is an ordinary <ol>, and it stays one. Nothing here moves a card
 * out of flow, measures a height or pins a section - an earlier build did all
 * three to stack the cards on top of each other, and every spacing problem
 * that followed came from the section having to be a screen tall to hold the
 * pile. The column simply scrolls now; on desktop the heading beside it is
 * sticky, which is CSS, not this file.
 *
 * What this adds is the entrance, and on desktop a counter that follows which
 * card is level with the reader.
 *
 * Desktop and phone differ only in how the cards are grouped. Side by side
 * there is one column and the cards arrive one at a time, so a stagger would
 * just be a delay on a single element; on a narrow screen two or three cross
 * the line together and want staggering as a batch. gsap.matchMedia() picks
 * between them and owns the teardown - it reverts every tween and
 * ScrollTrigger made inside its callback when the query stops matching, so
 * crossing the breakpoint rebuilds rather than leaving the other layout's
 * triggers behind.
 *
 * Progressive by design: the cards carry no hidden state in CSS, so if GSAP
 * never loads or reduced motion is set, six cards are simply on the page.
 */

const SECTION = '.features';
const DECK = '#featuresDeck';
const CARD = '.feature-card';
const PROGRESS = '#featuresProgress';

/* The entrance. `once` rather than a scrub: a card that re-animates every
   time it crosses the fold draws attention to itself on the way back up,
   which is the opposite of what an entrance is for. */
const FROM = { opacity: 0, y: 28, scale: 0.96 };
const TO = { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out' };
const STAGGER = 0.12;
const START = 'top 85%';

export function initFeatureDeck() {
  const { gsap, ScrollTrigger } = window;
  const section = document.querySelector(SECTION);
  const deck = document.querySelector(DECK);
  if (!section || !deck) return false;

  const cards = Array.from(deck.querySelectorAll(CARD));
  if (!cards.length) return false;

  // Six cards in document order is the correct experience here, not a
  // degraded one, so reduced motion leaves the page exactly as it loaded.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (!gsap || !ScrollTrigger || !gsap.matchMedia) return false;

  const progress = document.querySelector(PROGRESS);
  const now = progress && progress.querySelector('.features__progress-now');
  const rule = progress && progress.querySelector('.features__progress-rule');

  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      isMobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
    },
    (ctx) => {
      const { isDesktop } = ctx.conditions;

      /* ------------------------------------------------------- entrance */

      if (isDesktop) {
        // Each card gets its own trigger, so it arrives when it reaches the
        // fold rather than when a neighbour does.
        cards.forEach((card) => {
          gsap.fromTo(card, FROM, {
            ...TO,
            scrollTrigger: { trigger: card, start: START, once: true },
          });
        });
      } else {
        // Whatever crosses the line together is staggered together. batch()
        // collects them; anything already past the fold on load is left
        // alone rather than animating in behind the reader.
        gsap.set(cards, FROM);
        ScrollTrigger.batch(cards, {
          start: START,
          once: true,
          onEnter: (batch) => gsap.to(batch, { ...TO, stagger: STAGGER, overwrite: true }),
        });
      }

      /* -------------------------------------------------------- counter */

      let counter = null;

      if (isDesktop && progress) {
        progress.hidden = false;

        const setTo = (n) => {
          if (now) now.textContent = String(n).padStart(2, '0');
          if (rule) rule.style.setProperty('--p', (n / cards.length).toFixed(3));
        };
        setTo(1);

        // One trigger per card rather than one scrubbed range: the number has
        // to name whichever card the reader is level with, and a range over
        // the whole column would only know how far through it they are.
        counter = cards.map((card, i) =>
          ScrollTrigger.create({
            trigger: card,
            start: 'top 60%',
            end: 'bottom 60%',
            onEnter: () => setTo(i + 1),
            onEnterBack: () => setTo(i + 1),
          })
        );
      }

      // matchMedia reverts the tweens and triggers it created; this clears
      // what it does not own.
      return () => {
        if (counter) counter.forEach((t) => t.kill());
        if (progress) progress.hidden = true;
        gsap.set(cards, { clearProps: 'all' });
      };
    }
  );

  return true;
}
