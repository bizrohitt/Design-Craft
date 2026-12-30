# Website Design & UI/UX Refinement

An agent skill that turns an AI coding agent into a disciplined senior product
designer and front-end engineer. It covers UI/UX audits, inspiration studies,
page refinement, full redesigns and — its speciality — **section-scoped edits**
that change one part of a page (hero, navbar, pricing table, footer, card)
without regenerating or breaking the rest.

## What is inside

```
website-design-refinement/
├── SKILL.md                       # Agent Skills spec entry point (instructions)
├── README.md                      # This file
├── references/
│   ├── playbooks.md               # Briefs, contracts, audit + QA templates
│   └── section-map.md             # How to map a section to files (worked example)
├── examples/
│   └── hero-refinement-brief.md   # Real section-edit run with before/after numbers
├── assets/                        # Screenshots used by the worked example
└── scripts/
    ├── capture.mjs                # Playwright screenshots + layout/content audit
    └── check-tokens.mjs           # Hardcoded colour scan
```

## Install

With the Vercel Skills CLI (installs for Claude Code, Codex, Cursor, OpenCode
and other supported agents):

```bash
npx skills add bizrohitt/ai-skills --skill website-design-refinement
```

Pick the agents you use when prompted, or pass `-a <agent>` / `-g` for a
user-wide install. To only look before installing:

```bash
npx skills add bizrohitt/ai-skills --list
```

Or copy the `website-design-refinement/` folder into your agent's skills
directory (for example `.agents/skills/`, `.claude/skills/` or
`.opencode/skills/`).

## Requirements

- An AI coding agent that supports Agent Skills (`SKILL.md` + frontmatter).
- For the bundled capture script: Node.js 22+ and Playwright available in the
  project (`npm i -D playwright`, then `npx playwright install chromium`, or
  have Chrome/Edge installed — the script falls back to them).
- The token scan script assumes a `src/` folder and a `tokens.css`; adjust its
  ignore list to match your project.

## Quick use

Once installed, ask your agent for the job directly, naming the section when
you want a scoped edit:

- "Audit the pricing page at mobile and desktop; rank the findings, don't edit."
- "Redesign only the footer — keep all links, labels and tokens."
- "Study these two reference sites and write a direction brief for our landing
  page before touching code."
- "The hero looks like a generic template. Refine the hero section only."

The skill makes the agent capture a baseline first, declare a protected
contract, write a direction brief before coding, edit inside the boundary,
prove isolation with before/after screenshots and a file diff, run the
project's checks, and report limitations honestly.

## Updating the skill

1. Edit `SKILL.md` (or references, examples, scripts) in this repository.
2. Bump `metadata.version` in the `SKILL.md` frontmatter and add an entry to
   the repository [`CHANGELOG.md`](../../CHANGELOG.md).
3. Commit and push to `main`. Agents installing from GitHub get the new version
   on their next install/update — no website deployment is needed.
4. The TopDev documentation page reads version and last-updated metadata from
   GitHub on each cache window; the instructions themselves are never copied
   onto the website.

## Licence

MIT — see the repository [`LICENSE`](../../LICENSE). You may use, modify and
redistribute this skill, including commercially, with attribution.
