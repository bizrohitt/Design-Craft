#!/usr/bin/env node
// Capture design baselines/afters with Playwright and run layout/content smoke checks.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `Usage: node <skill-dir>/scripts/capture.mjs [options]

Options:
  --base <url>            Site origin (default http://localhost:3000)
  --routes <list>         Comma-separated paths (default /)
  --widths <list>         Comma-separated viewport widths (default 320,360,390,768,1280,1440)
  --height <px>           Viewport height (default 900)
  --themes <list>         light,dark (default both)
  --out <dir>             Output directory (default OS temp/design-craft/<timestamp>)
  --selector <css>        Also screenshot the first matching element and record its bounding box
  --wait <ms>             Extra settle delay after load (default 500)
  --wait-until <state>    Playwright navigation wait: load, domcontentloaded, networkidle, commit (default load)
  --wait-for-selector <css>  Wait for this selector before auditing/capturing
  --zoom <factor>         Browser zoom factor, e.g. 2 for 200% (default 1)
  --reduced-motion        Emulate prefers-reduced-motion: reduce
  --hover <css>           Hover the first matching element before capturing (repeatable)
  --focus <css>           Focus the first matching element before capturing (repeatable)
  --click <css>           Click the first matching element before capturing (repeatable)
  --state <label>         Name for the interaction/state variant (used in filenames)
  --theme-attr <name>     Attribute or class on <html> used to read the active theme (default auto)
  --theme-storage-key <key>  Set localStorage[key] to the requested theme before load (opt-in)
  --channel <name>        Browser channel: chromium (default), chrome, msedge
  --strict                Exit 1 if any page reports an issue
  --help                  Show this help`;

const WAIT_UNTIL_STATES = new Set(['load', 'domcontentloaded', 'networkidle', 'commit']);
const INTERACTION_ACTIONS = new Set(['hover', 'focus', 'click']);

const DEFAULTS = {
  base: 'http://localhost:3000',
  routes: ['/'],
  widths: [320, 360, 390, 768, 1280, 1440],
  height: 900,
  themes: ['light', 'dark'],
  out: resolve(tmpdir(), 'design-craft', new Date().toISOString().replace(/[:.]/g, '-')),
  selector: '',
  wait: 500,
  waitUntil: 'load',
  waitForSelector: '',
  zoom: 1,
  reducedMotion: false,
  interactions: [],
  state: '',
  themeAttr: '',
  themeStorageKey: '',
  strict: false,
  channel: '',
  help: false,
};

const splitList = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

function positiveNumber(value, label, { integer = false } = {}) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || (integer && !Number.isInteger(parsed))) {
    throw new Error(`${label} must be a positive${integer ? ' integer' : ''} number, got "${value}"`);
  }
  return parsed;
}

function applyOption(options, arg, value) {
  switch (arg) {
    case '--base':
      options.base = value;
      break;
    case '--routes': {
      const routes = splitList(value);
      if (routes.length === 0) throw new Error('--routes requires at least one route');
      options.routes = routes;
      break;
    }
    case '--widths': {
      const widths = splitList(value).map((item) => positiveNumber(item, '--widths entry', { integer: true }));
      if (widths.length === 0) throw new Error('--widths requires at least one width');
      options.widths = widths;
      break;
    }
    case '--height':
      options.height = positiveNumber(value, '--height', { integer: true });
      break;
    case '--themes': {
      const themes = splitList(value);
      const invalid = themes.filter((t) => t !== 'light' && t !== 'dark');
      if (invalid.length > 0 || themes.length === 0) {
        throw new Error(`--themes accepts only "light" and "dark", got "${value}"`);
      }
      options.themes = [...new Set(themes)];
      break;
    }
    case '--out':
      options.out = resolve(value);
      break;
    case '--selector':
      options.selector = value;
      break;
    case '--wait':
      options.wait = Math.max(0, Number(value));
      if (!Number.isFinite(options.wait)) throw new Error(`--wait must be a non-negative number, got "${value}"`);
      break;
    case '--wait-until':
      if (!WAIT_UNTIL_STATES.has(value)) {
        throw new Error(`--wait-until must be one of ${[...WAIT_UNTIL_STATES].join(', ')}, got "${value}"`);
      }
      options.waitUntil = value;
      break;
    case '--wait-for-selector':
      options.waitForSelector = value;
      break;
    case '--zoom':
      options.zoom = positiveNumber(value, '--zoom');
      break;
    case '--reduced-motion':
      options.reducedMotion = true;
      break;
    case '--hover':
    case '--focus':
    case '--click':
      options.interactions.push({ action: arg.slice(2), selector: value });
      break;
    case '--state':
      options.state = value;
      break;
    case '--theme-attr':
      options.themeAttr = value;
      break;
    case '--theme-storage-key':
      options.themeStorageKey = value;
      break;
    case '--channel':
      options.channel = value;
      break;
    default:
      throw new Error(`Unknown option: ${arg}`);
  }
}

export function parseArgs(argv) {
  const options = { ...DEFAULTS, interactions: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--strict') {
      options.strict = true;
    } else if (arg === '--reduced-motion') {
      options.reducedMotion = true;
    } else {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      applyOption(options, arg, value);
      i += 1;
    }
  }
  return options;
}

// Include a short hash of the full route so distinct routes/queries sharing a
// sanitized prefix or exceeding the length cap never overwrite each other.
export function slugFor(route) {
  const cleaned = route
    .replace(/^https?:\/\//, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const hash = createHash('sha1').update(route).digest('hex').slice(0, 8);
  return `${cleaned || 'home'}-${hash}`;
}

export function variantSuffix(options) {
  const parts = [];
  if (options.state) parts.push(options.state);
  for (const { action, selector } of options.interactions) {
    parts.push(`${action}-${slugFor(selector)}`);
  }
  if (options.zoom !== 1) parts.push(`zoom-${String(options.zoom).replace('.', '_')}`);
  if (options.reducedMotion) parts.push('reduced-motion');
  return parts.map((part) => part.replace(/[^a-zA-Z0-9_-]+/g, '-')).join('-');
}

export function findIssues(audit) {
  const issues = [];
  if (audit.overflowX) {
    issues.push(`horizontal overflow (${audit.scrollWidth}px > ${audit.innerWidth}px)`);
  }
  if (!audit.themeMatches) issues.push(`theme is "${audit.themeDetected ?? 'unknown'}" (expected "${audit.expectedTheme}")`);
  if (audit.h1Count !== 1) issues.push(`expected 1 h1, found ${audit.h1Count}`);
  if (audit.skippedHeadingLevels > 0) {
    issues.push(`${audit.skippedHeadingLevels} skipped heading level(s)`);
  }
  if (audit.imagesMissingAlt > 0) issues.push(`${audit.imagesMissingAlt} image(s) missing alt`);
  if (audit.unnamedControls.length > 0) {
    issues.push(`unnamed controls: ${audit.unnamedControls.join(', ')}`);
  }
  return issues;
}

// Load Playwright from the caller's project, not from the installed skill folder,
// so global installs still find the target project's node_modules/playwright.
function loadPlaywright() {
  const requireFromProject = createRequire(join(process.cwd(), 'package.json'));
  try {
    return requireFromProject('playwright');
  } catch (error) {
    throw new Error(
      `Cannot load "playwright" from ${process.cwd()}: ${error.message}. ` +
        'Install it in the project with "npm i -D playwright" (or set NODE_PATH).',
    );
  }
}

async function collectLayoutAudit(page, expectedTheme, themeAttr, selector) {
  return page.evaluate(
    ({ expectedTheme: expected, themeAttr: attr, selector: captureSelector }) => {
      const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((el) =>
        Number(el.tagName[1]),
      );
      let skippedHeadingLevels = 0;
      for (let i = 1; i < headings.length; i += 1) {
        if (headings[i] - headings[i - 1] > 1) skippedHeadingLevels += 1;
      }
      const missingAlt = [...document.querySelectorAll('img')].filter((img) => !img.hasAttribute('alt'));
      const doc = document.documentElement;
      const root = doc;
      const classes = [...root.classList];
      const candidates = [];
      if (attr) {
        candidates.push([attr, root.getAttribute(attr)], [attr, classes.includes(attr) ? attr : null]);
      }
      candidates.push(
        ['data-theme', root.getAttribute('data-theme')],
        ['class', classes.find((name) => name === 'light' || name === 'dark')],
        ['meta[name="color-scheme"]', doc.querySelector('meta[name="color-scheme"]')?.getAttribute('content')?.trim()],
      );
      let explicitTheme = null;
      let themeSource = 'prefers-color-scheme';
      for (const [source, value] of candidates) {
        if (value) {
          explicitTheme = value;
          themeSource = source;
          break;
        }
      }
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
      const themeDetected = explicitTheme || (prefersDark ? 'dark' : 'light');
      const themeMatches = themeDetected === expected;
      const innerWidth = window.innerWidth;
      const scrollWidth = Math.max(doc.scrollWidth, document.body?.scrollWidth ?? 0);
      const target = captureSelector ? document.querySelector(captureSelector) : null;
      const rect = target?.getBoundingClientRect();
      return {
        expectedTheme: expected,
        theme: themeDetected,
        themeDetected,
        themeSource,
        themeMatches,
        title: document.title,
        overflowX: scrollWidth > innerWidth + 1,
        scrollWidth,
        innerWidth,
        scrollHeight: Math.max(doc.scrollHeight, document.body?.scrollHeight ?? 0),
        h1Count: headings.filter((n) => n === 1).length,
        skippedHeadingLevels,
        imagesMissingAlt: missingAlt.length,
        sectionRect: rect
          ? { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) }
          : null,
      };
    },
    { expectedTheme, themeAttr, selector },
  );
}

async function collectControlAudit(page) {
  return page.evaluate(() => {
    const isHidden = (el) => {
      const style = getComputedStyle(el);
      return style.display === 'none' || style.visibility === 'hidden';
    };
    const named = (el) =>
      Boolean(
        el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          el.getAttribute('title'),
      );
    const hasChildName = (el) =>
      Boolean(
        el.querySelector('img[alt]:not([alt=""]), svg title, svg[aria-label], input[value]:not([value=""])'),
      );
    const hasVisibleText = (el) => {
      if (!el.textContent || !el.textContent.trim()) return false;
      // Text hidden with display:none / visibility:hidden does not name the control.
      if (isHidden(el)) return false;
      return [...el.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() && !isHidden(node.parentElement),
      );
    };
    const labelled = (el) => {
      if (named(el) || hasChildName(el) || hasVisibleText(el)) return true;
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
        if (['SUBMIT', 'RESET', 'BUTTON', 'IMAGE'].includes((el.getAttribute('type') || '').toUpperCase())) {
          return Boolean(el.getAttribute('value') || el.getAttribute('alt'));
        }
        if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return true;
        return Boolean(el.closest('label'));
      }
      return false;
    };
    const controls = [
      ...document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea'),
    ];
    return controls
      .filter((el) => !el.closest('[aria-hidden="true"]') && !isHidden(el) && !labelled(el))
      .slice(0, 10)
      .map((el) => (el.id ? `${el.tagName.toLowerCase()}#${el.id}` : el.tagName.toLowerCase()));
  });
}

async function collectAudit(page, expectedTheme, themeAttr, selector) {
  const [layout, unnamedControls] = await Promise.all([
    collectLayoutAudit(page, expectedTheme, themeAttr, selector),
    collectControlAudit(page),
  ]);
  return { ...layout, unnamedControls };
}

async function launchBrowser(channel, chromiumLib) {
  const attempts = channel
    ? [{ channel }]
    : [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  const errors = [];
  for (const attempt of attempts) {
    try {
      return await chromiumLib.launch({ headless: true, ...attempt });
    } catch (error) {
      errors.push(`${Object.keys(attempt).length ? attempt.channel : 'bundled chromium'}: ${error.message}`);
    }
  }
  throw new Error(`Could not launch a browser:\n  - ${errors.join('\n  - ')}`);
}

function attachDiagnostics(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && errors.push(`console: ${message.text()}`));
  return errors;
}

async function applyInteractions(page, interactions) {
  const issues = [];
  for (const { action, selector } of interactions) {
    if (!INTERACTION_ACTIONS.has(action)) {
      issues.push(`unknown interaction: ${action}`);
      continue;
    }
    try {
      const locator = page.locator(selector).first();
      if (await locator.count() === 0) {
        issues.push(`interaction target not found: ${action} ${selector}`);
        continue;
      }
      await locator[action]();
    } catch (error) {
      issues.push(`interaction failed (${action} ${selector}): ${error.message}`);
    }
  }
  return issues;
}

export async function captureRoute(browser, options, route, theme, width) {
  // Browser zoom halves the CSS viewport, matching 200% browser zoom layout.
  const cssWidth = Math.round(width / options.zoom);
  const cssHeight = Math.round(options.height / options.zoom);
  const context = await browser.newContext({
    viewport: { width: cssWidth, height: cssHeight },
    colorScheme: theme,
    reducedMotion: options.reducedMotion ? 'reduce' : 'no-preference',
  });
  if (options.themeStorageKey) {
    await context.addInitScript(
      ({ key, value }) => {
        try {
          localStorage.setItem(key, value);
        } catch {
          // Opaque origin before navigation.
        }
      },
      { key: options.themeStorageKey, value: theme },
    );
  }
  const page = await context.newPage();
  const consoleErrors = attachDiagnostics(page);
  const url = new URL(route, options.base).toString();
  try {
    await page.goto(url, { waitUntil: options.waitUntil, timeout: 30000 });
    if (options.waitForSelector) {
      await page.waitForSelector(options.waitForSelector, { timeout: 10000 });
    }
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(options.wait);
    await page.addStyleTag({ content: 'script[data-nextjs-dev-overlay="true"]{display:none!important}' });
    const issues = await applyInteractions(page, options.interactions);
    const audit = await collectAudit(page, theme, options.themeAttr, options.selector);
    issues.push(...findIssues(audit));
    if (consoleErrors.length > 0) {
      issues.push(...consoleErrors.map((error) => `console error: ${error}`));
    }
    const suffix = variantSuffix(options);
    const slug = slugFor(route);
    const variant = suffix ? `-${suffix}` : '';
    const screenshot = join(options.out, `${slug}-${theme}-${width}${variant}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    let section = null;
    if (options.selector) {
      const count = await page.locator(options.selector).count();
      if (count > 0) {
        section = join(options.out, `${slug}-${theme}-${width}${variant}-section.png`);
        await page.locator(options.selector).first().screenshot({ path: section });
      } else {
        issues.push(`selector not found: ${options.selector}`);
      }
    }
    return { url, route, theme, width, zoom: options.zoom, state: options.state || null, screenshot, section, audit, issues };
  } catch (error) {
    return { url, route, theme, width, error: error.message, issues: [`capture failed: ${error.message}`] };
  } finally {
    await context.close();
  }
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  mkdirSync(options.out, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await launchBrowser(options.channel, chromium);
  const entries = [];
  try {
    for (const route of options.routes) {
      for (const theme of options.themes) {
        for (const width of options.widths) {
          entries.push(await captureRoute(browser, options, route, theme, width));
        }
      }
    }
  } finally {
    await browser.close();
  }
  const manifest = { capturedAt: new Date().toISOString(), options, entries };
  const manifestPath = join(options.out, 'manifest.json');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  let failed = 0;
  for (const entry of entries) {
    const label = `${entry.theme}/${entry.width}px ${entry.route}`;
    if (entry.issues.length === 0) {
      console.log(`OK        ${label} -> ${entry.screenshot}`);
      continue;
    }
    failed += 1;
    console.log(`ISSUES    ${label}`);
    for (const issue of entry.issues) console.log(`  - ${issue}`);
  }
  console.log(`\nWrote ${entries.length} capture(s) to ${options.out}`);
  console.log(`Manifest: ${manifestPath}`);
  return options.strict && failed > 0 ? 1 : 0;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().then(
    (code) => {
      if (code) process.exitCode = code;
    },
    (error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
}
