# Design Craft

Design Craft is an agent skill that turns an AI coding assistant into a
disciplined senior product designer and front-end engineer. It covers UI/UX
audits, inspiration studies, page refinement, full redesigns and — its
speciality — **section-scoped edits**: changing one part of a page (a hero,
navbar, pricing table, footer or card) without regenerating or breaking the
rest.

Current version: **1.3.0** — see [CHANGELOG.md](CHANGELOG.md) for what changed.

The instructions live in [`skills/design-craft/SKILL.md`](skills/design-craft/SKILL.md)
and follow the [Agent Skills specification](https://agentskills.io/specification).
They live here and only here, so pushing an updated `SKILL.md` updates every
consumer on their next install or update — no website deployment needed.

## Quick use

Once installed, ask your assistant for the job directly, naming the section
when you want a scoped edit:

- "Audit the pricing page at mobile and desktop; rank the findings, don't edit."
- "Redesign only the footer — keep all links, labels and tokens."
- "Study these two reference sites and write a direction brief for our landing
  page before touching code."
- "The hero looks like a generic template. Refine the hero section only."

The skill makes the assistant capture a baseline first, declare a protected
contract, write a direction brief before coding, edit inside the boundary,
prove isolation with before/after screenshots and a file diff, run the
project's checks, and report limitations honestly.

## Install

Using the Vercel Skills CLI (Node.js 22+):

```bash
# List what the repository offers without installing
npx skills add bizrohitt/Design-Craft --list

# Install Design Craft
npx skills add bizrohitt/Design-Craft
```

You can also pass `--skill design-craft` explicitly, `-g` to install for your
user account instead of the current project, or `-a <agent>` to target a
specific agent. The CLI places the skill in the right folder for each
supported agent. Both project-wide and global installs work with the bundled
scripts.

### Manual install

```bash
git clone https://github.com/bizrohitt/Design-Craft.git
cp -r Design-Craft/skills/design-craft <your-agent-skills-folder>/
```

For example, `<your-agent-skills-folder>` can be `.agents/skills/`,
`.claude/skills/` or `.opencode/skills/`.

## What is inside

```text
Design-Craft/
├── README.md                       # This file
├── LICENSE
├── CHANGELOG.md
├── package.json                    # npm test / npm run check
├── tests/                          # unit tests for the scripts and metadata
└── skills/design-craft/
    ├── SKILL.md                    # Agent Skills entry point (instructions)
    ├── README.md                   # Skill-folder install notes and requirements
    ├── references/
    │   ├── playbooks.md            # Briefs, contracts, audit + QA templates
    │   └── section-map.md          # How to map a section to files
    ├── examples/
    │   └── hero-refinement-brief.md # Worked section-edit example
    ├── assets/                     # Before/after screenshots for the example
    └── scripts/
        ├── capture.mjs             # Playwright screenshots + layout/content audit
        └── check-tokens.mjs        # Hardcoded colour scan
```

## Requirements

- An AI coding agent that supports Agent Skills (`SKILL.md` + frontmatter).
- For `capture.mjs`: Node.js 22+, the `playwright` npm package installed in
  the **target project** (`npm i -D playwright`), and a Chromium, Chrome or
  Edge browser binary (`npx playwright install chromium`, or installed
  Chrome/Edge — the script falls back to those channels). The package is
  needed even when using system Chrome/Edge; the script resolves it from the
  project root, so global skill installs work too.
- `check-tokens.mjs` uses only Node.js built-ins. It defaults to `--src src`,
  `--tokens src/styles/tokens.css` and `--ignore src/db/seed/`; pass flags
  such as `--src app --tokens app/tokens.css` for other layouts instead of
  editing the installed script.

Run both scripts from the project root using the path to the installed skill
folder, for example:

```bash
node .claude/skills/design-craft/scripts/capture.mjs --selector "section:has(h1)" --strict
node .claude/skills/design-craft/scripts/check-tokens.mjs --tokens src/styles/tokens.css
```

## Development and tests

```bash
npm test        # unit tests for both scripts and repo metadata
npm run check   # syntax check both scripts + npm test
```

Tests cover argument parsing, colour detection, comment stripping, exclusions,
filename collisions, and consistency between `SKILL.md` frontmatter,
`CHANGELOG.md` and this README. CI runs the same check on every push and pull
request.

## Updating the skill

1. Edit `SKILL.md` (or references, examples, scripts) in this repository.
2. Bump `metadata.version` and `metadata.updated` in
   `skills/design-craft/SKILL.md`, add an entry to
   [`CHANGELOG.md`](CHANGELOG.md), and update the version line at the top of
   this README.
3. Run `npm run check`, then commit and push to `main`. Agents installing from
   GitHub get the new version on their next install/update — no website
   deployment is needed.
4. The TopDev documentation page reads version and last-updated metadata from
   GitHub on each cache window; the instructions themselves are never copied
   onto the website.

## Licence

[MIT](LICENSE) © 2026 TopDev
