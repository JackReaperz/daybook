import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const MAX_TS_LINES = 600;
const EM_DASH = '\u2014';

const SCAN_DIRS = ['src', 'public', 'scripts', '.agents'];
const SCAN_ROOT_FILES = ['index.html', 'README.md', 'CHANGELOG.md', 'vite.config.ts'];
const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.html', '.md', '.json', '.svg']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', 'coverage']);

// Valid Malaysian NRIC state/place-of-birth codes (01-16, 21-59, 60-99 subset used by JPN)
const NRIC_RE = /\b(\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])-?(0[1-9]|1[0-6]|2[1-9]|[3-5]\d|6[0-8]|7[12456789]|8[2-9]|9[0-389])-?\d{4}\b/g;

// Malaysian mobile numbers (010-019, +6010-6019). Blocks real personal numbers in repo.
const MY_MOBILE_RE = /(?<!\d)(?:\+?60|0)1[0-9][-\s]?\d{3,4}[-\s]?\d{4}(?!\d)/g;

// Non-@example.com email addresses
const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;

// Forbidden fake-generator identifiers
const FAKE_PATTERNS = [/\bDEMO_NAMES\b/, /\bmakeDemoLeads\b/];

const violations = [];

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (TEXT_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
}

function isValidCalendarDate(yy, mm, dd) {
  const month = Number(mm);
  const day = Number(dd);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const maxDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day <= maxDays && /^\d{2}$/.test(yy);
}

function collectFiles() {
  const files = [];
  for (const dir of SCAN_DIRS) {
    walk(path.join(ROOT, dir), files);
  }
  for (const file of SCAN_ROOT_FILES) {
    const full = path.join(ROOT, file);
    if (fs.existsSync(full)) files.push(full);
  }
  return files;
}

const files = collectFiles();

for (const filePath of files) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  // 1. Line count limit for src/**/*.ts
  if (rel.startsWith('src/') && rel.endsWith('.ts') && lines.length > MAX_TS_LINES) {
    violations.push(`[LINE LIMIT] ${rel}: ${lines.length} lines (max ${MAX_TS_LINES})`);
  }

  // Skip self for regex literal definitions
  const isSelf = rel === 'scripts/hygiene-check.mjs';

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;

    // 2. Zero em dashes
    if (line.includes(EM_DASH)) {
      violations.push(`[EM DASH] ${rel}:${lineNo} contains forbidden em dash`);
    }

    if (isSelf) return;

    // 3. PDPA: Malaysian NRIC
    for (const match of line.matchAll(NRIC_RE)) {
      const [, yy, mm, dd] = match;
      if (isValidCalendarDate(yy, mm, dd)) {
        violations.push(`[PDPA NRIC] ${rel}:${lineNo} contains possible Malaysian NRIC (${match[0]})`);
      }
    }

    // 4. PDPA: Real personal Malaysian mobile numbers
    // Allow synthetic 010-000 0000 / 011-0000 0000 / 012-000 0000 test fixtures in __tests__ only
    for (const match of line.matchAll(MY_MOBILE_RE)) {
      const digits = match[0].replace(/\D/g, '');
      const isZeroPlaceholder = /(?:0000000|1234567)$/.test(digits);
      if (!(rel.includes('__tests__') && isZeroPlaceholder)) {
        violations.push(`[PDPA PHONE] ${rel}:${lineNo} contains Malaysian mobile number (${match[0]})`);
      }
    }

    // 5. PDPA: Non-@example.com emails
    for (const match of line.matchAll(EMAIL_RE)) {
      const domain = match[1].toLowerCase();
      if (domain !== 'example.com') {
        violations.push(`[PDPA EMAIL] ${rel}:${lineNo} contains non-@example.com email (${match[0]})`);
      }
    }

    // 6. Zero fake demo generators
    for (const pattern of FAKE_PATTERNS) {
      if (pattern.test(line)) {
        violations.push(`[FAKE FEATURE] ${rel}:${lineNo} matches forbidden pattern ${pattern}`);
      }
    }
  });
}

if (violations.length > 0) {
  console.error(`\nHygiene check FAILED with ${violations.length} violation(s):\n`);
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  console.error('');
  process.exit(1);
}

console.log(`Hygiene check PASSED (${files.length} files scanned, 0 violations).`);
