# AI Skills

A small, open collection of agent skills by [bizrohitt](https://github.com/bizrohitt).
Each skill lives in its own folder under [`skills/`](skills/) with a standalone
`SKILL.md` that follows the [Agent Skills specification](https://agentskills.io/specification).

The documentation, install commands and download links for every skill are
published on the TopDev website — the skill instructions live here and only
here, so pushing an updated `SKILL.md` updates every consumer without a site
deployment.

## Skills

| Skill | What it does | Version |
|---|---|---|
| [`website-design-refinement`](skills/website-design-refinement/) | Senior-level UI/UX audit, redesign and **section-scoped editing** for websites and web apps. | 1.1.0 |

## Install

Using the Vercel Skills CLI (Node.js 22+):

```bash
# List available skills without installing
npx skills add bizrohitt/ai-skills --list

# Install the design skill
npx skills add bizrohitt/ai-skills --skill website-design-refinement
```

Add `-g` to install for your user account instead of the current project, or
`-a <agent>` to target a specific agent. The CLI places the skill in the right
folder for each supported agent.

### Manual install

```bash
git clone https://github.com/bizrohitt/ai-skills.git
cp -r ai-skills/skills/website-design-refinement <your-agent-skills-folder>/
```

## Repository layout

```text
ai-skills/
├── README.md
├── LICENSE
├── CHANGELOG.md
└── skills/
    └── website-design-refinement/
        ├── SKILL.md
        ├── README.md
        ├── references/
        ├── examples/
        ├── assets/
        └── scripts/
```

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
5. Bump the repository [`CHANGELOG.md`](CHANGELOG.md) and push to `main`.

## Licence

[MIT](LICENSE) © 2026 TopDev
