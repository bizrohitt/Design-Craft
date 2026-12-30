#!/usr/bin/env node
// Flag hardcoded colours outside tokens.css and seed payloads.
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.css']);
const IGNORED_DIRS = new Set(['node_modules', '.next', '.git', 'coverage']);
const COLOR_PATTERN = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\blch\(/g;

function isExcluded(relativePath) {
  const normalized = relativePath.replaceAll('\\', '/');
  return (
    normalized === 'src/styles/tokens.css' || normalized.startsWith('src/db/seed/')
  );
}

function collectFiles(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, files);
    else if (EXTENSIONS.has(extname(entry.name))) files.push(full);
  }
  return files;
}

function isCommentLine(line) {
  const trimmed = line.trim();
  return trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*');
}

const files = collectFiles(SRC).filter(
  (file) => !isExcluded(relative(ROOT, file)),
);
const violations = [];
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (isCommentLine(line)) return;
    for (const match of line.matchAll(COLOR_PATTERN)) {
      violations.push(
        `${relative(ROOT, file)}:${index + 1} hardcoded colour "${match[0]}" — use a token from src/styles/tokens.css`,
      );
    }
  });
}

if (violations.length > 0) {
  console.error(`Hardcoded colour violations (${violations.length}):`);
  for (const violation of violations) console.error(`  ${violation}`);
  process.exit(1);
}

console.log(`Token check passed: ${files.length} files scanned, 0 hardcoded colours.`);
