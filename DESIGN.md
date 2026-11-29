# ABONEX Solutions — Design System

The reasoning behind the site, not just its values. This file exists because
the predecessor project's `design-guidelines.md` was lost, which left its
tokens undocumented and unexplainable. Keep this file current.

---

## 1. Concept — "Editorial Precision"

A Swiss/editorial broadsheet system applied to an agency site. The page is
structured by **visible hairline rules and marginal section numerals** rather
than by boxes and cards. Authority comes from typographic scale and restraint,
not from effects.

Three rules govern every decision:

1. **Rules, not boxes.** Content is separated by 1px hairlines and whitespace.
   Boxed cards appear almost nowhere.
2. **One accent, used sparingly.** Cyan covers roughly 2% of the page — rules,
   one filled button per section, hover states, active markers. Never a
   gradient wash.
3. **Dark bookends.** The hero and footer are navy; the body between them is
   light. The CTA is navy too, so the page carries three dark zones rather
   than one.

   That was once resolved by making the CTA a flat cyan `--band`. It has since
   gone back to navy, deliberately: it now carries an animated cyan wave field,
   and light ribbons need a dark ground to read at all. **The waves are what
   carries the peak now, not the ground colour** — which is why they are the
   one place on the page allowed to be bold.

### Tonal arc

| # | Section | Ground | Note |
|---|---|---|---|
| — | Nav | transparent → paper | gains background past 24px scroll |
| 01 | Hero | **`--ink`** | dark; type left, artwork as a framed card right |
| 02 | About | `--paper` | studio intro, then the Why ABONEX reasons and stat row |
| 03 | Services | `--paper` | bento grid; cyan wash follows the cursor |
| 04 | Work | `--paper-tint` | floating laptop cut-outs, staggered columns |
| 05 | **CTA** | **`--ink`** | **the visual peak** — animated cyan wave field |
| 06 | Process | `--paper` | scroll-linked rail |
| 07 | FAQ | `--paper-tint` | accordion |
| 08 | Contact | `--paper` | channels + underline-only form |
| — | Footer | `--ink-deep` | |

Rhythm inside the long light run comes from tint shifts, full-bleed versus
inset layouts, asymmetry and hairline density — **not** from alternating
background colours.

---

## 2. Colour

Brand continuity: navy `#101D2B` and the cyan lineage carry over from the
existing ABONEX identity, including the "A" monogram.

### Grounds

| Token | Value | Role |
|---|---|---|
| `--paper` | `#FAF9F6` | primary ground — warm, never pure white |
| `--paper-tint` | `#F2F0EA` | section shift (Work, FAQ) |
| `--paper-deep` | `#EAE7DE` | insets, image frame backgrounds |
| `--ink` | `#101D2B` | **brand navy** — type and dark slabs |
| `--ink-soft` | `#18293B` | elevated surface on navy |
| `--ink-deep` | `#0A141E` | footer base |

### Contrast — computed, not estimated

Every figure below was calculated from the WCAG 2.x relative-luminance
formula against the actual token values. Re-run the check if you change a
colour; do not eyeball it.

| Foreground | On | Ratio | Verdict |
|---|---|---|---|
| `--type` `#101D2B` | `--paper` | **16.18:1** | AAA |
| `--accent` `#0C6E80` | `--paper` | **5.61:1** | AA |
| `--accent` `#0C6E80` | `--paper-tint` | **5.18:1** | AA |
| `--type-muted` `#5E6B75` | `--paper` | **5.20:1** | AA |
| `--type-muted` `#5E6B75` | `--paper-tint` | **4.80:1** | AA |
| `--type-faint` `#646F78` | `--paper` | **4.88:1** | AA |
| `--type-faint` `#646F78` | `--paper-tint` | **4.51:1** | AA |
| `--danger` `#B3261E` | `--paper` | **6.21:1** | AA |
| `--on-ink` `#F5F3EE` | `--ink` | **15.36:1** | AAA |
| `--accent-on-ink` `#3FC9DF` | `--ink` | **8.62:1** | AA |
| `--on-ink-muted` `#A8B4BE` | `--ink` | **8.06:1** | AA |
| `--ink` `#101D2B` | `--accent-hi` `#1FB4CC` | **6.86:1** | AA — why cyan buttons use navy text |

> ### ⚠ The one rule you must not break
>
> **`--accent-hi` (`#1FB4CC`) measures 2.36:1 on paper and must never be used
> for text.** It is the original brand cyan, and it is reserved for **fills,
> rules, dots and graphics**.
>
> All accent *text* uses **`--accent` (`#0C6E80`)** — a deepened cyan that
> clears AA at 5.61:1 while still reading unmistakably as the brand colour.
>
> `#0F7F93` was the first candidate and measures **4.45:1** — just under the
> 4.5:1 threshold. It was rejected for exactly that reason. Do not
> reintroduce it.

> ### A note on `--type-faint`
>
> This tier started at `#8A949C` and measured **2.93:1**, failing even the
> 3:1 non-text bar — while carrying real small text (input placeholders, the
> form note, the service-row numerals). It was darkened to `#646F78`.
>
> The consequence is that the grey ramp is compressed: muted (5.20:1) and
> faint (4.88:1) now sit close together. That is unavoidable. A genuinely
> faint third tier on warm paper cannot also pass AA for small text, and
> accessibility wins. Do not lighten it back to open up the ramp.
>
> Beware stacking `opacity` on these tokens — it blends toward the ground and
> silently undoes the contrast. The service arrow lost 2 full points of ratio
> to an `opacity: .7` before it was removed.

Navy text on a cyan fill is fine (6.86:1), which is why `.btn--accent` pairs
`#1FB4CC` background with `#101D2B` text rather than white.

---

## 3. Typography

| Role | Family | Use |
|---|---|---|
| Display + UI | **Instrument Sans** (variable 400–700) | headlines, body, buttons |
| Accent voice | **Instrument Serif** + *Italic* | one word per headline, pull-quotes, numerals |
| Meta | **JetBrains Mono** (400/500) | section numbers, eyebrows, field labels, tags |

This replaces the predecessor's Inter + Manrope pairing. Instrument Sans and
Instrument Serif are designed as a family, so the serif italic reads as a
genuine counter-voice inside an otherwise Swiss headline rather than a clash.
That contrast is the page's typographic signature.

All three load from Google Fonts with `preconnect` and `display=swap`, limited
to the weights actually used.

### Scale — fluid, nothing snaps at a breakpoint

| Token | Size | Line height | Tracking |
|---|---|---|---|
| `--fs-display-xl` | `clamp(3rem, 7.2vw, 6.75rem)` | `.92` | `-.04em` |
| `--fs-display-l` | `clamp(2.5rem, 5.5vw, 5rem)` | `.98` | `-.03em` |
| `--fs-display-m` | `clamp(1.75rem, 3vw, 2.75rem)` | `1.08` | `-.02em` |
| `--fs-display-s` | `clamp(1.375rem, 2vw, 1.75rem)` | `1.2` | `-.02em` |
| `--fs-lead` | `clamp(1.0625rem, 1.4vw, 1.3125rem)` | `1.5` | — |
| `--fs-body` | `1rem` | `1.65` | — |
| `--fs-meta` | `.6875rem` | `1` | `.14em`, uppercase |

> **Why the hero clamp is not larger.** It was first set to
> `clamp(3.25rem, 9vw, 8.5rem)`, which rendered the h1 at 130px on a 1440px
> screen and pushed both hero CTAs *below the fold* at 1440x900. At the
> current bounds the headline is 104px and the buttons sit at 786px, clear of
> a 900px viewport. If you raise this, re-check the fold.

### The serif rule

`<em class="serif">` carries **one or two words per headline — never a whole
line.** Applied broadly it stops being a signature and becomes a theme.

---

## 4. Space, radii, shadow, motion

```
--space-1 … --space-48    4px → 192px, 8px base
--section-y               clamp(6rem, 12vh, 11rem)
--container               1320px
--gutter                  clamp(1.25rem, 5vw, 5rem)
--nav-h                   4.5rem

--r-sm 6px   --r-md 10px   --r-lg 16px   --r-xl 24px   --r-pill 999px

--shadow-1   0 1px 2px rgba(16,29,43,.04), 0 2px 8px rgba(16,29,43,.04)
--shadow-2   0 2px 4px rgba(16,29,43,.04), 0 12px 32px -8px rgba(16,29,43,.10)
--shadow-3   0 24px 64px -16px rgba(16,29,43,.18)

--ease-out-expo    cubic-bezier(.16, 1, .3, 1)
--ease-out-quart   cubic-bezier(.25, 1, .5, 1)
--dur-micro 200ms   --dur-reveal 450ms   --dur-hero 700ms
```

`--ease-out-expo` is carried over from the predecessor project's `EASE`
constant — motion continuity across the brand.

Shadows are two-layer and tinted with the navy rather than pure black, so they
sit on warm paper without going grey.

### Motion principles

- Only `transform` and `opacity` are animated. No layout-triggering properties.
- One `IntersectionObserver` for all reveals; elements are unobserved on
  reveal, so the observer empties itself as the user scrolls.
- One rAF-throttled scroll listener in `main.js` drives the nav state,
  scroll-spy, progress bar, hero parallax and process rail. Separate scroll
  handlers per module is how pages like this end up janky.
- `prefers-reduced-motion: reduce` is a full kill-switch: everything stops,
  and nothing is left invisible.
- **One animator per element per transform.** The rule that keeps the GSAP
  layer working. Where CSS `:hover` owns a transform the scripts stay off it —
  the services cards keep their 4px CSS lift, so their cursor-reactive wash is
  driven through `--mx`/`--my` instead, and the feature tile's photo was moved
  onto its own `.bento__media` layer so the entrance could scale it without
  touching the card.
- **Entrance motion is slower than interface motion.** `--dur-reveal` (450ms)
  is right for a hover or a state change; a section arriving wants a longer
  decay, so the services entrance runs at 0.85s on `expo.out` — the string
  form of `--ease-out-expo`, so the curve is still the brand's.
- **Beats, not blocks.** A section that animates as one unit reads as a
  template. Services arrives as a sequence: the title masks up a word at a
  time, the cards wave in diagonally, each glyph pops 0.12s after its own
  card, and the feature tile's photo settles before the copy on the glass
  above it.

---

## 5. Hairlines

Structure comes from 1px rules used **inline, between content** — section
tops, service rows, the stat row's vertical dividers, list separators, form
field underlines. They separate things that sit next to each other.

> An earlier version also carried a fixed 12-column rule overlay behind the
> whole page (a `.rules` element at `z-index: 0`). It was removed: on a wide
> viewport the columns spread far enough apart that the lines read as visible
> stripes competing with the content rather than as underlying structure.
>
> Two z-index declarations survive from it — `main` and `.footer` both sit at
> `--z-body`. They are harmless, and worth leaving in place as an explicit
> stacking order.

## 6. Signature elements

**Services as a bento grid.** The single most distinctive element. Eight
numbered tiles on deliberately uneven spans — a 2×2 feature tile carrying a
photograph under a frosted plate, one wide tile with artwork, six compact —
specifically *instead of* a repeating 3×3 icon-card rack, where every tile the
same size is what makes a services section look bought. Tiles are `<a>`
elements, so every hover state applies on `:focus-visible` too and the whole
grid is keyboard-navigable.

Its motion carries as much of the character as its layout. The grid holds no
`.reveal` of its own: `gsap-services.js` waves the cards in diagonally using
`gsap.utils.distribute` by hand, which is what keeps each glyph pinned to the
card it belongs to rather than staggered against six others. On fine pointers
the cyan wash unpins from the card's corner and follows the cursor, and a
single "Enquire" label tracks the grid — one answer to what a click does,
given where the person is already looking, instead of eight guesses.

> An earlier version of this section was an editorial row index: eight
> numbered rows on hairlines, the row background sweeping navy from the left
> behind a leading cyan rule. `_source/services.js` is the last trace of it —
> its cursor label was good enough to carry forward, and now lives in
> `assets/js/services-cursor.js`.

**Staggered work grid.** `nth-child(even)` carries a large `margin-top`, so the
two columns never align into an even grid. Cyan corner rules draw in on hover.

**The CTA wave field.** Layered cyan line-ribbons drifting across the navy
CTA. Only the five parent groups are transformed — never the 96 `<use>`
elements inside them — so the whole effect stays inside the transform-and-
opacity rule with no paint loop. Transforms cannot reshape a path, so the
*flow* is an interference effect: each layer drifts at its own speed on a
non-harmonic period (19/23/31/41s), and the moiré where they cross shifts
continuously. Each drift covers exactly one wavelength of its own curve, so
the loop restarts pixel-identical.

A radial mask holds the centre clear. That is not decoration: unmasked, the
lead measured **1.70:1** against a 4.5 floor. The current values measure
**4.86:1** at worst. Re-measure from rendered pixels if you touch the mask,
the opacities or the copy width — never eyeball it.

**Stat row without boxes.** Four figures separated by *vertical* hairlines,
closing the About section.
The values are commitments (48h, 95+, 100%, 0) rather than invented metrics —
see the honesty note below.

**Process rail.** One scroll value (`--p`, 0→1) drives everything; CSS maps it
to `scaleY` on mobile and `scaleX` on desktop, so a single number serves both
orientations. Step numerals are stroke-only serif that fill solid as they
activate.

**Underline-only form fields.** No boxed inputs — the hairline system extends
into the form, with a cyan rule that draws in on focus. Mono labels sit above
the field (static, not floating: always readable, and no accessibility
caveats).

---

## 7. Honesty constraints

These are design constraints, not just copy notes. They affect what the layout
is allowed to contain.

- **No invented metrics.** The stat row uses verifiable commitments. If client
  counts or satisfaction scores are wanted, they must be real numbers — they
  become public claims the moment the site ships.
- **No fabricated client work.** The four Selected Work items are labelled
  `Concept project`. The label comes off only when real projects replace them.
- **No fake urgency or social proof.** No countdowns, no "X people viewing",
  no invented testimonials.

The page is designed to convert through clarity and proof, not pressure.

---

## 8. Changing things safely

- **Colour:** edit `tokens.css` only. Re-check contrast against §2 if you touch
  a text colour, and respect the `--accent-hi` text rule.
- **Type:** the scale is fluid; change the `clamp()` bounds rather than adding
  breakpoint overrides.
- **Spacing:** use the scale. A one-off `margin: 37px` is how a system like
  this starts to drift.
- **New section:** copy the `.section` + `.section__head` frame, continue the
  numbering, and decide its ground deliberately against the tonal arc in §1 —
  adding a third dark section would weaken the CTA.
- **Stylesheet order** in `index.html` is load-order dependent: `tokens` first,
  `sections` last.
