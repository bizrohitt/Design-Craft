# Changelog

All notable changes to the skills in this repository are recorded here.
Versions follow [Semantic Versioning](https://semver.org/).

## design-craft

### 1.3.0 — 2027-01-01

- Renamed the repository to `Design-Craft` and updated all install/clone
  references to match.
- Fixed `capture.mjs` Playwright resolution so global skill installs work, and
  made `--help` work without Playwright installed.
- Made theme detection generic (`data-theme`, `light`/`dark` class,
  `meta[name="color-scheme"]`, `prefers-color-scheme`) and made localStorage
  theme mutation opt-in via `--theme-storage-key`.
- Fixed unnamed-control false positives (submit inputs, child `img[alt]`,
  hidden text) and prevented screenshot filename collisions with a route hash.
- Added `--height`, `--wait-until`, `--wait-for-selector`, `--zoom`,
  `--reduced-motion`, `--hover`, `--focus`, `--click`, `--state`, `--theme-attr`,
  plus `scrollHeight` and `sectionRect` in the manifest, and aligned default
  widths with the documented QA checklist (320–1440 px).
- Made `check-tokens.mjs` configurable (`--src`, `--tokens`, `--ignore`,
  `--ext`), replaced the line-based colour scan with comment-aware scanning
  and valid CSS colour matching, and added a clear error when `src/` is absent.
- Clarified `SKILL.md` toolkit paths, token rules for section edits, and
  interactive-state/checklist alignment; added a Node.js test suite and CI.
- Labelled the section-map example as illustrative and generalised
  project-specific wording in the playbooks.

### 1.2.0 — 2026-12-31

- Renamed the skill to Design Craft (`design-craft`) so the folder, frontmatter
  name, documentation URL and install command match the name it was created with.
- Updated the README, install commands and repository links to the new name.

### 1.1.0 — 2026-12-30

- Added the worked hero-refinement example with audit findings, direction
  brief, protected contract and before/after measurements.
- Added the section-map guide with a filled Next.js App Router example.
- Published the bundled toolkit: Playwright capture script with layout and
  content audit manifest, and the hardcoded colour scan.
- Made the skill project-agnostic and compliant with the Agent Skills
  frontmatter (`name`, `description`, `license`, `compatibility`, `metadata`).

### 1.0.0 — 2026-12-30

- Initial release: five modes (section edit, page refinement, full redesign,
  inspiration study, UI/UX audit), the section-scoped edit protocol, the visual
  quality bar and the UI/UX audit lens.
