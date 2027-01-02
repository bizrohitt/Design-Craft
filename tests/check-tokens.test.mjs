import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  parseArgs,
  isExcluded,
  stripComments,
  findColorMatches,
  scanSource,
  main,
} from '../scripts/check-tokens.mjs';

const SCRIPT = fileURLToPath(new URL('../scripts/check-tokens.mjs', import.meta.url));

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'design-craft-tokens-'));
  for (const [name, contents] of Object.entries(files)) {
    const path = join(dir, name);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, contents);
  }
  return dir;
}

test('parseArgs supports configurability and rejects bad flags', () => {
  const opts = parseArgs(['--src', 'app', '--tokens', 'app/tokens.css', '--ignore', 'app/generated/,app/seed/', '--ext', 'css,vue']);
  assert.equal(opts.src, 'app');
  assert.equal(opts.tokens, 'app/tokens.css');
  assert.deepEqual(opts.ignore, ['app/generated/', 'app/seed/']);
  assert.deepEqual(opts.extensions, ['.css', '.vue']);
  assert.throws(() => parseArgs(['--bogus', 'x']), /Unknown option/);
  assert.throws(() => parseArgs(['--src']), /Missing value/);
});

test('isExcluded honours custom token path and ignore prefixes', () => {
  const opts = parseArgs(['--tokens', 'app/tokens.css', '--ignore', 'app/seed/']);
  assert.equal(isExcluded('app/tokens.css', opts), true);
  assert.equal(isExcluded('app/seed/data.ts', opts), true);
  assert.equal(isExcluded('src/styles/tokens.css', opts), false);
  assert.equal(isExcluded('app/Hero.tsx', opts), false);
});

test('stripComments blanks line and block comments and preserves newlines', () => {
  const source = 'a // #fff\n/*\n#123456\n*/\nb /* #000 */ c';
  const cleaned = stripComments(source);
  assert.equal(cleaned.split('\n').length, 5);
  assert.deepEqual(findColorMatches(cleaned), []);
  assert.equal(stripComments('const url = "https://example.com/a.png"; #fff'), 'const url = "https://example.com/a.png"; #fff');
});

test('findColorMatches accepts valid colours and rejects invalid hex and fragment IDs', () => {
  assert.deepEqual(findColorMatches('color: #fff; background: RGB(1, 2, 3);'), ['#fff', 'RGB(']);
  assert.deepEqual(findColorMatches('color: oklch(60% 0.1 120);'), ['oklch(']);
  assert.deepEqual(findColorMatches('href="#abc123" url(#abcdef) #fffffff #12345'), []);
});

test('scanSource reports file:line and configured token path', () => {
  const violations = scanSource('const a = "#fff";\n', 'src/Hero.tsx', 'app/tokens.css');
  assert.deepEqual(violations, ['src/Hero.tsx:1 hardcoded colour "#fff" — use a token from app/tokens.css']);
});

test('main exits cleanly when src is absent and scans custom layouts', () => {
  const empty = mkdtempSync(join(tmpdir(), 'design-craft-empty-'));
  assert.equal(main([], empty), 1);
  rmSync(empty, { recursive: true, force: true });

  const dir = fixture({
    'app/tokens.css': ':root { --ink: #111; }',
    'app/Hero.tsx': 'export const Hero = () => <div className="text-[#fff]" />;',
    'app/seed/data.ts': 'const seed = "#ff0000";',
  });
  assert.equal(main(['--src', 'app', '--tokens', 'app/tokens.css', '--ignore', 'app/seed/'], dir), 1);
  writeFileSync(join(dir, 'app/Hero.tsx'), 'export const Hero = () => <div className="text-ink" />;\n');
  assert.equal(main(['--src', 'app', '--tokens', 'app/tokens.css', '--ignore', 'app/seed/'], dir), 0);
  rmSync(dir, { recursive: true, force: true });
});

test('--help works without scanning or crashing', () => {
  const result = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /--tokens/);
});
