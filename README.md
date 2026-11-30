# ABONEX Solutions — Website

Single-page agency website. Static HTML, CSS and vanilla JavaScript — **no build step, no dependencies, no `npm install`**.

Open `index.html` in a browser and it works.

---

## Run it locally

Double-clicking `index.html` works for everything except the contact form's
`fetch` call, which browsers block on `file://`. To test the form, serve the
folder:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open <http://localhost:8000>.

---

## ✅ Go-live checklist

Every item below is a placeholder. Search the codebase for `TODO` to find each one.

### 1. Contact details

Appear in `index.html` in several places (nav menu, CTA, Contact, footer, JSON-LD):

| What | Placeholder | Where |
|---|---|---|
| ~~Email~~ | ~~`hello@abonexsolutions.com`~~ — **set to `info@abonex.in`** | done |
| ~~Phone~~ | ~~`+91 00000 00000`~~ — **set to `+91 99721 10042`** | done |
| ~~WhatsApp~~ | ~~`https://wa.me/910000000000`~~ — **set to `919972110042`** | done |
| Location | `Bangalore, Karnataka, India` | `index.html`, JSON-LD |
| Instagram | `https://instagram.com/abonexsolutions` | **JSON-LD `sameAs` only** — icon removed from the footer |
| LinkedIn | `https://linkedin.com/company/abonexsolutions` | **JSON-LD `sameAs` only** — icon removed from the footer |

Fastest way to catch all of them:

```bash
grep -rn "abonexsolutions\|00000 00000" index.html assets/js/
```

> WhatsApp numbers are **digits only, including country code, no `+` or spaces** —
> `wa.me/919876543210`, not `wa.me/+91 98765 43210`.

### 2. ~~Domain~~ — done

Set to `https://abonex.in` across `index.html` (canonical, all `og:`/`twitter:`
tags, JSON-LD `url`/`image`/`logo`), `robots.txt` and `sitemap.xml`.

### 3. Make the contact form actually deliver  ← **the last blocker**

Right now the form **validates and then opens the visitor's email app** with
the message pre-filled. That works, but it is a fallback — nothing reaches you
unless the visitor also presses send.

1. Go to <https://web3forms.com>, enter the inbox you want enquiries in
   (e.g. `abonexsolutions@gmail.com`) and copy the access key they email you.
   Free, no account needed. **The delivery address lives in your Web3Forms
   account, never in this code** — so visitors keep seeing `info@abonex.in`
   while enquiries arrive wherever you chose.
2. Open `assets/js/form.js` and set it on line 19:
   ```js
   const WEB3FORMS_KEY = 'your-key-here';
   ```
3. Submit the form once and confirm the email arrives (check spam the first
   time).

Everything else is already wired and tested against a mocked endpoint:

| | |
|---|---|
| `replyto` | set to the enquirer, so **Reply** in your inbox goes to them |
| `subject` | `Website enquiry — <business name>` |
| honeypot | hidden `botcheck` field; Web3Forms discards anything that ticks it |
| failures | a bad key or a dead network both show the visitor `info@abonex.in` rather than failing silently |

No server or backend is needed — Web3Forms handles delivery. Any similar
service (Formspree, Basin, Getform) works the same way; only the endpoint URL
and payload field names change.

### 4. Replace the Selected Work items

The four projects are **concepts, not client work**, and are labelled
`Concept project` on the page for exactly that reason. When you have real
projects:

1. Export screenshots and drop them in `assets/img/` (replacing
   `work-01.svg` … `work-04.svg`, or add `.webp`/`.png` files and update the
   `src`).
2. Update each `<img alt="">` to describe the real project.
3. Update the name, category and description.
4. **Remove the `<span class="tag">Concept project</span>` line** — and only
   then. Leaving concepts unlabelled presents them as client work, which is a
   false claim.
5. Update the section intro, which currently says every item is a concept.

### 5. Social preview image

`assets/img/og-preview.svg` is the card people see when the link is shared.
Most platforms **do not render SVG**, so export it as a **1200×630 PNG** and
point the `og:image` / `twitter:image` tags at the PNG.

### 6. Check the stat row

The four figures in section 05 are deliberately **commitments you can keep**
(48-hour reply, Lighthouse 95+ target, 100% ownership, 0 templates) rather
than invented history. Confirm you are happy to stand behind each one. If you
want client counts or satisfaction scores instead, use real numbers — these
become public claims the moment the site ships.

## Structure

```
ABONEX/
├── index.html                  the whole page
├── favicon.svg                 navy + cyan "A" monogram
├── robots.txt
├── sitemap.xml
├── README.md                   this file
├── DESIGN.md                   the design system and its reasoning
└── assets/
    ├── css/
    │   ├── tokens.css          colour · type · space · radii · shadow · motion
    │   ├── base.css            reset, type primitives, grain, focus, reveals
    │   ├── layout.css          container, grid, hairline overlay, section frame
    │   ├── components.css      nav, buttons, tags, accordion, form
    │   └── sections.css        the nine sections and the footer
    ├── js/
    │   ├── main.js             entry point; one shared scroll loop
    │   ├── nav.js              sticky state, mobile menu, scroll-spy
    │   ├── reveal.js           IntersectionObserver reveals
    │   ├── process.js          scroll-linked progress rail (fallback)
    │   ├── form.js             validation + submission
    │   ├── gsap-hero.js        hero parallax, float, tilt, headline split
    │   ├── gsap-nav.js         nav intro
    │   ├── gsap-motion.js      stat count-up, process rail, about float
    │   ├── gsap-services.js    services entrance + cursor-reactive grid
    │   └── services-cursor.js  the "Enquire" label the grid tracks
    └── img/
        ├── hero-composition.svg
        ├── work-01.svg … work-04.svg
        └── og-preview.svg

_source/                         NOT deployed - unused assets kept for reference
├── Hero Background.webp         your original artwork (1,038 KB)
└── hero-background.webp         the 11 KB optimised version, if you want it back
```

**Load order of the stylesheets matters** — `tokens` must come first, and
`sections` last. If you add a sixth file, add it at the end.

---

## Editing content

All copy lives directly in `index.html`, in document order, with each section
marked by a banner comment (`01 · HERO`, `02 · ABOUT`, …). There is no CMS and
no templating.

Two conventions worth keeping:

- **Section numbers** appear in the eyebrow (`03 — Services`), the mobile menu
  and the markup comments. If you reorder sections, update all three.
- **The serif italic** (`<em class="serif">`) carries **one word per headline**.
  It is the page's typographic signature, and it stops working the moment it is
  applied to a whole line.

---

## Deploying

The folder is already a finished static site. Upload it as-is.

- **Netlify / Vercel / Cloudflare Pages** — drag the folder onto the dashboard,
  or connect a repo. No build command; publish directory is the project root.
- **Hostinger / cPanel / any shared host** — upload the contents of this folder
  into `public_html` via FTP or File Manager.
- **GitHub Pages** — push to a repo and enable Pages on the root of the branch.

Serve over HTTPS so the fonts and form endpoint are not blocked.

---

## Browser support

Chrome, Edge, Firefox and Safari — current and previous major versions.

Uses `clamp()`, CSS custom properties, CSS Grid, `:focus-visible`,
`IntersectionObserver`, ES modules and `<details>`. All are broadly supported.
The page degrades sensibly rather than breaking:

- **JavaScript off** — all content, navigation and the FAQ accordion still work.
  Reveal animations are skipped and everything renders visible.
- **`prefers-reduced-motion: reduce`** — every animation and transition is
  disabled, the process rail renders complete, and nothing stays hidden.
- **`backdrop-filter` unsupported** — the sticky nav falls back to a solid
  background via `@supports`.

---

## Accessibility

Built to WCAG 2.1 AA:

- Skip link; semantic landmarks; one `<h1>` with logical heading order
- `aria-expanded` on the menu toggle, native `<details>` for the FAQ
- Form labels, `aria-describedby` errors, `role="alert"`, `aria-live` status
- Visible `:focus-visible` rings everywhere, 44px minimum touch targets
- All colour pairs verified for contrast — see the table in `DESIGN.md`

If you change a colour, re-check it. `--accent-hi` (`#1FB4CC`) is only 2.2:1 on
paper and **must never be used for text** — that is what `--accent` is for.
