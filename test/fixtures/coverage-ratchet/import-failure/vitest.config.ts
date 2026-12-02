// The fixture for `on-import-failure` in ci.yml. The import names a package
// that is not installed, so the action cannot load this config and reads it as
// text. The text has a floor of 90% for lines, and the summary beside it
// measures 90.5%. The floor of the glob is not read as text.
import { defineConfig } from 'not-installed';

export default defineConfig({
  test: { coverage: { thresholds: { 'src/**': { lines: 90 }, lines: 90 } } },
});
