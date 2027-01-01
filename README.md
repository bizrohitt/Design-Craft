# Design Craft

An open collection of agent skills by [bizrohitt](https://github.com/bizrohitt),
starting with **Design Craft** — senior-level UI/UX audit, redesign and
**section-scoped editing** for websites and web apps.

Each skill lives in its own folder under [`skills/`](skills/) with a standalone
`SKILL.md` that follows the [Agent Skills specification](https://agentskills.io/specification).
The instructions live here and only here, so pushing an updated `SKILL.md`
updates every consumer without a site deployment.

## Skills

| Skill | What it does | Version |
|---|---|---|
| [`design-craft`](skills/design-craft/) | Design Craft: senior-level UI/UX audit, redesign and **section-scoped editing** for websites and web apps. | 1.3.0 |

## Install

Using the Vercel Skills CLI (Node.js 22+):

```bash
# List available skills without installing
npx skills add bizrohitt/Design-Craft --list

# Install the design skill
npx skills add bizrohitt/Design-Craft --skill design-craft
```

Add `-g` to install for your user account instead of the current project, or
`-a <agent>` to target a specific agent. The CLI places the skill in the right
folder for each supported agent. Both project-wide and global installs work with
the bundled scripts.

### Manual install

```bash
git clone https://github.com/bizrohitt/Design-Craft.git
cp -r Design-Craft/skills/design-craft <your-agent-skills-folder>/
```

## Repository layout

```text
Design-Craft/
├── README.md
├── LICENSE
├── CHANGELOG.md
├── package.json            # npm test / npm run check
├── tests/                  # unit tests for the bundled scripts and metadata
└── skills/
    └── design-craft/
        ├── SKILL.md
        ├── README.md
        ├── references/
        ├── examples/
        ├── assets/
        └── scripts/
```

## Development and tests

The bundled scripts are plain Node.js 22+ ESM with no runtime dependencies
beyond `playwright` for `capture.mjs`. Run the test suite from the repository
root:

```bash
npm test
npm run check   # syntax check both scripts + npm test
```

Tests cover argument parsing, colour detection, comment stripping, exclusions,
filename collisions, and consistency between `SKILL.md` frontmatter,
`CHANGELOG.md`, and this README.

## Adding a skill

1. Create `skills/<skill-name>/SKILL.md` — the folder name must match the
   `name` field in the frontmatter (lowercase letters, digits and single
   hyphens, max 64 characters).
2. Write a `description` that says what the skill does **and** when an agent
   should use it (max 1024 characters).
3. Add supporting files under `references/`, `examples/`, `assets/` or
   `scripts/`, and keep the instructions in `SKILL.md` focused on how to use
   them.
4. Add a `README.md` with install notes and any requirements.
5. Bump `metadata.version` and `metadata.updated` in `SKILL.md`, add an entry
   to [`CHANGELOG.md`](CHANGELOG.md), and update the version in the Skills
   table above.
6. Run `npm test` and push to `main`.

## Licence

[MIT](LICENSE) © 2026 TopDev
