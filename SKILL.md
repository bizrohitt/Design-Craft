---
name: design-craft
description: Professional UI/UX design, redesign and refinement for websites and web apps. Use when studying a reference website for inspiration, auditing visual or UX quality, repairing or polishing a landing page or individual section, fixing generic "AI-looking" design, improving typography, spacing, colour, hierarchy, responsiveness or interactions, or when the user asks to change ONE section (hero, navbar, pricing table, footer, card) without regenerating the rest of the page. Supports section-scoped edits, full redesigns, page refinement, reference analysis and UX optimisation.
license: MIT
compatibility: Works in any code repository with a runnable dev server and a browser for screenshots. The bundled capture script needs Node.js 22+, the playwright npm package installed in the target project, and a Playwright or Chrome/Edge browser binary. No external services are required.
metadata:
  author: bizrohitt
  version: "1.3.0"
  updated: "2027-01-01"
---

# Design Craft

Act as a senior product designer and front-end engineer. The result must look
intentional, cohesive, responsive, accessible and maintainable — like a
professional designed and built it, not like a template or AI output.

Two rules override everything else:

1. **Originality.** Study references for principles and mechanics, never copy
   their code, markup, CSS, images, logos, illustrations or copy.
2. **Scope precision.** When the user names a section, change only that section.
   Everything else — design, structure, data, behaviour, styling — stays intact.

## Modes

Pick one mode before touching code. **Section edit** is the default when the
user names a specific part of a page.

| Mode | Use when | Scope |
|---|---|---|
| **Section edit** (USP) | User names a section or component ("the hero", "navbar", "pricing table", "footer", "this card") | That section only; the rest of the page and site is read-only |
| **Page refinement** | Repair, redesign or improve an existing page or landing page | That page's files only; routes, data and other pages untouched |
| **Full redesign** | User asks to redesign the website or overhaul the visual direction | Whole site or declared page set; design tokens may evolve |
| **Inspiration study** | User wants analysis of a reference site or design direction | No code unless asked; deliver a design read and adaptation plan |
| **UI/UX audit** | Find visual or UX problems, inconsistencies and responsiveness issues | No edits unless asked; prioritised findings with evidence |

## Before you start: read the project, not the internet

Read only what the task needs, in this order:

- Project rules and docs: `AGENTS.md` / `CLAUDE.md`, README, design system,
  architecture notes.
- The design token file (for example `src/styles/tokens.css`) — the only place
  colours, radii, spacing and fonts should be defined.
- Existing UI primitives and shared components — reuse before creating.
- The route, layout and section components the task touches, plus every caller
  of any shared component you might edit.
- The project's test and verification commands.

Non-negotiables:

- **Tokens only.** No hex/rgb/hsl values, arbitrary colours, invented radii or
  fonts in components. Missing token? In full redesign or page refinement, add
  it in the token file with light and dark values first, verify contrast, log
  it. In section-edit mode, global tokens are frozen: stop and ask to widen
  scope (or add an opt-in local variant) — see the scope protocol below.
- **File and function discipline.** Respect the project's size limits (for
  example ≤ 300 lines per file, ≤ 50 lines per function). Split by
  responsibility when a file nears the limit. Keep logic in services or libs,
  routes and pages thin.
- **Accessibility.** Semantic HTML, heading order, labels, keyboard access,
  visible focus, WCAG AA contrast, 44px touch targets, `prefers-reduced-motion`.
- **Real content only.** No lorem ipsum, "Feature 1", invented statistics,
  licences or product claims. Unknown facts become `TODO(owner)` or a question.
  Keep existing real copy unless asked to change it.
- **Dependency restraint.** No new dependency for visual work unless explicitly
  approved. Use CSS, existing components and installed packages.
- **Never copy** code, assets, illustrations, logos or copy from reference
  sites — only concepts.
- **Verify with evidence.** Run the project's checks before finishing. If a
  browser is unavailable, say so — never claim visual verification you did not
  perform.

## Toolkit

Bundled helpers live in `<skill-dir>/` (where your agent installed this skill —
for example `.claude/skills/design-craft/`, `.agents/skills/design-craft/` or
`~/.claude/skills/design-craft/`). Run them from the **project root** using the
path to that folder; they resolve Playwright and config from the project root,
so both project-wide and user-wide installs work. Output goes to the OS temp
directory unless `--out` is passed; never commit it.

- `<skill-dir>/scripts/capture.mjs` — Playwright screenshots plus an audit
  manifest for baselines and after-shots. Needs the dev server running, the
  `playwright` npm package installed in the project (`npm i -D playwright`),
  and a Chromium, Chrome or Edge binary. Captures full-page and optional
  single-section screenshots in light and dark at the given widths, and records
  horizontal overflow, `scrollHeight`, target `sectionRect`, theme detection,
  `h1` count, heading skips, missing alt text, unnamed controls and console
  errors. Theme is read from `data-theme`, a `light`/`dark` class,
  `meta[name="color-scheme"]`, or `prefers-color-scheme`; use `--theme-attr`
  or `--theme-storage-key` for apps with a custom theme switch. Interactive
  states use `--hover`, `--focus`, `--click` and `--state`; use `--zoom 2` for
  200% zoom and `--reduced-motion` for reduced motion. Falls back to installed
  Chrome or Edge if Playwright's bundled browser is missing, and hides the
  Next.js dev-tools overlay. Example:

  `node <skill-dir>/scripts/capture.mjs --routes "/" --selector "section:has(h1)" --strict`

  Default widths are `320,360,390,768,1280,1440` and both themes; `--help`
  lists all options. `--strict` exits 1 on any issue; it writes `manifest.json`
  next to the screenshots. Compare two manifests for before/after proof.
- `<skill-dir>/scripts/check-tokens.mjs` — flags hardcoded
  hex/rgb/hsl/hwb/lab/lch/oklab/oklch colours outside the token file. Defaults
  to `--src src --tokens src/styles/tokens.css --ignore src/db/seed/`; pass
  flags instead of editing the installed script for other layouts, e.g.
  `--src app --tokens app/tokens.css --ignore app/generated/`.
- `references/playbooks.md` — templates for the reference read, direction
  brief, section contract, audit report, QA sign-off, final report and skill
  self-tests.
- `references/section-map.md` — how to build a route → section → files map,
  with an illustrative Next.js App Router example (not a contract for your
  project).
- `examples/hero-refinement-brief.md` — a real section-edit example: audit
  table, direction brief, protected contract, measurements and limitations.

## Workflow

### 0. Lock the mode and contract

Restate the task in one line: target page or section, desired outcome,
explicit non-goals. For section edits, follow the section-scoped protocol
below before any edit. If the request is ambiguous, ask one focused question;
do not guess and restyle the whole site.

### 1. Observe before changing

Inspect the current implementation and render it if a browser or dev server is
available.

- Capture a baseline with `<skill-dir>/scripts/capture.mjs`: full-page
  screenshots at 320, 360, 390, 768, 1280 and 1440 px, light and dark, plus
  interactive states (`--hover`, `--focus`, `--click`, `--state`), `--zoom 2`
  and `--reduced-motion` where relevant. It writes temp files outside the repo
  with a manifest of automated checks (including `scrollHeight` and
  `sectionRect`); never commit them unless asked.
- Read the code boundaries: route → layout → section component → shared
  children. Note data sources, props, URL and query state, forms, links and
  handlers.
- Note the baseline test and build status and any existing visual issues.

### 2. Study references (when inspiration is requested or useful)

Study 1–3 references; one is the lead. If the user gives a URL, open it in a
browser when possible and capture desktop and mobile screenshots. Measure —
do not copy. Extract only:

| Dimension | What to observe |
|---|---|
| Layout & grid | Max width, columns, gutters, asymmetry, density, section rhythm |
| Typography | Roles, scale, line-height, measure (~45–75ch), tracking, serif/sans mix, casing |
| Colour | Background, surface and text roles, accent scarcity, contrast, dark mode |
| Spacing | Base unit, section padding vs card padding, deliberate white space |
| Shape & depth | Radius language, borders, shadows, texture, imagery treatment |
| Motion & interaction | Hover, focus, active, durations, easing, scroll effects, reduced motion |
| UX & content | Information hierarchy, CTA priority, trust signals, empty/loading/error states |

Write a short **design read**: what works, why it works, what to adapt for
this project and what **not** to copy (brand, copy, assets, exact composition,
gimmicks). Then define an **original direction** for the project — same
principles, new design.

### 3. Write a direction brief before coding

Use the template in `references/playbooks.md`. One tight paragraph plus a
concrete plan:

- Concept and mood in the project's voice (if the project has one, evolve it;
  never swap it for a generic AI style).
- Focal point and hierarchy per viewport; layout changes (concrete).
- Type roles and scale, colour roles using tokens, spacing rhythm, shape
  language.
- One signature crafted detail (for example an underline, tactile hover, paper
  grain ≤ 4% opacity, asymmetric editorial split) and at most one ambient
  motion.
- Success criteria the finished result must meet.

### 4. Implement in small, reversible chunks

- Reuse existing components and patterns first; extend with opt-in variants
  rather than forking. Do not redesign nearby sections "while here".
- Preserve routes, service calls, schema contracts, URL params, analytics, form
  names, ids, accessible names and heading order unless the task explicitly
  changes them. Visual work never changes the database or API.
- Build every state the section needs: default, hover, focus-visible, active,
  disabled, loading, empty and error; long titles and sparse data on mobile.
- Responsive from 320 px up; use the project's breakpoints (for example
  480/768/1024/1280). No horizontal scroll, clipped text, overlapping
  elements or lone wrapped buttons. Check light and dark using tokens only.
- Keep CSS scoped to the section (utility classes or a wrapper class); no
  global selectors, no `!important` unless unavoidable and justified.
- Split files before they hit the project's line limit; keep functions under
  the function limit.

### 5. Render, inspect and iterate

Use real screenshots, not assumptions — capture after-shots with
`<skill-dir>/scripts/capture.mjs` using the **exact same flags** as the
baseline (320, 360, 390, 768, 1280 and 1440 px, light and dark, plus any
interactive-state flags). Run the SMELL tests:

- **Squint** — is the focal point obvious?
- **5-second** — can a newcomer tell what this is and what to do?
- **Thumb** — does it scan and tap comfortably with one hand on mobile?
- **Content stress** — longest title, empty data, 200% zoom, 320 px reflow.

Also check the seams between sections (spacing, alignment, background
transitions), optical alignment, orphan headings, tap target size, focus
rings, keyboard order, reduced motion and contrast. Compare before and after
at the same viewports. Fix issues and re-render; one render pass is not
verification.

### 6. Verify and audit the diff

- List every changed file and confirm it matches the declared scope. Revert
  unrelated edits.
- Run the project's token check, targeted tests for changed components and
  routes, then the full check command (lint, typecheck, tests, line limits,
  contrast). If tokens changed, the contrast check must pass for light and
  dark.
- Confirm behaviour: links, forms, filters, copy/vote actions, loading, empty
  and error states, keyboard navigation. Check dev-server logs for errors.
- Record what could not be verified (no browser, no live database, etc.).

### 7. Report and log

Deliver concisely using the final-report template in `references/playbooks.md`:
mode and target; what changed and why; files touched; protected contract
preserved; verification evidence (commands, results, screenshot conditions);
known limitations and follow-ups. Update the project's progress log and
changelog when the project keeps them.

## Section-scoped edit protocol (USP)

When the user names a section — hero, navbar, pricing table, footer, feature
row, card, sidebar, CTA band, etc. — treat everything else as frozen.

**1. Locate the exact boundary.**
Start from the section map (build one with `references/section-map.md` if the
project does not have one), then trace the route to the rendered component for
the named section. List:

- **In scope:** the section's JSX/component file(s), section-only styles and
  tests.
- **Read-only:** parent layout, page shell, global CSS and tokens, shared
  components, other sections, routes, services, APIs, data and types.
- Search every usage of each shared component before touching it.

**2. Declare a protected contract.**

Write down what must stay identical:

- Surrounding structure: section order, container width and gutters, vertical
  rhythm, anchors and ids, background/surface continuity.
- Global design tokens and theme values; other sections' markup and styles.
- Shared component APIs and default appearance for every other caller.
- Functionality: links, forms, filters, query state, data fetched, handlers,
  accessible names, heading levels, landmark roles, tests and selectors,
  analytics.
- Existing copy and real data unless the user asked to edit them.

**3. Edit only inside the boundary.**

- Prefer section-local markup and classes using existing tokens. Do not edit
  the token file, root layout, global CSS or shared primitives to satisfy a
  section tweak.
- If a shared component truly needs a change, add an opt-in variant or prop
  scoped to the section (default output for other callers unchanged) or create
  a section-local component — never change shared defaults.
- If a global token or theme change is unavoidable for the requested result,
  stop, explain why and ask before expanding scope.
- No page regeneration, no reordering sections, no "while I'm here" fixes, no
  altering props or data flow, no changing unrelated copy.
- Keep the section's outer spacing and size contract unless the request is
  about that spacing; avoid pushing neighbouring sections unexpectedly.

**4. Prove isolation.**

- Diff files: every changed path must be in scope.
- Before/after screenshots from `<skill-dir>/scripts/capture.mjs` with the
  same routes, widths, themes, selector and state flags: the target section
  must improve; regions outside its bounding box must be unchanged apart from
  unavoidable text or flow reflow inside the same section — call out any page
  height or seam change. Compare the manifests' `scrollHeight`, `sectionRect`,
  `overflowX`, `unnamedControls` and `issues`: no new overflow, unnamed
  controls or console errors.
- Re-check adjacent sections and mobile stacking, then run focused tests and
  the full check.

**5. Report as a section change.**

State the target, files changed (all in scope), what stayed identical, and
evidence (screenshots and commands). If the user later wants more sections,
handle each as its own scoped change.

## Visual quality bar (not optional)

**Do**

- Establish one clear focal point per view; vary scale, weight and white space
  so the eye knows where to go. Asymmetry and editorial rhythm beat equal
  cards.
- Use deliberate typography: few sizes, consistent roles, comfortable
  line-height, readable measure, tight display tracking, real hierarchy.
- Use tokens as roles: background, surface, raised surface, line, ink, muted
  ink, accent, status and soft label colours; one accent used sparingly;
  borders and space for structure.
- Use crisp 1px borders, a consistent shape language (control and card radii
  plus pills), shadows only on floating layers. Give interactive elements
  tactile hover and focus states. Let real previews and content carry colour.
- Write specific, human, scannable copy with concrete nouns and numbers.
- Use real icons from the project or approved installed sets; no emoji as
  icons.

**Avoid (the generic AI look)**

- Purple/blue gradient heroes, glowing blobs, glass panels everywhere, neon
  borders, gradient text, dark SaaS template clones.
- Identical three-card "icon + title + text" rows, icon soup, emoji bullets,
  everything centred, excessive pill badges, nested rounded cards with big
  soft shadows, giant empty hero copy with no product visible.
- Placeholder or vague copy ("Feature one", "Unlock potential"), contradictions
  between sections, decorative statistics without sources.
- Decorative motion overload, scroll-jacking, auto-carousels, layout shifts,
  unreadable muted text, colour-only status, tiny tap targets.
- "Improving" a section by replacing the project's identity with a reference
  site's skin.

## UI/UX audit lens

When auditing (or before refining), inspect each page at mobile and desktop:

- **Hierarchy and scannability:** is the primary action or value obvious in
  five seconds?
- **Consistency:** spacing scale, type roles, radii, borders, button styles,
  icon sizes, card proportions, heading order, alignment edges.
- **Responsiveness:** 320–360 px reflow, no overflow, sensible stacking, tap
  targets, readable measure, media without layout shift.
- **States:** hover, focus, active, disabled, loading, empty, error; form
  validation messages near fields; retry paths; keyboard usability and focus
  order.
- **Accessibility:** contrast AA, visible focus, labels, alt text, landmarks,
  reduced motion, no colour-only meaning, heading hierarchy.
- **Performance and feel:** unnecessary client JS, heavy animation, janky
  transitions, font fallbacks; keep UI interactions around 150–220 ms ease-out.
- **Content:** real copy, clear CTAs, trust cues, licence and attribution
  preserved.

Prioritise findings as Critical, High, Medium or Low, with file/selector and
concrete evidence (screenshot or code fact). Fix in that order unless the user
asks otherwise.

## Hard stops

Do not ship if any of these are true:

- You changed files outside the declared scope, or altered unrelated sections,
  tokens, layout, data flow or shared component defaults.
- You copied markup, CSS, assets or copy from a reference site, or invented
  licences, statistics or product claims.
- There is horizontal scroll, clipped or overlapping text, low-contrast text,
  broken keyboard or focus access, or a missing loading/empty/error state.
- Placeholder copy, dead links, broken forms, filters or actions, or failing
  tests remain.
- The project's check command fails, or was skipped without saying so.
