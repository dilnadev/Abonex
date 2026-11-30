/**
 * Features: a deck of cards that stacks as the section is scrolled.
 *
 * The markup is an ordinary <ol> of six cards. This takes that list, lays the
 * cards on top of each other and drives them from scroll progress. Card one is
 * already resting; each later card slides up from below the fold of the deck
 * and lands on the pile, while the ones underneath scale back and darken
 * slightly so the stack reads as depth rather than as one card changing its
 * text.
 *
 * Why the collapsing is done here rather than in CSS: a stylesheet cannot know
 * whether this script is going to run. If the stacking lived in sections.css
 * and GSAP failed to load, the six cards would sit in a heap on top of each
 * other with no way to separate them. The `--stacked` class is added by this
 * file as its first act and only once it is certain to drive the deck, so the
 * fallback is a plain readable list in every other case.
 *
 * Transform ownership: this file owns `transform` on `.feature-card` and
 * nothing else touches it. The cards carry no `.reveal`.
 *
 * Progressive by design: returns false when GSAP, ScrollTrigger or the markup
 * is missing, and does nothing at all under `prefers-reduced-motion` — where
 * six cards in document order is the correct experience, not a degraded one.
 */

const SECTION = '.features';
const DECK = '#featuresDeck';
const CARD = '.feature-card';
const PROGRESS = '#featuresProgress';

/* How far each card is scaled back per card resting on top of it, and how far
   it lifts. Small on purpose: the brief asked for depth, and a deck that
   shrinks hard looks like it is falling away rather than stacking. */
const SCALE_STEP = 0.04;
const LIFT_STEP = 14;
/* Viewport heights of scrolling spent per card. Shorter on a phone: five
   steps at the desktop rate is nearly three screens of scrolling to get past
   one section, which on a small screen reads as the page having stuck. */
const PER_CARD = 0.55;
const PER_CARD_NARROW = 0.38;
const perCard = () => (window.innerWidth < 1024 ? PER_CARD_NARROW : PER_CARD);

/**
 * The deck needs a fixed height to hold itself open: once the cards overlap,
 * the list is only as tall as one of them. Measured from the tallest card
 * rather than assumed, because the copy is not the same length in each.
 */
function sizeDeck(deck, cards) {
  // Measure with any forced height removed, or every refresh would re-measure
  // its own previous answer and the deck would creep taller.
  deck.style.removeProperty('--card-h');
  const tallest = cards.reduce((h, c) => Math.max(h, c.offsetHeight), 0);

  // Every card is given the tallest card's height. Without this a short card
  // landing on a taller one leaves the lower card's text sticking out below
  // it, and the pile reads as a mess rather than as a deck - cards only look
  // stacked if the one on top actually covers the one underneath.
  // Headroom for the pile to rise into. The deepest card lifts by one step
  // per card above it, and the deck is tall enough to hold that plus one
  // card - so a lifted card stays inside the clip and a waiting one, parked
  // a full card-height below its rest position, falls outside it.
  const lift = LIFT_STEP * (cards.length - 1);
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
  if (!gsap || !ScrollTrigger) return false;

  const progress = document.querySelector(PROGRESS);
  const now = progress && progress.querySelector('.features__progress-now');
  const rule = progress && progress.querySelector('.features__progress-rule');

  deck.classList.add('features__deck--stacked');
  // Centres the pinned viewport around the deck; without it the content
  // sits at the top of a full-height pin with a screen of space beneath.
  section.classList.add('features--stacked');
  sizeDeck(deck, cards);
  if (progress) progress.hidden = false;

  // Card one rests; the rest wait below the deck.
  cards.forEach((card, i) => {
    gsap.set(card, { yPercent: i === 0 ? 0 : 110, scale: 1, zIndex: i + 1, filter: 'brightness(1)' });
  });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * perCard() * (cards.length - 1)}`,
      pin: true,
      // Without this the pinned section jumps a pixel as the spacer is
      // inserted; it also keeps the nav's own sticky behaviour intact.
      pinSpacing: true,
      anticipatePin: 1,
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (!progress) return;
        const n = Math.min(cards.length, 1 + Math.round(self.progress * (cards.length - 1)));
        if (now) now.textContent = String(n).padStart(2, '0');
        if (rule) rule.style.setProperty('--p', self.progress.toFixed(3));
      },
    },
  });

  // One step per card after the first. Each step brings a card up and pushes
  // everything already resting one notch further back.
  cards.slice(1).forEach((card, i) => {
    const step = i;
    tl.to(card, { yPercent: 0, duration: 1 }, step);

    cards.slice(0, i + 1).forEach((under, j) => {
      const depth = i + 1 - j;
      tl.to(
        under,
        {
          scale: 1 - SCALE_STEP * depth,
          y: -LIFT_STEP * depth,
          // Darkened, not faded. These cards are dark on a pale page, so
          // dropping their opacity washes them out toward the paper and the
          // pile gets LIGHTER the further back it goes - the opposite of
          // depth. Brightness takes them down instead, and stops well short
          // of black so the stack stays visible behind the active card.
          filter: `brightness(${Math.max(0.52, 1 - 0.1 * depth).toFixed(3)})`,
          duration: 1,
        },
        step
      );
    });
  });

  // A resize changes both the card heights and the scroll distance per card.
  ScrollTrigger.addEventListener('refreshInit', () => sizeDeck(deck, cards));

  return true;
}
