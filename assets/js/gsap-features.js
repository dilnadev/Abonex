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

/* Stack geometry. The offset is what stays visible of each resting card, and
   the scale step is deliberately small - the brief asked for 0.96 to 0.98
   across the whole pile, which is barely a nudge per card and is exactly why
   it reads as a deck rather than as cards falling away. */
const STACK_OFFSET = 14;
const SCALE_FLOOR = 0.96;

/* How far an incoming card travels. Short on purpose: the old build started
   each card a full card-height below the deck, which needed clipping to hide
   it, and clipping is what sliced the incoming card across its bottom edge.
   It now fades up from just below its resting place, so nothing is ever cut. */
const RISE = 64;

/* Scroll spent per card, split between the move and a hold. The hold is what
   gives someone time to actually read a card before the next one covers it. */
const PER_CARD = 0.54;
const PER_CARD_NARROW = 0.46;
const perCard = () => (window.innerWidth < 1024 ? PER_CARD_NARROW : PER_CARD);
const MOVE = 1;
const HOLD = 0.55;

/**
 * The deck needs a fixed height to hold itself open: once the cards overlap,
 * the list is only as tall as one of them. Measured from the tallest card
 * rather than assumed, because the copy is not the same length in each.
 */
function sizeDeck(deck, cards) {
  deck.style.removeProperty('--card-h');
  const tallest = cards.reduce((h, c) => Math.max(h, c.offsetHeight), 0);

  // Every card takes the tallest card's height. Without this a short card
  // landing on a taller one leaves the lower card's text sticking out below
  // it, and the pile reads as a mess rather than as a deck.
  const lift = STACK_OFFSET * (cards.length - 1);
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

  const bits = (card) =>
    ['.feature-card__glyph', '.feature-card__title', '.feature-card__text']
      .map((sel) => card.querySelector(sel))
      .filter(Boolean);

  // Card one rests; the rest wait in place, invisible, a short way below.
  cards.forEach((card, i) => {
    gsap.set(card, { y: i === 0 ? 0 : RISE, autoAlpha: i === 0 ? 1 : 0, scale: 1, zIndex: i + 1 });
    if (i !== 0) gsap.set(bits(card), { autoAlpha: 0, y: 12 });
  });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * perCard() * (cards.length - 1)}`,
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

  // One step per card after the first: the card rises and fades in, the pile
  // underneath settles back a notch, then everything holds while it is read.
  cards.slice(1).forEach((card, i) => {
    const at = i * (MOVE + HOLD);

    // Opacity resolves in the first third of the travel, not across all of
    // it. A card held at half alpha for its whole rise lets the card beneath
    // read straight through it, and two sets of type on top of each other
    // looks like a double exposure rather than a card arriving.
    tl.to(card, { y: 0, duration: MOVE, ease: 'power2.out' }, at);
    tl.to(card, { autoAlpha: 1, duration: MOVE * 0.34, ease: 'power1.out' }, at);

    // Icon, then title, then text - a short cascade inside the card so it
    // assembles rather than appearing all at once.
    bits(card).forEach((el, k) => {
      tl.to(el, { autoAlpha: 1, y: 0, duration: MOVE * 0.7, ease: 'power2.out' }, at + 0.18 + k * 0.1);
    });

    // Everything already resting drops one notch further back. Scale is
    // clamped so the deepest card never goes below the brief's floor,
    // however many cards there are.
    cards.slice(0, i + 1).forEach((under, j) => {
      const depth = i + 1 - j;
      const step = (1 - SCALE_FLOOR) / Math.max(1, cards.length - 1);
      tl.to(
        under,
        {
          scale: Math.max(SCALE_FLOOR, 1 - step * depth),
          y: -STACK_OFFSET * depth,
          duration: MOVE,
          ease: 'power2.out',
        },
        at
      );
    });

    // The hold. Nothing moves; it exists so the card stays put long enough
    // to be read before the next one covers it.
    if (HOLD) tl.to({}, { duration: HOLD }, at + MOVE);
  });

  // A resize changes both the card heights and the scroll distance per card.
  ScrollTrigger.addEventListener('refreshInit', () => sizeDeck(deck, cards));

  return true;
}
