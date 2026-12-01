/**
 * Services section motion.
 *
 * The section used to arrive as a single block: one `.reveal` on the grid, so
 * all eight cards faded up together in 450ms. That is replaced here by a
 * sequence of beats — the cards wave in diagonally across the bento, the
 * feature tile's photo settles before the copy sitting on the glass above it,
 * and each glyph pops a fraction after the card holding it. The premium read
 * comes from the hierarchy of those beats, not from more movement.
 *
 * Transform ownership is the same rule as everywhere else here. The CSS
 * `:hover` lift keeps the card's own transform, so the entrance clears itself
 * off on completion and nothing below ever touches a card transform again.
 * The cursor-tracked wash is driven through `--mx`/`--my`, which the
 * stylesheet owns, precisely so the two never meet.
 *
 * Progressive by design: returns false when GSAP is unavailable. The grid
 * carries no `.reveal`, so nothing has hidden the cards in the first place —
 * a blocked CDN leaves a plain, complete section rather than eight invisible
 * tiles.
 */

import { createCursorLabel } from './services-cursor.js?v=200';
import { EASE, hiddenState, restState, inView, failsafe } from './gsap-entrance.js?v=200';

const GRID = '#servicesGrid';
const CARD = '.bento__card';

/* -------------------------------------------------------- card entrance */

/**
 * Inner pieces in reading order. Each one cascades after its own card has
 * landed, so a tile fills itself in rather than arriving pre-assembled.
 */
const CONTENT = ['.bento__index', '.bento__glyph', '.bento__title', '.bento__desc',
                 '.bento__tags', '.bento__arrow'];

/** Artwork that settles out of a slight over-scale behind the copy. */
const MEDIA = '.bento__media, .bento__art';

/**
 * Cards rise into view as they reach the fold, each filling in its own
 * content behind it.
 *
 * ScrollTrigger.batch, not one trigger on the grid. A single trigger fires on
 * the grid's own top edge, and this grid is ~3000px tall once the bento
 * collapses to one column on a phone - so the whole stagger would run and
 * finish while cards 2-8 were still a screen or more below the fold, and
 * every one of them was already sitting at opacity 1 by the time you scrolled
 * to it. Only the first card ever appeared to animate. Batching gives each
 * card its own trigger and groups whatever reaches the fold together, which
 * is the same thing the work grid does two modules over.
 *
 * Transform ownership is unchanged: everything clears itself on completion so
 * the CSS `:hover` lift, the image zoom and the arrow nudge own the resting
 * state afterwards.
 */
function enterCards(gsap, ScrollTrigger, grid) {
  const cards = gsap.utils.toArray(CARD, grid);
  if (!cards.length) return;

  const bitsOf = (card) => CONTENT.map((sel) => card.querySelector(sel)).filter(Boolean);

  cards.forEach((card) => {
    gsap.set(card, hiddenState({ y: 48 }));
    gsap.set(bitsOf(card), { autoAlpha: 0, y: 16 });

    const glyph = card.querySelector('.bento__glyph');
    if (glyph) gsap.set(glyph, { scale: 0.72, rotation: -8 });

    const media = card.querySelector(MEDIA);
    if (media) gsap.set(media, { scale: 1.08 });
  });

  // Tracks what is still hidden, so the failsafe can tell a card that never
  // ran from one already on its way in.
  const pending = new Set(cards);

  const settle = (batch) => {
    batch.forEach((el) => pending.delete(el));

    batch.forEach((card, i) => {
      // Cards reaching the fold together arrive one after another rather than
      // as a block. On a phone a batch is usually a single card, so this is
      // nearly always zero and the pacing comes from scrolling itself.
      const tl = gsap.timeline({ delay: i * 0.12 });

      tl.to(card, restState({ duration: 0.8 }), 0);

      bitsOf(card).forEach((el, k) => {
        const isGlyph = el.classList.contains('bento__glyph');

        tl.to(el, {
          autoAlpha: 1,
          y: 0,
          ...(isGlyph ? { scale: 1, rotation: 0 } : null),
          duration: 0.55,
          // The icon gets the one bit of overshoot on the card; the text does
          // not, because settling type past its resting position reads as a
          // wobble at this size.
          ease: isGlyph ? 'back.out(1.7)' : 'power3.out',
          clearProps: 'transform,opacity,visibility',
        }, 0.2 + k * 0.08);
      });

      const media = card.querySelector(MEDIA);
      if (media) {
        tl.to(media, {
          scale: 1,
          duration: 1.1,
          ease: 'power3.out',
          clearProps: 'transform',
        }, 0);
      }
    });
  };

  ScrollTrigger.batch(cards, {
    start: 'top 88%',
    once: true,
    onEnter: settle,
  });

  failsafe(ScrollTrigger, () => pending.size === 0, () => {
    // Only the ones actually on screen: the rest are below the fold and are
    // simply waiting their turn, which is the normal state of this section.
    const visible = [...pending].filter(inView);
    if (visible.length) settle(visible);
  });
}

/* ------------------------------------------------------- title by word */

/**
 * The section title masks up a word at a time.
 *
 * Per word rather than per character: the hero already owns the letter-by-
 * letter treatment, and repeating it on every section heading would spend the
 * same trick twice. Words read as editorial, which is what this page is.
 */
function splitTitle(gsap, ScrollTrigger, SplitText, section) {
  const title = section.querySelector('.section__title');
  if (!title || !SplitText) return;

  const run = () => {
    // Headings carry `text-wrap: balance`, which fights SplitText over where
    // the line breaks fall. The class turns it off for as long as the split
    // exists, and is removed with the split itself.
    title.classList.add('section__title--split');

    const split = SplitText.create(title, { type: 'words', mask: 'words', aria: 'auto' });

    gsap.from(split.words, {
      yPercent: 110,
      duration: 0.7,
      ease: EASE,
      stagger: 0.07,
      onComplete: () => {
        split.revert();
        title.classList.remove('section__title--split');
      },
    });
  };

  ScrollTrigger.create({
    trigger: title,
    start: 'top 88%',
    once: true,
    onEnter: () => {
      // Splitting before the webfont lands measures the fallback face and lays
      // the words out wrong. Deep-linking to #services arrives with the title
      // already in view, so this can genuinely be mid-load — but never wait on
      // fonts indefinitely.
      if (document.fonts && document.fonts.ready) {
        Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(run);
      } else {
        run();
      }
    },
  });
}

/* -------------------------------------------------- cursor-reactive grid */

/**
 * The cyan wash follows the pointer across a card, and an "Enquire" label
 * tracks alongside it.
 *
 * One pointermove listener feeds both effects. matchMedia owns the teardown:
 * when the query stops matching — a resize onto a touch screen, devtools
 * device emulation — GSAP reverts its tweens and the returned cleanup takes
 * the listeners, the label and the half-written custom properties with it.
 */
function trackPointer(gsap, grid) {
  const mm = gsap.matchMedia();

  mm.add('(hover: hover) and (pointer: fine)', () => {
    const label = createCursorLabel();
    const washes = new WeakMap();

    /**
     * The wash origin is a custom property, so a proxy object carries the
     * numbers and `paint` writes them out. Unregistered custom properties are
     * strings to the browser; keeping the interpolation in JS is the same
     * reasoning as the process rail in gsap-motion.js.
     *
     * quickTo reuses one tween per axis rather than spawning a new one on
     * every pointer event, and the pair is built on a card's first contact
     * rather than for all eight up front.
     */
    const washOf = (card) => {
      let wash = washes.get(card);
      if (wash) return wash;

      const pos = { mx: 100, my: 0 };
      const paint = () => {
        card.style.setProperty('--mx', `${pos.mx.toFixed(1)}%`);
        card.style.setProperty('--my', `${pos.my.toFixed(1)}%`);
      };

      wash = {
        toX: gsap.quickTo(pos, 'mx', { duration: 0.5, ease: 'power3', onUpdate: paint }),
        toY: gsap.quickTo(pos, 'my', { duration: 0.5, ease: 'power3', onUpdate: paint }),
      };

      washes.set(card, wash);
      return wash;
    };

    const onMove = (event) => {
      label.move(event.clientX, event.clientY);

      const card = event.target.closest(CARD);
      if (!card) return;

      // Measured per move rather than cached: the bento reflows at three
      // breakpoints, and the cards shift as the page scrolls past.
      const box = card.getBoundingClientRect();
      const wash = washOf(card);

      wash.toX(((event.clientX - box.left) / box.width) * 100);
      wash.toY(((event.clientY - box.top) / box.height) * 100);
    };

    const onEnter = (event) => {
      onMove(event);
      label.enter();
    };

    const onLeave = () => label.leave();

    grid.addEventListener('pointerenter', onEnter);
    grid.addEventListener('pointermove', onMove, { passive: true });
    grid.addEventListener('pointerleave', onLeave);

    return () => {
      grid.removeEventListener('pointerenter', onEnter);
      grid.removeEventListener('pointermove', onMove);
      grid.removeEventListener('pointerleave', onLeave);
      label.destroy();

      // Leave no half-lit card behind: without this the wash stays frozen
      // wherever the pointer last was.
      gsap.utils.toArray(CARD, grid).forEach((card) => {
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
      });
    };
  });

  return mm;
}

/* ----------------------------------------------- scroll-reactive grid */

/**
 * The touch counterpart to trackPointer.
 *
 * A finger is not a cursor: there is nothing hovering between taps, so the
 * cyan wash and the lift would simply never appear on a phone. Scroll
 * position is the only continuous pointer a touch device has, so the card
 * closest to the middle of the screen takes the state the hovered card takes
 * on desktop — same class, same CSS, no second set of rules.
 *
 * The wash origin rides up the active card as it crosses the viewport, which
 * is as close as this gets to a pointer sweeping over it. `--mx`/`--my` are
 * the same custom properties trackPointer writes, so the stylesheet still
 * owns the gradient and the two paths can never both be live: the media
 * queries are exact complements.
 */
function trackScroll(gsap, ScrollTrigger, grid) {
  const mm = gsap.matchMedia();

  mm.add('(hover: none)', () => {
    const cards = gsap.utils.toArray(CARD, grid);
    if (!cards.length) return;

    let active = null;

    const release = () => {
      if (!active) return;
      active.classList.remove('is-active');
      active.style.removeProperty('--mx');
      active.style.removeProperty('--my');
      active = null;
    };

    const sync = () => {
      const mid = window.innerHeight / 2;
      let best = null;
      let bestDist = Infinity;

      // Measured per update rather than cached: the bento reflows at three
      // breakpoints and every card moves as the page scrolls.
      cards.forEach((card) => {
        const box = card.getBoundingClientRect();
        const dist = Math.abs(box.top + box.height / 2 - mid);
        if (dist < bestDist) {
          bestDist = dist;
          best = card;
        }
      });

      if (best !== active) {
        release();
        active = best;
        if (active) active.classList.add('is-active');
      }

      if (!active) return;

      const box = active.getBoundingClientRect();
      const p = gsap.utils.clamp(0, 1, (mid - box.top) / (box.height || 1));
      active.style.setProperty('--mx', '50%');
      active.style.setProperty('--my', `${(p * 100).toFixed(1)}%`);
    };

    const st = ScrollTrigger.create({
      trigger: grid,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: sync,
      // Past either edge nothing should stay lit.
      onLeave: release,
      onLeaveBack: release,
    });

    sync();

    return () => {
      st.kill();
      release();
    };
  });

  return mm;
}

/* ------------------------------------------------------------------ boot */

export function initServicesMotion() {
  const { gsap, ScrollTrigger, SplitText } = window;
  const grid = document.querySelector(GRID);
  const section = document.getElementById('services');

  if (!gsap || !ScrollTrigger || !grid || !section) return false;

  gsap.registerPlugin(ScrollTrigger);

  // Nothing to settle. The grid carries no `.reveal`, so the cards are already
  // sitting in their resting state — reduced motion means leaving them there.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;

  enterCards(gsap, ScrollTrigger, grid);
  splitTitle(gsap, ScrollTrigger, SplitText, section);
  trackPointer(gsap, grid);
  trackScroll(gsap, ScrollTrigger, grid);

  return true;
}
