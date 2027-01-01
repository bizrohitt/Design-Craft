import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs, slugFor, variantSuffix, findIssues } from '../skills/design-craft/scripts/capture.mjs';

test('parseArgs applies defaults and parses options', () => {
  const opts = parseArgs([
    '--base', 'https://example.com',
    '--routes', '/, /about',
    '--widths', '360, 1280',
    '--height', '800',
    '--themes', 'dark',
    '--zoom', '2',
    '--wait-until', 'networkidle',
    '--wait-for-selector', 'main',
    '--reduced-motion',
    '--hover', '.cta',
    '--focus', 'input',
    '--click', 'button',
    '--state', 'menu-open',
    '--theme-attr', 'data-mode',
    '--theme-storage-key', 'theme',
    '--strict',
  ]);
  assert.equal(opts.base, 'https://example.com');
  assert.deepEqual(opts.routes, ['/', '/about']);
  assert.deepEqual(opts.widths, [360, 1280]);
  assert.equal(opts.height, 800);
  assert.deepEqual(opts.themes, ['dark']);
  assert.equal(opts.zoom, 2);
  assert.equal(opts.waitUntil, 'networkidle');
  assert.equal(opts.waitForSelector, 'main');
  assert.equal(opts.reducedMotion, true);
  assert.deepEqual(opts.interactions, [
    { action: 'hover', selector: '.cta' },
    { action: 'focus', selector: 'input' },
    { action: 'click', selector: 'button' },
  ]);
  assert.equal(opts.state, 'menu-open');
  assert.equal(opts.themeAttr, 'data-mode');
  assert.equal(opts.themeStorageKey, 'theme');
  assert.equal(opts.strict, true);
});

test('parseArgs rejects invalid and missing values', () => {
  assert.throws(() => parseArgs(['--unknown', 'x']), /Unknown option/);
  assert.throws(() => parseArgs(['--routes']), /Missing value/);
  assert.throws(() => parseArgs(['--routes', '--widths', '360']), /Missing value/);
  assert.throws(() => parseArgs(['--widths', '360,abc']), /positive integer/);
  assert.throws(() => parseArgs(['--widths', '0']), /positive integer/);
  assert.throws(() => parseArgs(['--themes', 'blue']), /light.*dark/);
  assert.throws(() => parseArgs(['--wait-until', 'never']), /wait-until/);
  assert.throws(() => parseArgs(['--zoom', '-1']), /positive number/);
  assert.throws(() => parseArgs(['--height', '2.5']), /positive integer/);
});

test('slugFor produces unique filenames for colliding routes', () => {
  const colliding = ['/a/b', '/a-b', '/about', '/about/', '/search?q=foo/bar', '/search?q=foo-bar', `/${'x'.repeat(80)}a`, `/${'x'.repeat(80)}b`];
  const slugs = colliding.map(slugFor);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.match(slugFor('/'), /^home-[0-9a-f]{8}$/);
});

test('variantSuffix encodes state, zoom and reduced motion', () => {
  const suffix = variantSuffix({
    state: 'menu open',
    interactions: [{ action: 'hover', selector: '#top-today-heading' }],
    zoom: 2,
    reducedMotion: true,
  });
  assert.match(suffix, /menu-open/);
  assert.match(suffix, /hover-top-today-heading/);
  assert.match(suffix, /zoom-2/);
  assert.match(suffix, /reduced-motion/);
  assert.equal(variantSuffix(parseArgs([])), '');
});

test('findIssues reports structural and theme problems', () => {
  const issues = findIssues({
    overflowX: true,
    scrollWidth: 400,
    innerWidth: 360,
    themeMatches: false,
    themeDetected: 'dark',
    expectedTheme: 'light',
    h1Count: 2,
    skippedHeadingLevels: 1,
    imagesMissingAlt: 3,
    unnamedControls: ['input#submit'],
  });
  assert.equal(issues.length, 6);
  assert.match(issues.join('\n'), /400px > 360px/);
  assert.match(issues.join('\n'), /expected "light"/);
  assert.deepEqual(findIssues({
    overflowX: false,
    themeMatches: true,
    h1Count: 1,
    skippedHeadingLevels: 0,
    imagesMissingAlt: 0,
    unnamedControls: [],
  }), []);
});
