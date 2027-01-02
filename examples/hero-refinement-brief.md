# Worked example — a section-scoped hero refinement

Real run on a Next.js App Router site (TopDev, December 2026). Mode:
**section edit**. Target: homepage hero at `/`. The same structure applies to
any section.

## Request

"Refine the homepage hero so it feels designed, not default — without changing
anything outside the hero."

## 1. Baseline audit

Captured before any edit: 9 widths (320–1440 px) × light/dark with
`scripts/capture.mjs`, selector `section:has(h1)`. The manifest reported 18
entries with 0 structural issues: no horizontal overflow, one `h1`, no skipped
headings, no missing alt text, no unnamed controls, no console errors. The
findings were visual and UX, read from the saved screenshots:

| Severity | Finding | Evidence |
|---|---|---|
| High | Flat hierarchy — one sans weight, no emphasis; the promise reads like a default template. | before-1280 |
| High | Detached search — input and button are two bordered controls; at 360 px the button drops full width. | before-360 |
| Medium | Late two-column — stacks until 1024 px; artwork sits below the chips and the hero is 1006 px tall at 768. | before-768 |
| Medium | Grid inset — hero used `max-w-6xl` while the page grid is 7xl; content started 60 px further in at 1280. | 1280 pair |
| Low | Chip wrap — `gap-2` + `px-4` pushed one chip alone onto a second row at 360. | before-360 |
| Low | Unframed poster — artwork floated with no grounding frame; 96 px section padding left the row top-heavy. | before-1280 |

## 2. Direction brief (written before code)

- **Concept:** the front page of a well-kept workshop ledger — warm paper,
  ink, one vermilion mark.
- **Scope:** homepage hero only (`src/components/home/Hero.tsx`); everything
  else frozen.
- **Focal point:** headline first, then the unified search control, then the
  type chips.
- **Signature detail:** hand-drawn accent underline under serif-italic "ready"
  plus an offset-border artwork frame.
- **Done when:** 7xl aligned at 1280 · hero ≤ 600 px at 768 · four chips on
  one row at 360 · all gates green.

## 3. Protected contract

- Search form: `action="/search"`, `method="get"`, `role="search"`, `name="q"`,
  `for/id="home-search-query"`, `required`, `maxLength=100`.
- One `h1`; type navigation label and all four routes; skip link and heading
  order unchanged.
- Poster `data-hero-poster`, both poster images, `aria-hidden` artwork, no
  server-rendered `<canvas>`; lazy scene mount keeps its desktop-only,
  reduced-motion behaviour.
- Design tokens, copy, other sections, shared components, routes, services and
  data flow untouched. No new dependencies.

## 4. What changed (one file)

Only `src/components/home/Hero.tsx` changed.

- **Heading:** serif italic "ready" with an inline SVG accent underline
  (`aria-hidden`); `text-balance`, 1.06 leading, three-step display scale.
- **Search:** field and button share one bordered surface with
  `focus-within` accent border; borderless input on a transparent background;
  same form contract.
- **Type chips:** 44 px minimum height, tighter gaps and padding, hover inset
  ink ring; all four fit on one row at 360 px.
- **Layout:** 7xl container, 48 → 64 → 80 px section padding, two columns from
  `md` (13 rem artwork column → 20 rem at `lg` → 24 rem at `xl`).
- **Artwork:** offset duplicate frame plus a `aspect-[5/4]` poster container;
  posters, alt text and lazy scene mount unchanged.

## 5. Evidence

| Width | Before px | After px | Change |
|---|---|---|---|
| 320 | 987 | 903 | −84 |
| 360 | 1019 | 853 | −166 |
| 390 | 963 | 825 | −138 |
| 480 | 962 | 759 | −203 |
| 640 | 1081 | 776 | −305 |
| 768 | 1006 | 592 | −414 |
| 1024 | 682 | 634 | −48 |
| 1280 | 607 | 571 | −36 |
| 1440 | 607 | 571 | −36 |

- Before and after capture runs: 18 entries each, 0 issues, 0 horizontal
  overflow, theme matches, one `h1`, no skipped heading levels. The height
  table above comes from the manifests' `scrollHeight` / `sectionRect.height`
  measurements (the `--selector` flag records the hero bounding box).
- Component tests: 7/7 pass (search contract, posters, lazy scene mount, type
  links).
- Browser interaction probe: chip hover ring, ≥ 44 px targets, input focus
  turns the frame accent, Enter navigates to `/search?q=dialog`, no overflow
  at 320–1440 px.
- Token scan: 0 hardcoded colours. Full project check: lint, typecheck, tests,
  line limits and contrast gate all green.

Before (1280, light):

![Before](../assets/hero-before-1280.png)

After (1280, light):

![After](../assets/hero-after-1280.png)

## 6. Limitations

- No screen-reader walkthrough; accessibility was checked with keyboard
  probes, server-render tests, contract assertions and a token contrast gate.
- No pixel diff of the WebGL scene (desktop-only and lazy); captures verify the
  poster frame layout and DOM contract, not animated pixels.
- Captures were taken against a dev server; no production-build capture pass.
- Raw before/after captures stayed in the OS temp folder; only curated images
  live in the repository.

## What to copy from this example

1. Audit with evidence before writing any code.
2. Write the direction brief before editing.
3. Declare the protected contract in advance.
4. Touch one file and prove it with a file diff.
5. Compare before/after at identical viewports and themes.
6. Report what was not verified.
