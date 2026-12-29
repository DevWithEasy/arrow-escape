import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Lint.
 *
 * There is no ESLint dependency, and adding one for a codebase this size buys
 * less than it costs. What the project actually needs from a linter is a small
 * set of rules that catch the mistakes that have bitten it: a stray
 * `console.log` in production code, a hard-coded endpoint, a `debugger`
 * statement, an unparseable file, a missing trailing newline.
 *
 * Every rule here is cheap, deterministic and explained in the message it
 * prints.
 */

const root = fileURLToPath(new URL('../', import.meta.url));
const read = relative => readFileSync(`${root}${relative}`, 'utf8');

function walk(dir, extensions) {
  const found = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const full = `${dir}/${entry}`;
    if (statSync(full).isDirectory()) found.push(...walk(full, extensions));
    else if (extensions.some(ext => entry.endsWith(ext))) found.push(full);
  }
  return found;
}

// ------------------------------------------------------------------- syntax

// Every JavaScript file must parse. `node --check` is the same parser the
// runtime uses, so this catches a broken edit before CI spends a minute on it.
const jsFiles = [
  ...walk(`${root}src`, ['.js']),
  ...walk(`${root}scripts`, ['.mjs']),
  ...walk(`${root}e2e`, ['.js']),
  `${root}vite.config.js`,
  `${root}playwright.config.js`,
  `${root}postcss.config.js`,
  `${root}tailwind.config.js`,
];
assert.ok(jsFiles.length > 40, `expected the full source tree to be linted, found ${jsFiles.length} files`);
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    assert.fail(`syntax error in ${file.replace(root, '')}:\n${error.stderr?.toString() || error.message}`);
  }
}

// ---------------------------------------------------------------- console

// `console.error` is legitimate (the error boundary logs a caught error, and
// the generator logs a fallback). `console.log` is debugging residue.
for (const file of jsFiles.filter(f => f.includes('/src/'))) {
  const source = read(file.replace(root, ''));
  const relative = file.replace(root, '');
  assert.doesNotMatch(
    source,
    /^\s*console\.log\(/m,
    `${relative} contains a console.log - use console.error for real errors, or remove it`,
  );
  assert.doesNotMatch(source, /\bdebugger\s*;?/, `${relative} contains a debugger statement`);
}

// ----------------------------------------------------------------- network

// The app is offline-first. A hard-coded endpoint would silently break that.
// The SVG namespace and schema.org are identifiers, not resources: nothing is
// fetched from them. Every other URL in src/ would be a network dependency.
const URL_ALLOWLIST = [
  /^https?:\/\/www\.w3\.org\//,
  /^https?:\/\/schema\.org\//,
];
for (const file of jsFiles.filter(f => f.includes('/src/'))) {
  const source = read(file.replace(root, ''));
  const relative = file.replace(root, '');
  const urls = source.match(/https?:\/\/[^\s"'`)]+/g) || [];
  for (const url of urls) {
    assert.ok(
      URL_ALLOWLIST.some(allow => allow.test(url)),
      `${relative} hard-codes ${url} - the app must not depend on a network resource`,
    );
  }
  assert.doesNotMatch(source, /\beval\s*\(/, `${relative} uses eval`);
  assert.doesNotMatch(source, /new Function\s*\(/, `${relative} uses new Function`);
}

// --------------------------------------------------------------- leftovers

for (const file of jsFiles.filter(f => f.includes('/src/'))) {
  const source = read(file.replace(root, ''));
  const relative = file.replace(root, '');
  assert.doesNotMatch(
    source,
    /\b(TODO|FIXME|XXX|HACK)\b/,
    `${relative} contains a TODO/FIXME marker - resolve it or track it in the roadmap`,
  );
}

// ------------------------------------------------------------- file hygiene

for (const file of jsFiles) {
  const source = readFileSync(file, 'utf8');
  const relative = file.replace(root, '');
  assert.ok(source.length > 0, `${relative} is empty`);
  assert.ok(source.endsWith('\n'), `${relative} must end with a newline`);
  assert.doesNotMatch(source, /\r\n/, `${relative} must use LF line endings`);
  // Trailing whitespace causes noisy diffs.
  const trailing = source.split('\n').findIndex(line => /[ \t]+$/.test(line));
  assert.equal(trailing, -1, `${relative} has trailing whitespace on line ${trailing + 1}`);
}

// ------------------------------------------------------------- import graph

// `src/` must not import from `scripts/`, `e2e/` or `dist/`: the shipped
// bundle has to be self-contained.
for (const file of jsFiles.filter(f => f.includes('/src/'))) {
  const source = read(file.replace(root, ''));
  const relative = file.replace(root, '');
  assert.doesNotMatch(source, /from\s+['"][^'"]*(scripts|e2e|dist)\//, `${relative} imports from outside src/`);
}

// --------------------------------------------------------------- i18n guard

// Any user-visible JSX text must go through t(). A literal string in a JSX
// text node is a string that will never be translated.
const components = readdirSync(`${root}src/components`).filter(name => name.endsWith('.jsx'));
for (const name of components) {
  const source = read(`src/components/${name}`);
  // Match JSX text nodes that start with a capital letter followed by more
  // letters - i.e. a real word, not an entity or an interpolation.
  const literal = source.match(/>\s*([A-Z][a-z]{3,}[^<{}\n]*)</g) || [];
  for (const match of literal) {
    assert.fail(
      `${name} has a literal JSX text node "${match}" - route it through t(locale, key)`,
    );
  }
}

// ------------------------------------------------------------ test hygiene

// `assert.equal` on two DOM nodes builds its failure message with
// `util.inspect`, which walks the whole jsdom tree. On this project that has
// already cost one debugging session: the failure was real, but the message
// construction exhausted memory and the suite died with SIGKILL instead of
// reporting the assertion. DOM identity is asserted as a boolean.
for (const file of walk(`${root}scripts`, ['.mjs'])) {
  const relative = file.replace(root, '');
  const source = readFileSync(file, 'utf8');
  assert.doesNotMatch(
    source,
    // Only the bare node is dangerous; `document.activeElement?.getAttribute(...)`
    // compares a string and is safe.
    /assert\.(equal|notEqual|deepEqual|deepStrictEqual)\(\s*document\.activeElement\s*,/,
    `${relative} compares document.activeElement with assert.equal - use a boolean assertion so a failure cannot OOM the suite`,
  );
}

// ------------------------------------------------------------- config sanity

const pkg = JSON.parse(read('package.json'));
assert.equal(pkg.type, 'module', 'the package must be ESM');
assert.ok(pkg.scripts.test.includes('verify-release.mjs'), 'the test script must include the release regression');
assert.ok(pkg.scripts.build.includes('build:legal'), 'the build must regenerate the legal pages');
assert.equal(pkg.license, 'ISC', 'package.json licence must match LICENSE');

const vite = read('vite.config.js');
assert.match(vite, /cleanupOutdatedCaches:\s*true/, 'the service worker must clean outdated caches');
assert.match(vite, /registerType:\s*'autoUpdate'/, 'the service worker must auto-update');

console.log(`Linted ${jsFiles.length} JavaScript files, ${components.length} components and the build configuration.`);
