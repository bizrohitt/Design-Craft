import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const SKILL_DIR = join(ROOT, 'skills', 'design-craft');

function read(relativePath) {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

function getFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'SKILL.md must start with YAML frontmatter');
  const fields = {};
  let inMetadata = false;
  for (const line of match[1].split('\n')) {
    const entry = line.match(/^(\s*)([a-z_]+):\s*(.*)$/);
    if (!entry) continue;
    const [, indent, key, raw] = entry;
    if (indent === '' && key === 'metadata') {
      inMetadata = true;
      continue;
    }
    if (indent === '') inMetadata = false;
    fields[inMetadata && indent ? `metadata_${key}` : key] = raw.replace(/^"|"$/g, '');
  }
  return fields;
}

test('SKILL.md frontmatter matches the Agent Skills spec and folder name', () => {
  const fields = getFrontmatter(read('skills/design-craft/SKILL.md'));
  assert.equal(fields.name, 'design-craft');
  assert.ok(existsSync(join(ROOT, 'skills', fields.name)), 'folder must match frontmatter name');
  assert.ok(fields.description && fields.description.length <= 1024);
  assert.equal(fields.license, 'MIT');
  assert.ok(fields.compatibility);
  assert.ok(fields.metadata_version && /^\d+\.\d+\.\d+$/.test(fields.metadata_version));
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(fields.metadata_updated));
});

test('version and date agree across SKILL.md, CHANGELOG.md and README.md', () => {
  const fields = getFrontmatter(read('skills/design-craft/SKILL.md'));
  const changelog = read('CHANGELOG.md');
  const readme = read('README.md');
  const latest = changelog.match(/^### (\d+\.\d+\.\d+) — (\d{4}-\d{2}-\d{2})$/m);
  assert.ok(latest, 'CHANGELOG must have a dated latest version');
  assert.equal(fields.metadata_version, latest[1], 'frontmatter version must match latest changelog entry');
  assert.equal(fields.metadata_updated, latest[2], 'frontmatter updated must match latest changelog date');
  assert.match(readme, new RegExp(`\\| \\[\`design-craft\`\\][^|]*\\|[^|]+\\| ${fields.metadata_version} \\|`));
});

test('all relative markdown links resolve', () => {
  const files = [
    'README.md',
    'CHANGELOG.md',
    'skills/design-craft/README.md',
    'skills/design-craft/SKILL.md',
    'skills/design-craft/references/playbooks.md',
    'skills/design-craft/references/section-map.md',
    'skills/design-craft/examples/hero-refinement-brief.md',
  ];
  for (const file of files) {
    const source = read(file);
    for (const match of source.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = target.split('#')[0];
      assert.ok(existsSync(resolve(dirname(join(ROOT, file)), path)), `${file}: broken link ${target}`);
    }
  }
});

test('repository references use the Design-Craft name', () => {
  const textFiles = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (['.git', 'node_modules'].includes(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(md|mjs|json|yml)$/.test(entry.name)) textFiles.push(path);
    }
  };
  walk(SKILL_DIR);
  walk(join(ROOT, 'tests'));
  for (const name of ['README.md', 'CHANGELOG.md', 'package.json']) textFiles.push(join(ROOT, name));
  for (const file of textFiles) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /bizrohitt\/ai-skills|bizrohitt\/design-craft|\.opencode\/skills\/design-craft\/scripts/, `${file} has stale repo/path reference`);
  }
  assert.match(read('README.md'), /bizrohitt\/Design-Craft/);
  assert.match(read('skills/design-craft/README.md'), /bizrohitt\/Design-Craft/);
});
