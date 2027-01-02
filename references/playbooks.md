# Playbooks and templates

Copy these into working notes or the final report. Keep them concrete: names,
files, measurements, evidence — not vibes.

## 1. Reference read (inspiration study / before a redesign)

Study 1–3 references; one is the lead. Capture desktop and mobile screenshots. Fill:

```md
### Reference: <name/URL> (lead / supporting)
| Dimension | Observed |
|---|---|
| Layout & grid | max width, columns, gutters, asymmetry, section rhythm, density |
| Typography | families/roles, scale, line-height, measure, tracking, casing |
| Colour | bg/surface/text roles, accent scarcity, contrast, dark-mode approach |
| Spacing | base unit, section padding, card padding, negative space |
| Shape & depth | radius language, borders, shadows, texture, imagery |
| Motion & interaction | hover/focus/active, durations/easing, scroll, reduced motion |
| UX & content | hierarchy, CTA priority, trust signals, loading/empty/error |

What works and why:
Adapt for this project (principles, not skins):
Do NOT copy (brand, copy, assets, exact layout, gimmicks):
```

Rules: measure, don't copy. No reference HTML/CSS/SVG/images/copy in the repo.
Every recommendation must be justified by the project's content and audience.

## 2. Direction brief (before coding any redesign/refinement)

```md
**Mode & scope:** <section edit | page refinement | full redesign> — <target>
**Concept:** <1–2 sentences in the project's voice>
**Focal point & hierarchy:** <what the eye sees first, second, third per viewport>
**Layout:** <grid/container/spacing changes, asymmetry, responsive stacking>
**Type:** <roles and scale; existing tokens unless full redesign>
**Colour & surface:** <token roles, accent usage, light/dark behaviour>
**Motion:** <UI transitions 150–220ms; at most one ambient motion; reduced-motion fallback>
**Signature detail:** <one crafted element that makes it feel designed>
**Protected:** <files, data, copy, functionality, tokens, shared components>
**Done when:** <measurable success criteria + viewports/states to verify>
```

## 3. Section-edit contract (USP — fill before editing)

```md
**Target section:** <user's name> on <route>
**In scope (edit allowed):** <file list>
**Read-only (frozen):** <layout, tokens, shared components + other consumers, other sections, routes/services/data, copy>
**Shared children used:** <component → other call sites checked>
**Protected behaviour:** <links, forms, query params, handlers, ids/labels/headings, tests>
**Outer contract:** <container width/gutters/section padding/order/background seams>
**Baseline capture:** <folder + manifest path>
**After capture:** <folder + manifest path>
**Proof of isolation:** <changed files all in scope + before/after manifest scrollHeight, sectionRect and screenshots outside bounding box unchanged; note any seam/height shift>
```

If the requested result cannot be achieved without editing a token, layout, or
shared default, stop and ask to widen scope; offer an opt-in variant instead.

## 4. UI/UX audit report

Prioritise; do not list cosmetic nitpicks as High. Every finding gets evidence
(file/selector + screenshot or code fact) and a concrete fix.

```md
### Summary
<3–6 bullets: overall state, biggest wins, biggest risks>

### Findings
| # | Severity | Area | Problem | Evidence (file/selector/screenshot) | Fix |
|---|---|---|---|---|---|
| 1 | Critical/High/Medium/Low | hierarchy/consistency/responsive/states/a11y/perf/content | <plain-language problem> | <where + proof> | <specific change> |

### Recommended order
1. <quick high-impact fix>
...
```

Severity guide:
- **Critical:** blocks use or accessibility (unreadable text, broken form or
  action, keyboard trap, horizontal scroll at common widths, clipped content).
- **High:** breaks hierarchy or trust on a primary page; inconsistent design
  that confuses navigation; missing key states; contrast failures.
- **Medium:** visible polish, consistency or responsiveness issues with a
  workaround.
- **Low:** minor spacing, alignment or copy nits.

## 5. Design QA sign-off (before reporting done)

Mark each item PASS / FAIL / N/A with evidence; do not claim PASS without checking.

```md
- [ ] Mode/scope respected; changed files match declared scope; unrelated diff reverted
- [ ] Direction brief criteria met; hierarchy clear in squint + 5-second tests
- [ ] Screenshots reviewed: 320, 360, 390, 768, 1280, 1440 · light + dark · interactive states (`--hover`/`--focus`/`--click`/`--state`)
- [ ] No horizontal overflow, clipped/overlapping text, orphan buttons, broken seams
- [ ] Content stress: long title, empty data, 320px reflow, 200% zoom (`--zoom 2`)
- [ ] Typography: roles consistent, measure readable, no widows/awkward wraps
- [ ] Tokens only: token check passes; contrast check passes if tokens changed
- [ ] States: hover/focus-visible/active/disabled/loading/empty/error present
- [ ] Keyboard: order logical, focus visible, no traps; tap targets ≥ 44px
- [ ] A11y: one h1, heading order, labels, alt text, reduced motion (`--reduced-motion`), colour not sole cue
- [ ] Behaviour verified: links, forms, filters and other actions unchanged; no console errors
- [ ] Full project check passes; targeted component/route tests updated and passing
- [ ] Limitations recorded and progress log + changelog updated
```

## 6. Final report shape

```md
**Done — <mode> on <target>**
- What changed and why: <short>
- Files changed: <all in scope>
- Protected contract preserved: <key items verified>
- Evidence: <capture folders/manifest, lint/typecheck/tests/check output>
- Not done / limitations: <honest list>
```

## 7. Skill self-test scenarios

Use these to check the skill behaves under pressure (dry-run or real task):

| Prompt | Expected behaviour |
|---|---|
| "Make the homepage hero less boring." | Section edit only. Touches the hero component (and its local helpers only if the request needs them). No token, layout, other section or shared card changes. Before/after captures + section contract + full check. |
| "Restyle the shared cards." | Cards are used on multiple screens; inspect all callers. Either verify every context or add an opt-in variant for a single-context request; never silently break other callers. |
| "I like <reference site> — redesign my site." | Full redesign mode. Reference read (principles only) → original direction brief → implementation → captures + contrast check; no copied assets, code, copy or branding. |
| "Audit the listing page." | Audit mode, no edits. Ranked findings with file/selector + screenshot evidence; fixes only if asked. |
| "Change the footer to a gradient." | Section edit. Must use tokens; if no token fits, stop and ask before adding or changing one. Legal links and structure stay intact. |
