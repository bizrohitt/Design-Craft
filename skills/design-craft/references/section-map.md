# Building a section map

A section map translates a user's section name ("the hero", "the pricing
table") into exact files and contracts before anything is edited. Build the
map for the project you are working in; verify imports and line counts before
trusting an old map — components move.

## How to build one

1. Start at the route file (`src/app/(site)/<route>/page.tsx` in Next.js App
   Router, `pages/<route>.tsx` in Pages Router, or the framework equivalent).
2. Follow imports down to the section component; list its local children and
   every shared component it renders.
3. Search every usage of each shared component (`rg "ComponentName"`) and note
   the other screens that depend on its default output.
4. Record data sources, props, URL/query params, form names, ids, anchors,
   heading levels and existing tests or selectors.
5. Record a capture selector that isolates the section for before/after shots.

Anything marked **shared** is read-only during a section edit unless the
change is an opt-in variant or the user explicitly widens scope to every
consumer.

## Illustrative example — Next.js App Router project

The file paths, API routes and selectors below are from an **example** app, not
a contract for the project you are working in. Build your own map using the
steps above and verify every path against the actual codebase.

| Part | Files | Notes / contract |
|---|---|---|
| Root document | `src/app/layout.tsx`, `src/styles/tokens.css`, `src/app/globals.css` | Read-only in all section and page modes; design tokens live only in `tokens.css`. |
| Site shell | `src/app/(site)/layout.tsx` | Skip link `#main-content`, header, content slot, footer. |
| Header / navbar | `src/components/layout/Header.tsx` | **Sitewide.** Brand link, primary nav, search control, theme toggle. Editing affects every public page. |
| Footer | `src/components/layout/Footer.tsx` | **Sitewide.** Blurb plus legal and resource links. |
| Shared primitives | `src/components/ui/*` | **Shared.** Button, copy button, code block, dialog. Opt-in variants only; default output must stay unchanged for other callers. |

### Home `/`

Route: `src/app/(site)/page.tsx` loads data and renders `HomeContent`.

| Section | Primary file | Shared / children | Anchors, data and contracts | Capture selector / tests |
|---|---|---|---|---|
| Hero | `src/components/home/Hero.tsx` | poster images, lazy scene mount, button style | One `h1`; search form `action="/search"`, field `#home-search-query` (`name="q"`); type links; poster `[data-hero-poster]`. | `section:has(h1)` · hero tests |
| Featured grid | `src/components/home/FeaturedBento.tsx` | **`ResourceCard`** | Returns `null` when empty; `#featured-heading`; asymmetric spans. Changing `ResourceCard` affects browse and search too. | `section:has(#featured-heading)` |
| Newsletter | `src/components/home/NewsletterSlot.tsx` (client) | `buttonStyle`; `POST /api/v1/newsletter/subscribe` | `section#newsletter`, `form[data-newsletter-slot]`, input `#newsletter-email`, hidden honeypot, submitting/ok/error status. | `section#newsletter` |

### Browse and detail `/[type]`, `/[type]/[slug]`

| Section | Primary file | Notes / contracts | Tests |
|---|---|---|---|
| Page head | route file | One `h1`; invalid-filter state uses the same page. | route tests |
| Filter bar | `src/components/resource/FilterBar.tsx` | **Shared across all types.** URL-driven filters and sorts; keeps labels `filter-<name>`. | filter tests |
| Results grid | `src/components/resource/ResourceGrid.tsx` + **`ResourceCard.tsx`** | **Shared** with search and featured. Keep links, licence link and heading level prop. | card tests |
| Detail side panel | `src/components/resource/ResourceDetail.tsx` | Sticky column, primary actions, vote, licence, source, attribution. | detail tests |

## Scope cheat-sheet

- **"the hero"** → `Hero.tsx`; touch the scene or helpers only if the scene is
  part of the request.
- **"navbar" / "header"** → sitewide; confirm every page still fits (mobile
  wrap, labels, focus).
- **"footer"** → sitewide; legal and resource links must stay.
- **"cards"** → shared by several screens; for a single-screen redesign add an
  opt-in prop/variant and keep the default branch unchanged.
- **"filters"** → shared across browse types; verify filters supported by each
  type config.
- Anything not listed (for example a "pricing table") → trace the route to the
  component and record the files in scope before editing.
