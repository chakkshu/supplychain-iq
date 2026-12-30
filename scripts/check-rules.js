// Fails if source files use browser storage or hardcode hex colors outside src/theme/tokens.js.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const IGNORED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git']);
const CODE_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.css', '.html', '.json']);
const ALLOWED_HEX_FILE = join(ROOT, 'src', 'theme', 'tokens.js');
const SELF = join(ROOT, 'scripts', 'check-rules.js');

const STORAGE_PATTERN = /\b(?:localStorage|sessionStorage)\b/g;
const HEX_COLOR_PATTERN = /(?<![\w-])#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;

function collectFiles(directory) {
  const matches = [];
  readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
    if (IGNORED_DIRS.has(entry.name)) return;
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      matches.push(...collectFiles(fullPath));
    } else if (CODE_EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf('.')))) {
      matches.push(fullPath);
    }
  });
  return matches;
}

const violations = [];
collectFiles(ROOT).forEach((filePath) => {
  if (filePath === SELF) return;
  const text = readFileSync(filePath, 'utf8');
  const displayPath = relative(ROOT, filePath).split(sep).join('/');

  if (STORAGE_PATTERN.test(text)) {
    violations.push(`${displayPath}: browser storage is forbidden (use React context)`);
    STORAGE_PATTERN.lastIndex = 0;
  }
  if (filePath !== ALLOWED_HEX_FILE && HEX_COLOR_PATTERN.test(text)) {
    violations.push(`${displayPath}: hardcoded hex color (define in src/theme/tokens.js)`);
    HEX_COLOR_PATTERN.lastIndex = 0;
  }
});

if (violations.length > 0) {
  console.error('Rule check failed:\n' + violations.map((line) => `  - ${line}`).join('\n'));
  process.exit(1);
}

console.log('Rule check passed: no browser storage or hardcoded hex colors outside src/theme/tokens.js');
