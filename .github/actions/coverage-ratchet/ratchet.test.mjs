import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import {
  globThresholdsInText,
  loadThresholds,
  measure,
  onImportFailureError,
  problems,
  report,
  thresholdsFromConfig,
  thresholdsFromText,
} from './ratchet.mjs';

const entry = (covered, total) =>
  Object.fromEntries(['statements', 'branches', 'functions', 'lines'].map((m) => [m, { covered, total, pct: (100 * covered) / total }]));

const root = '/repo';
const summary = {
  total: entry(90, 100),
  [`${root}/src/engine/a.ts`]: entry(50, 50),
  [`${root}/src/ui/b.ts`]: entry(40, 50),
};

describe('measure', () => {
  it('sums covered over total across the selected files, skipping the total row', () => {
    assert.equal(measure(summary).lines, 90);
    assert.equal(measure(summary, (f) => f.includes('/engine/')).lines, 100);
    assert.equal(measure(summary, (f) => f.includes('/ui/')).lines, 80);
  });

  it('is null when nothing is selected', () => {
    assert.equal(measure(summary, () => false).lines, null);
  });
});

describe('problems', () => {
  it('passes a floor within the slack of its measurement', () => {
    assert.deepEqual(problems({ statements: 90, branches: 89, functions: 90, lines: 90 }, summary, { root }), []);
  });

  it('reports a floor more than slack under the measurement, with the floor to write', () => {
    const [p] = problems({ statements: 90, branches: 90, functions: 90, lines: 85 }, summary, { root });
    assert.equal(p.kind, 'stale');
    assert.equal(p.metric, 'lines');
    assert.equal(p.raise, 90);
  });

  it('reports a floor above the measurement', () => {
    const found = problems({ lines: 95 }, summary, { root });
    assert.equal(found[0].kind, 'under');
  });

  it('checks per-glob thresholds against the files the glob matches, relative to the root', () => {
    const found = problems({ lines: 90, 'src/engine/**': { lines: 100 }, 'src/ui/**': { lines: 70 } }, summary, { root });
    assert.deepEqual(
      found.map((p) => [p.scope, p.kind]),
      [['src/ui/**', 'stale']],
    );
  });

  it('reports a glob that matches nothing instead of passing it', () => {
    const [p] = problems({ 'src/nowhere/**': { lines: 50 } }, summary, { root });
    assert.equal(p.kind, 'empty');
  });

  it('ignores vitest options that are not floors', () => {
    assert.deepEqual(problems({ autoUpdate: true, perFile: false, lines: 90 }, summary, { root }), []);
  });

  it('honours a wider slack', () => {
    assert.deepEqual(problems({ lines: 87 }, summary, { root, slack: 3 }), []);
    assert.equal(problems({ lines: 87 }, summary, { root, slack: 1 }).length, 1);
  });
});

describe('report', () => {
  it('exits 0 with a table when every floor is current', () => {
    const { code, lines } = report({ lines: 90 }, summary, { root });
    assert.equal(code, 0);
    assert.match(lines.join('\n'), /lines\s+measured\s+90\.00%\s+floor 90%/);
  });

  it('exits 1 with an annotation per problem and the block to paste', () => {
    const { code, lines } = report({ statements: 85, lines: 85 }, summary, { root });
    assert.equal(code, 1);
    assert.equal(lines.filter((l) => l.startsWith('::error::')).length, 2);
    assert.ok(lines.includes('        statements: 90,'));
    assert.ok(lines.includes('        lines: 90,'));
  });
});

describe('thresholdsFromText', () => {
  it('reads the top-level numbers of the first thresholds block', () => {
    const source = `export default defineConfig({ test: { coverage: { thresholds: {\n statements: 92, // measured\n branches: 86,\n functions: 91,\n lines: 94,\n } } } });`;
    assert.deepEqual(thresholdsFromText(source), { statements: 92, branches: 86, functions: 91, lines: 94 });
  });

  it('throws when there is no block', () => {
    assert.throws(() => thresholdsFromText('export default {}'), /No `thresholds/);
  });

  // Pins the reading of the text fallback on purpose: a glob entry before the
  // floors ends the block at its `}`, so the numbers of the glob entry are read
  // as global floors. A fix changes verdicts, so it needs a major version
  // (https://github.com/Bimmiest/shared-workflows/issues/132).
  it('reads the numbers of a glob entry that comes before the floors, and stops at its brace', () => {
    const source = `thresholds: {\n 'src/a/**': { lines: 100, branches: 99 },\n statements: 92,\n lines: 94,\n }`;
    assert.deepEqual(thresholdsFromText(source), { lines: 100, branches: 99 });
  });

  it('does not count a brace in a string or a comment, when it names globs', () => {
    const source = String.raw`thresholds: { // it's }
  'src/{a,b}/**': { lines: 100, /* } */ branches: 99 }, // don't
  "it\"s/**": { lines: 1 },
  lines: 94, /* a } here */
}`;
    assert.deepEqual(globThresholdsInText(source), ['src/{a,b}/**', String.raw`it\"s/**`]);
  });

  it('ends a comment that has no end at the end of the text, when it names globs', () => {
    assert.deepEqual(globThresholdsInText('thresholds: { lines: 90 /* open'), []);
    assert.deepEqual(globThresholdsInText('thresholds: { lines: 90 // open'), []);
  });
});

describe('globThresholdsInText', () => {
  it('names each nested object of the thresholds block', () => {
    const source = "thresholds: { lines: 90, 'src/a/**': { lines: 100 }, perFile: { x: 1 }, [key]: { lines: 1 } }";
    assert.deepEqual(globThresholdsInText(source), ['src/a/**', 'perFile', '(unnamed)']);
  });

  it('is empty when the block has only numbers', () => {
    assert.deepEqual(globThresholdsInText('thresholds: { lines: 90 }'), []);
  });
});

describe('onImportFailureError', () => {
  it('accepts text and fail', () => {
    assert.equal(onImportFailureError('text'), null);
    assert.equal(onImportFailureError('fail'), null);
  });

  it('refuses any other value with an ::error:: line that names the values', () => {
    assert.match(onImportFailureError('warn'), /^::error::--on-import-failure must be one of "text", "fail", not "warn"\.$/);
    assert.match(onImportFailureError(''), /not ""/);
  });
});

describe('thresholdsFromConfig', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ratchet-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it('imports a default-export object', async () => {
    const file = path.join(dir, 'object.config.mjs');
    writeFileSync(file, 'export default { test: { coverage: { thresholds: { lines: 80, "src/**": { lines: 90 } } } } };');
    assert.deepEqual(await thresholdsFromConfig(file), { lines: 80, 'src/**': { lines: 90 } });
  });

  it('calls a default-export function', async () => {
    const file = path.join(dir, 'function.config.mjs');
    writeFileSync(file, 'export default () => ({ test: { coverage: { thresholds: { lines: 70 } } } });');
    assert.deepEqual(await thresholdsFromConfig(file), { lines: 70 });
  });

  it('strips types from a .ts config', async () => {
    const file = path.join(dir, 'typed.config.ts');
    writeFileSync(file, 'const floor: number = 75;\nexport default { test: { coverage: { thresholds: { lines: floor } } } };');
    assert.deepEqual(await thresholdsFromConfig(file), { lines: 75 });
  });

  it('refuses a config with no thresholds', async () => {
    const file = path.join(dir, 'none.config.mjs');
    writeFileSync(file, 'export default { test: {} };');
    await assert.rejects(() => thresholdsFromConfig(file), /declares no test.coverage.thresholds/);
  });
});

describe('loadThresholds', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'ratchet-load-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  const config = (name, text) => {
    const file = path.join(dir, name);
    writeFileSync(file, text);
    return file;
  };
  // The import of a package that is not installed makes the module fail to load.
  const broken = (name, thresholds) =>
    config(name, `import x from 'not-installed-package';\nexport default { test: { coverage: { thresholds: ${thresholds} } }, x };\n`);

  it('imports a config that loads, with no annotation', async () => {
    const file = config('loads.config.mjs', 'export default { test: { coverage: { thresholds: { lines: 80 } } } };');
    assert.deepEqual(await loadThresholds({ config: file }), { thresholds: { lines: 80 }, lines: [], code: 0 });
  });

  it('reads the text with a notice when the import fails, by default', async () => {
    const file = broken('text.config.mjs', '{ lines: 80 }');
    const { thresholds, lines, code } = await loadThresholds({ config: file });
    assert.deepEqual(thresholds, { lines: 80 });
    assert.equal(code, 0);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^::notice::Could not import .*text\.config\.mjs \(.*not-installed-package.*\); reading its top-level thresholds as text instead\.$/);
  });

  it('names the per-glob thresholds that the text fallback does not read', async () => {
    const file = broken('globs.config.mjs', "{ lines: 80, 'src/a/**': { lines: 100 }, 'src/b/**': { lines: 90 } }");
    const { lines, code } = await loadThresholds({ config: file, onImportFailure: 'text' });
    assert.equal(code, 0);
    assert.match(lines[0], /per-glob thresholds, which it does not read, so these floors are not checked: src\/a\/\*\*, src\/b\/\*\*\.$/);
  });

  it('fails with the import error when on-import-failure is fail', async () => {
    const file = broken('fail.config.mjs', '{ lines: 80 }');
    const { thresholds, lines, code } = await loadThresholds({ config: file, onImportFailure: 'fail' });
    assert.equal(thresholds, null);
    assert.equal(code, 1);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^::error::Could not import .*fail\.config\.mjs \(.*not-installed-package.*\), and on-import-failure is "fail"\./);
  });

  it('fails on a config with no thresholds block under fail, and under text', async () => {
    const file = config('none.config.mjs', "import x from 'not-installed-package';\nexport default {};");
    assert.equal((await loadThresholds({ config: file, onImportFailure: 'fail' })).code, 1);
    await assert.rejects(() => loadThresholds({ config: file }), /No `thresholds/);
  });

  it('does not import the config when parse is text, and names the globs it skips', async () => {
    const plain = broken('parse-plain.config.mjs', '{ lines: 80 }');
    assert.deepEqual(await loadThresholds({ config: plain, parse: 'text', onImportFailure: 'fail' }), {
      thresholds: { lines: 80 },
      lines: [],
      code: 0,
    });
    const withGlob = broken('parse-glob.config.mjs', "{ lines: 80, 'src/**': { lines: 90 } }");
    const { lines } = await loadThresholds({ config: withGlob, parse: 'text' });
    assert.match(lines[0], /^::notice::Reading .*parse-glob\.config\.mjs as text\. .*src\/\*\*\.$/);
  });

  it('gives the text of a value that is not an Error', async () => {
    const file = config('throws.config.mjs', 'throw "plain string";');
    const { lines } = await loadThresholds({ config: file, onImportFailure: 'fail' });
    assert.match(lines[0], /\(plain string\)/);
  });
});
