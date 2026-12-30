#!/usr/bin/env node
// Capture design baselines/afters with Playwright and run layout/content smoke checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const HELP = `Usage: node .opencode/skills/design-craft/scripts/capture.mjs [options]

Options:
  --base <url>        Site origin (default http://localhost:3000)
  --routes <list>     Comma-separated paths (default /)
  --widths <list>     Comma-separated viewport widths (default 360,768,1280,1440)
  --themes <list>     light,dark (default both)
  --out <dir>         Output directory (default OS temp/design-craft/<timestamp>)
  --selector <css>    Also screenshot the first matching element (e.g. "section:has(#top-today-heading)")
  --wait <ms>         Extra settle delay after load (default 500)
  --channel <name>    Browser channel: chromium (default), chrome, msedge
  --strict            Exit 1 if any page reports an issue
  --help              Show this help`;

const DEFAULTS = {
  base: 'http://localhost:3000',
  routes: ['/'],
  widths: [360, 768, 1280, 1440],
  themes: ['light', 'dark'],
  out: resolve(tmpdir(), 'design-craft', new Date().toISOString().replace(/[:.]/g, '-')),
  selector: '',
  wait: 500,
  strict: false,
  channel: '',
  help: false,
};

const splitList = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

function applyOption(options, arg, value) {
  switch (arg) {
    case '--base':
      options.base = value;
      break;
    case '--routes':
      options.routes = splitList(value);
      break;
    case '--widths':
      options.widths = splitList(value)
        .map(Number)
        .filter((n) => Number.isFinite(n) && n > 0);
      break;
    case '--themes':
      options.themes = splitList(value).filter((t) => t === 'light' || t === 'dark');
      break;
    case '--out':
      options.out = resolve(value);
      break;
    case '--selector':
      options.selector = value;
      break;
    case '--wait':
      options.wait = Math.max(0, Number(value) || 0);
      break;
    case '--channel':
      options.channel = value;
      break;
    default:
      throw new Error(`Unknown option: ${arg}`);
  }
}

function parseArgs(argv) {
  const options = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--strict') {
      options.strict = true;
    } else {
      const value = argv[i + 1];
      if (!value) throw new Error(`Missing value for ${arg}`);
      applyOption(options, arg, value);
      i += 1;
    }
  }
  return options;
}

function slugFor(route) {
  const cleaned = route
    .replace(/^https?:\/\//, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-');
  return (cleaned || 'home').slice(0, 60);
}

async function collectLayoutAudit(page, theme) {
  return page.evaluate((expectedTheme) => {
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((el) => Number(el.tagName[1]));
    let skippedHeadingLevels = 0;
    for (let i = 1; i < headings.length; i += 1) {
      if (headings[i] - headings[i - 1] > 1) skippedHeadingLevels += 1;
    }
    const missingAlt = [...document.querySelectorAll('img')].filter((img) => !img.hasAttribute('alt'));
    const doc = document.documentElement;
    return {
      theme: doc.getAttribute('data-theme'),
      themeMatches: doc.getAttribute('data-theme') === expectedTheme,
      title: document.title,
      overflowX: doc.scrollWidth > window.innerWidth + 1,
      scrollWidth: doc.scrollWidth,
      innerWidth: window.innerWidth,
      h1Count: headings.filter((n) => n === 1).length,
      skippedHeadingLevels,
      imagesMissingAlt: missingAlt.length,
    };
  }, theme);
}

async function collectControlAudit(page) {
  return page.evaluate(() => {
    const named = (el) =>
      Boolean(
        el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          el.getAttribute('title'),
      );
    const labelled = (el) => {
      if (named(el)) return true;
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
        if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return true;
        return Boolean(el.closest('label'));
      }
      return Boolean(el.textContent && el.textContent.trim());
    };
    const controls = [
      ...document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea'),
    ];
    return controls
      .filter((el) => !labelled(el))
      .slice(0, 10)
      .map((el) => (el.id ? `${el.tagName.toLowerCase()}#${el.id}` : el.tagName.toLowerCase()));
  });
}

async function collectAudit(page, theme) {
  const [layout, unnamedControls] = await Promise.all([
    collectLayoutAudit(page, theme),
    collectControlAudit(page),
  ]);
  return { ...layout, unnamedControls };
}

async function launchBrowser(channel) {
  const attempts = channel
    ? [{ channel }]
    : [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  let lastError;
  for (const attempt of attempts) {
    try { return await chromium.launch({ headless: true, ...attempt }); } catch (error) { lastError = error; }
  }
  throw lastError;
}

function findIssues(audit) {
  const issues = [];
  if (audit.overflowX) {
    issues.push(`horizontal overflow (${audit.scrollWidth}px > ${audit.innerWidth}px)`);
  }
  if (!audit.themeMatches) issues.push(`theme is "${audit.theme}"`);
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

function attachDiagnostics(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && errors.push(`console: ${message.text()}`));
  return errors;
}

async function captureRoute(browser, options, route, theme, width) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: theme,
  });
  await context.addInitScript((value) => {
    try {
      localStorage.setItem('theme', value);
    } catch {
      // Opaque origin before navigation.
    }
  }, theme);
  const page = await context.newPage();
  const consoleErrors = attachDiagnostics(page);
  const url = new URL(route, options.base).toString();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(() => document.fonts?.ready);
    await page.waitForTimeout(options.wait);
    await page.addStyleTag({ content: 'script[data-nextjs-dev-overlay="true"]{display:none!important}' });
    const audit = await collectAudit(page, theme);
    const issues = findIssues(audit);
    if (consoleErrors.length > 0) {
      issues.push(...consoleErrors.map((error) => `console error: ${error}`));
    }
    const slug = slugFor(route);
    const screenshot = join(options.out, `${slug}-${theme}-${width}.png`);
    await page.screenshot({ path: screenshot, fullPage: true });
    let section = null;
    if (options.selector) {
      const count = await page.locator(options.selector).count();
      if (count > 0) {
        section = join(options.out, `${slug}-${theme}-${width}-section.png`);
        await page.locator(options.selector).first().screenshot({ path: section });
      } else {
        issues.push(`selector not found: ${options.selector}`);
      }
    }
    return { url, route, theme, width, screenshot, section, audit, issues };
  } catch (error) {
    return { url, route, theme, width, error: error.message, issues: [`capture failed: ${error.message}`] };
  } finally {
    await context.close();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(HELP);
    return;
  }
  if (options.routes.length === 0 || options.widths.length === 0 || options.themes.length === 0) {
    throw new Error('routes, widths and themes must each contain at least one value.');
  }
  mkdirSync(options.out, { recursive: true });
  const browser = await launchBrowser(options.channel);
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
  if (options.strict && failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
