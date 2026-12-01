/**
 * Features: a deck of cards that stacks as the section is scrolled.
 *
 * The markup is an ordinary <ol> of six cards. This takes that list, lays the
 * cards on top of each other and drives them from scroll progress. Card one is
 * already resting; each later card fades up from just below its resting place
 * and settles on the pile, while the cards underneath step back a notch.
 *
 * Why the collapsing is done here rather than in CSS: a stylesheet cannot know
 * whether this script is going to run. If the stacking lived in sections.css
 * and GSAP failed to load, the six cards would sit in a heap on top of each
 * other with no way to separate them. The `--stacked` class is added here and
 * only once the deck is certain to run, so the fallback is a plain readable
 * list in every other case.
 *
 * Everything that differs between desktop and phone - stack offset, how many
 * card edges stay visible, how much scrolling each card gets - is a value in
 * SETTINGS, chosen by gsap.matchMedia(). matchMedia also owns the teardown:
 * it reverts every tween and ScrollTrigger created inside its callback when
 * the query stops matching, so rotating a phone rebuilds the deck at the
 * right size instead of leaving a desktop-sized one pinned to a narrow
 * screen.
 *
 * Transform ownership: this file owns `transform` on `.feature-card` and
 * nothing else touches it. The cards carry no `.reveal`.
 *
 * Progressive by design: returns false when GSAP, ScrollTrigger or the markup
 * is missing, and does nothing at all under `prefers-reduced-motion` - where
 * six cards in document order is the correct experience, not a degraded one.
 */

const SECTION = '.features';
const DECK = '#featuresDeck';
const CARD = '.feature-card';
const PROGRESS = '#featuresProgress';

const BITS = ['.feature-card__glyph', '.feature-card__title', '.feature-card__text'];
/* Everything that gets hidden once a card is covered. The corner number is
   here but not in BITS: it does not take part in the staggered entrance, it
   just has to go when the card goes under. */
const CONTENT = BITS.concat('.feature-card__num');

/* Scale floor for the deepest visible card - the bottom of the brief's
   0.96-0.98 band. Spread across the cards on show, the step per card is
   barely a nudge, which is why the pile reads as a deck rather than as cards
   falling away. */
const SCALE_FLOOR = 0.96;

/* How far an incoming card travels before settling. Short on purpose: an
   earlier build started each card a full card-height below the deck, which
   needed clipping to hide it, and that boundary is what sliced incoming
   cards across their bottom edge. Nothing is clipped now. */
const RISE = 56;

/* Per-breakpoint settings.
 *
 * `depth` is how many resting card edges stay visible; anything further back
 * fades out. On a phone a pile of five edges above a 280px card eats the top
 * of it, and the brief asked for two or three.
 *
 * `per` is viewport heights of scrolling spent on each card, split between
 * the move and a hold. The hold is what gives someone time to read a card
 * before the next one covers it. */
const SETTINGS = {
  desktop: { offset: 14, depth: 5, per: 0.54, move: 1, hold: 0.55 },
  mobile: { offset: 9, depth: 3, per: 0.5, move: 1, hold: 0.6 },
};

/**
 * The deck needs a fixed height to hold itself open: once the cards overlap,
 * the list is only as tall as one of them. Every card is also given the
 * tallest card's height - without that, a short card landing on a taller one
 * leaves the lower card's text sticking out below it.
 */
function sizeDeck(deck, cards, offset, depth) {
  deck.style.removeProperty('--card-h');
  const tallest = cards.reduce((h, c) => Math.max(h, c.offsetHeight), 0);
  const lift = offset * Math.min(depth, cards.length - 1);

  deck.style.setProperty('--card-h', `${Math.ceil(tallest)}px`);
  deck.style.setProperty('--lift-room', `${lift}px`);
  deck.style.setProperty('--deck-h', `${Math.ceil(tallest + lift)}px`);
}

export function initFeatureDeck() {
  const { gsap, ScrollTrigger } = window;
  const section = document.querySelector(SECTION);
  const deck = document.querySelector(DECK);
  if (!section || !deck) return false;

  const cards = Array.from(deck.querySelectorAll(CARD));
  if (cards.length < 2) return false;

  // A plain list is the right answer here, not a lesser one.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (!gsap || !ScrollTrigger || !gsap.matchMedia) return false;

  const progress = document.querySelector(PROGRESS);
  const now = progress && progress.querySelector('.features__progress-now');
  const rule = progress && progress.querySelector('.features__progress-rule');
  const bits = (card) => BITS.map((sel) => card.querySelector(sel)).filter(Boolean);
  const content = (card) => CONTENT.map((sel) => card.querySelector(sel)).filter(Boolean);

  const mm = gsap.matchMedia();

  mm.add(
    {
      isDesktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
      isMobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
    },
    (ctx) => {
      const cfg = ctx.conditions.isDesktop ? SETTINGS.desktop : SETTINGS.mobile;

      deck.classList.add('features__deck--stacked');
      section.classList.add('features--stacked');
      sizeDeck(deck, cards, cfg.offset, cfg.depth);
      if (progress) progress.hidden = false;

      cards.forEach((card, i) => {
        gsap.set(card, {
          y: i === 0 ? 0 : RISE,
          autoAlpha: i === 0 ? 1 : 0,
          scale: 1,
          zIndex: i + 1,
        });
        if (i !== 0) gsap.set(bits(card), { autoAlpha: 0, y: 12 });
      });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          // window.innerHeight rather than a vh unit: on a phone the toolbar
          // collapses as the page moves and vh does not follow it, so the pin
          // would end at a distance measured against a viewport that is no
          // longer the one on screen.
          end: () => `+=${window.innerHeight * cfg.per * (cards.length - 1)}`,
          pin: true,
          pinSpacing: true,
          anticipatePin: 1,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (!progress) return;
            const n = Math.min(cards.length, 1 + Math.floor(self.progress * cards.length * 0.999));
            if (now) now.textContent = String(n).padStart(2, '0');
            if (rule) rule.style.setProperty('--p', self.progress.toFixed(3));
          },
        },
      });

      const step = (1 - SCALE_FLOOR) / Math.max(1, Math.min(cfg.depth, cards.length - 1));

      cards.slice(1).forEach((card, i) => {
        const at = i * (cfg.move + cfg.hold);

        tl.to(card, { y: 0, duration: cfg.move, ease: 'power2.out' }, at);
        // Opacity resolves in the first fifth of the travel, not across all
        // of it. A card held at part alpha while it rises lets the one
        // beneath read straight through it, and since both carry a large
        // corner number in the same spot, the pair overlap and read as a
        // rendering fault rather than as a card arriving. Measured over 41
        // frames of the scroll: at a third, a translucent card was on screen
        // for 12% of them. The card still fades in - it just stops being
        // see-through while most of the travel is still ahead of it.
        tl.to(card, { autoAlpha: 1, duration: cfg.move * 0.2, ease: 'power1.out' }, at);

        // Icon, then title, then text: a short cascade so the card assembles
        // rather than appearing all at once.
        bits(card).forEach((el, k) => {
          tl.to(
            el,
            { autoAlpha: 1, y: 0, duration: cfg.move * 0.7, ease: 'power2.out' },
            at + 0.18 + k * 0.1
          );
        });

        cards.slice(0, i + 1).forEach((under, j) => {
          const d = i + 1 - j;
          const capped = Math.min(d, cfg.depth);

          // A covered card shows only its top edge, so its contents are dead
          // weight - and worse than that, both cards carry a large number in
          // the same corner, so while the new one is still arriving the two
          // sit on top of each other and read as a rendering fault. Hiding
          // the content of whatever is going under is what actually fixes
          // that; shortening the fade only narrows the window it happens in.
          tl.to(
            content(under),
            { autoAlpha: 0, duration: cfg.move * 0.45, ease: 'power1.out' },
            at
          );
          tl.to(
            under,
            {
              scale: Math.max(SCALE_FLOOR, 1 - step * capped),
              y: -cfg.offset * capped,
              // Past the visible depth a card only adds another edge to an
              // already busy pile, so it leaves rather than stacking forever.
              autoAlpha: d > cfg.depth ? 0 : 1,
              duration: cfg.move,
              ease: 'power2.out',
            },
            at
          );
        });

        // The hold: nothing moves, so the card stays put long enough to read.
        if (cfg.hold) tl.to({}, { duration: cfg.hold }, at + cfg.move);
      });

      const resize = () => sizeDeck(deck, cards, cfg.offset, cfg.depth);
      ScrollTrigger.addEventListener('refreshInit', resize);

      // matchMedia reverts the timeline and its ScrollTrigger itself; this
      // clears what it does not own - the listener above, the classes, and
      // the sizing written onto the deck.
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', resize);
        deck.classList.remove('features__deck--stacked');
        section.classList.remove('features--stacked');
        ['--card-h', '--lift-room', '--deck-h'].forEach((v) => deck.style.removeProperty(v));
        if (progress) progress.hidden = true;
        gsap.set(cards, { clearProps: 'all' });
        cards.forEach((card) => gsap.set(bits(card), { clearProps: 'all' }));
      };
    }
  );

  return true;
}
