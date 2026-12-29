# Design direction (Phase 1)

## What the reference site does well

`devanshuverma.in` was analysed before any code was written. The structural ideas worth inheriting:

1. **One editorial hero statement**, not a wall of buzzwords — name + role + a single confident claim.
2. **Proof next to the claim.** The reference measures its own Web Vitals in the visitor's browser. It earns trust by
   showing a measurement instead of asserting quality.
3. **A numbered vertical timeline** for experience — reads like a document, not a template.
4. **Honest card taxonomy.** Client work, free tools, open-source and "coming soon" are labelled differently.
5. **Mono-type labels with sans-type content.** Small maroon/monospace tags give an engineering feel cheaply.
6. **Restrained motion.** Content fades up once and stays; nothing bounces.

## What was deliberately changed

The reference is a *frontend developer* brand; this portfolio is an *analytics/BI* brand. Copying the visual language
would have been a costume, not an identity.

| Reference | This site | Why |
| --- | --- | --- |
| "Measured in your browser" Web Vitals panel | Animated **data pipeline** diagram (Extract → Clean → Validate → Model → Report) plus a truthful live page-view counter | Same trust device, but showing *the work you actually do* |
| Dark-only, purple/blue | Dark **and** light, single signal accent (5 options) | Recruiters often read in daylight; two themes double the contexts the site survives |
| Generic "stack" list | Skills grouped by *function* (Analytics, BI, Research, Excel, Power BI, Web, Professional) | Matches how an analytics hire is actually evaluated |
| Blog content | Education + certifications + résumé block | There is no writing backlog yet; empty blog = dead weight |
| Project cards with screenshots | Cards with a deterministic chart-pattern placeholder until a real screenshot is uploaded | Avoids stock imagery that implies work that wasn't done |

## Design system

**Style: modern dark data-console, with editorial typography.** Chosen for analytical credibility — dashboards are
read on dark surfaces, and the site should look like the environment the work lives in. It deliberately avoids the
glassmorphism/neon-gradient cluster that dates quickly.

- **Colour** — near-black ink `#080A0E` / `#0A0C10`, surfaces `#0E1116`–`#12161D`; light mode uses warm paper
  `#FBFBF9` with `#E9E8E2` lines. One signal accent drives buttons, focus rings, chart marks and italic emphasis.
  Accents: Signal Teal (default) `#12D6A3`, Deep Indigo `#8B94FF`, Amber `#F5B23D`, Coral Rose `#FF7498`,
  Chartreuse `#C4E342`. Each has a separate, darker light-mode variant to preserve contrast.
- **Type** — Inter (variable, self-hosted at build time) for everything readable; JetBrains Mono for labels, dates,
  metric values and code — the analyst's native texture. Display sizes use `clamp()` so headlines never need media
  queries.
- **Layout** — one fluid content column (`.container-page`: `max-width: 1680px` with a `clamp(1.25rem, 3.2vw, 3rem)`
  gutter, so it never jumps on a breakpoint), 8px spacing rhythm, section numbers `01…07`, hairline rules instead of heavy
  cards, one idea per row.
- **Motion** — 0.7s cubic-bezier(0.16, 1, 0.3, 1) reveal, 60–70ms stagger, 3px card lift on hover, animated pipeline
  pulses. Everything is disabled under `prefers-reduced-motion: reduce`.
- **Depth** — borders and a single soft shadow, one blurred accent orb per page section at most. No drop-shadow soup.

## Interaction inventory

- Sticky, blur-on-scroll header; full-height mobile sheet menu; skip link as the first tab stop.
- Theme switch (light/dark) and accent picker, both persisted in `localStorage` with a pre-paint inline script so the
  wrong theme never flashes.
- Scroll reveal that can never strand content hidden (geometry fallback + `@media print` + `<noscript>` override).
- Count-up-free, fake-number-free hero; the pipeline animates only where it is decorative.
- Project cards: whole-card link with a real hover affordance, plus separate live/code links that don't fight the
  card link (`z-index` layering).
- Contact form: inline field errors, disabled + spinner submit state, success panel, honeypot and time-trap.
- Back-to-top, loading skeletons, empty states everywhere a list can be empty.

## Accessibility decisions

- Semantic landmarks (`header`/`nav`/`main`/`footer`), one `h1` per page, headings in order.
- Visible focus rings (`:focus-visible`, 2px accent, 3px offset) on every interactive element.
- All form controls have explicit `<label for>`; errors are tied with `aria-describedby` and `aria-invalid`.
- Icon-only buttons carry `aria-label`; decorative SVG is `aria-hidden`.
- Colour pairs target WCAG AA at body sizes; accent colours are darkened in light mode.
- Motion respects reduced-motion; nothing depends on hover to be reachable; `aria-live` on form status.
- Skip link, keyboard-operable everything, and 44px minimum hit targets on primary controls.

## Theme tokens: the background grid

The hero/archive backdrop grid is driven by two tokens in `app/globals.css`:

| Token | Light | Dark | Note |
| --- | --- | --- | --- |
| `--grid` | `216 214 206` | `58 70 88` | Line colour. Dark needs a *lighter* value than the surface, because dark-mode lines read fainter at the same RGB distance. |
| `--grid-alpha` | `0.9` | `0.85` | Per-theme opacity, so the two themes can be tuned independently instead of sharing one hard-coded value. |

`.grid-bg` composes both (`rgb(var(--grid) / var(--grid-alpha))`) and keeps its radial mask, so the grid fades out
towards the middle of the page in either theme. Tune visibility by moving `--grid-alpha` — nothing else needs to change.
