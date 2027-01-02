#!/usr/bin/env node
// Flag hardcoded colours outside the token file and seed payloads.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `Usage: node <skill-dir>/scripts/check-tokens.mjs [options]

Flags hardcoded hex/rgb/hsl/hwb/lab/lch/oklab/oklch colours outside the token file.

Options:
  --src <dir>       Source directory to scan (default src)
  --tokens <path>   Token file to exclude, relative to cwd (default src/styles/tokens.css)
  --ignore <list>   Comma-separated path prefixes to exclude (default src/db/seed/)
  --ext <list>      Comma-separated extensions to scan (default .ts,.tsx,.js,.jsx,.mjs,.cjs,.css,.scss,.sass,.less,.vue,.svelte)
  --help            Show this help`;

const DEFAULTS = {
  src: 'src',
  tokens: 'src/styles/tokens.css',
  ignore: ['src/db/seed/'],
  extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.scss', '.sass', '.less', '.vue', '.svelte'],
  help: false,
};

const IGNORED_DIRS = new Set(['node_modules', '.next', '.git', 'coverage', 'dist', 'build', '.svelte-kit']);
const HEX_COLOR = /(?<![\w-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\s*\(/gi;

export function parseArgs(argv) {
  const options = { ...DEFAULTS, ignore: [...DEFAULTS.ignore], extensions: [...DEFAULTS.extensions] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      switch (arg) {
        case '--src':
          options.src = value;
          break;
        case '--tokens':
          options.tokens = value;
          break;
        case '--ignore':
          options.ignore = value.split(',').map((s) => s.trim()).filter(Boolean);
          break;
        case '--ext':
          options.extensions = value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).map((s) => (s.startsWith('.') ? s : `.${s}`));
          break;
        default:
          throw new Error(`Unknown option: ${arg}`);
      }
      i += 1;
    }
  }
  return options;
}

function normalize(path) {
  return path.replaceAll('\\', '/');
}

export function isExcluded(relativePath, options) {
  const path = normalize(relativePath);
  const tokens = normalize(options.tokens.replace(/^\.\//, ''));
  return path === tokens || options.ignore.some((prefix) => path.startsWith(normalize(prefix)));
}

export function collectFiles(dir, extensions, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, extensions, files);
    else if (entry.isSymbolicLink()) {
      try {
        if (statSync(full).isFile() && extensions.has(extname(entry.name))) files.push(full);
      } catch {
        // Skip broken symlinks.
      }
    } else if (extensions.has(extname(entry.name))) files.push(full);
  }
  return files;
}

// Blank out // and /* */ comments while preserving line numbers and string literals.
export function stripComments(source) {
  let out = '';
  let i = 0;
  let quote = null;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < source.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    // Ignore URL schemes such as https:// when detecting line comments.
    if (ch === '/' && next === '/' && source[i - 1] !== ':') {
      while (i < source.length && source[i] !== '\n') {
        out += ' ';
        i += 1;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      if (i < source.length) {
        out += '  ';
        i += 2;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

// Hex values used as href="#abc123" or SVG url(#abc123) are fragment IDs, not colours.
function isFragmentReference(line, index) {
  const before = line.slice(Math.max(0, index - 16), index);
  return /(?:href\s*=\s*["']?|url\(\s*["']?|id\s*=\s*["']?)$/i.test(before);
}

export function findColorMatches(line) {
  const matches = [];
  for (const match of line.matchAll(HEX_COLOR)) {
    if (!isFragmentReference(line, match.index)) matches.push(match[0]);
  }
  for (const match of line.matchAll(COLOR_FUNCTION)) matches.push(match[0]);
  return matches;
}

export function scanSource(source, filePath, tokensPath) {
  const violations = [];
  const cleaned = stripComments(source);
  cleaned.split(/\r?\n/).forEach((line, index) => {
    for (const color of findColorMatches(line)) {
      violations.push(
        `${filePath}:${index + 1} hardcoded colour "${color}" — use a token from ${tokensPath}`,
      );
    }
  });
  return violations;
}

export function main(argv = process.argv.slice(2), root = process.cwd()) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  const srcDir = resolve(root, options.src);
  if (!existsSync(srcDir) || !statSync(srcDir).isDirectory()) {
    console.error(`Source directory not found: ${options.src} — pass --src <dir> for this project.`);
    return 1;
  }
  const extensions = new Set(options.extensions);
  const files = collectFiles(srcDir, extensions).filter(
    (file) => !isExcluded(relative(root, file), options),
  );
  const violations = [];
  for (const file of files) {
    const line = relative(root, file);
    violations.push(...scanSource(readFileSync(file, 'utf8'), line, options.tokens));
  }
  if (violations.length > 0) {
    console.error(`Hardcoded colour violations (${violations.length}):`);
    for (const violation of violations) console.error(`  ${violation}`);
    return 1;
  }
  console.log(`Token check passed: ${files.length} files scanned, 0 hardcoded colours.`);
  return 0;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const code = main();
    if (code) process.exitCode = code;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
