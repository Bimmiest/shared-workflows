# Changelog

The changes to the shared workflows and actions, newest first. Each entry
says what a consumer gets when it bumps its pin.

---

## Unreleased

## 3.1.0 — 2026-12-23

### Added

- **`docs-check` has the setting `adrCitations`**
  ([#145](https://github.com/Bimmiest/shared-workflows/issues/145)). It
  finds an `ADR NNNN` that is not a record of the repository and does not say
  whose record it is, in code and configuration too. List the repositories
  that you cite in `sources`. List in `refused` a source that your readers
  cannot open. With no `adrCitations`, nothing changes: a minor version.

## 3.0.0 — 2026-12-22

### Changed

- **Breaking: `licence-check` reads the `devOptional` packages**
  ([#138](https://github.com/Bimmiest/shared-workflows/issues/138)). npm marks
  a package `devOptional` when a dev dependency and an optional dependency
  both need it, and `npm ci --omit=dev` installs it. The check skipped it.
  Before you bump the pin, run the check. If it fails, add the licence or the
  package to `.licence-allowlist.json`, or replace the dependency.
- **`dependabot-review` asks `claude-opus-5-6`**
  ([#142](https://github.com/Bimmiest/shared-workflows/issues/142)). The price
  is the same. The model needs an Anthropic organization with 30-day data
  retention. With zero data retention, set `model: claude-opus-5-5`. A reply
  that does not match the verdict schema now fails with a message that says so.

### Added

- **`coverage-ratchet` has the input `on-import-failure`**
  ([#128](https://github.com/Bimmiest/shared-workflows/issues/128)). When the
  action cannot import the vitest config, it reads the top-level thresholds
  as text, and the text has none of the per-glob floors. With `fail`, the run
  now fails with an `::error::` that names the import error. The default is
  `text`, so no run changes its verdict: a minor version. Set `fail` in a
  repository with a floor for each glob. In `text` mode, the notice now names
  the per-glob floors that the text does not give.

## 2.0.1 — 2026-11-16

### Fixed

- **`pr-hygiene` no longer fails on a long pull request description**
  ([#120](https://github.com/Bimmiest/shared-workflows/issues/120)). The
  action passed the description as an environment string, and Linux refuses
  one over 128 KiB, so a Renovate pull request with long release notes
  failed with `argument list too long` before the check ran. The script now
  reads the description from the event file. No verdict changes: a patch
  version.

## 2.0.0 — 2026-11-14

**Breaking.** Two checks now fail on something that they passed before.
Before you bump the pin in a repository, do these two things there:

1. Add `.claude/settings.json`, from repo-template. `baseline-check` fails
   without it. If nobody runs Claude Code in the repository, add an entry to
   `.baseline-exceptions.json` instead.
2. Create each label that its issue forms and its workflows apply, and list
   the labels that no form names (for example `no-issue` and `no-changelog`)
   in `.repo-settings.json`. `repo-settings-check` fails for each missing
   label.

The sections "Changed" below give the detail. Each other change in this
release is a minor version and needs no action.

### Added

- **`security.yml` runs Semgrep, when asked**
  ([#60](https://github.com/Bimmiest/shared-workflows/issues/60)). A new
  input `semgrep` (default `false`) and an optional secret
  `SEMGREP_APP_TOKEN`. The job runs `semgrep ci` in the `semgrep/semgrep`
  image, pinned by digest, on the free plan of the Semgrep AppSec Platform.
  On a pull request it reports only the findings that the pull request adds.
  The job skips with a notice when the token is empty. With the default, no
  consumer changes behaviour. The job needs Docker on the runner. A new
  input with a default is a minor version.
- **`mutation.yml`**, a new reusable workflow
  ([#37](https://github.com/Bimmiest/shared-workflows/issues/37)). It runs
  Stryker by the rules of repo-template ADR 0004. On a pull request, it
  mutates the files in the `mutate` list of the Stryker config that the pull
  request changes, and the files in the list that its changed tests import.
  On each other event, it mutates the full list, in `shards` jobs, and a
  last job holds the combined score to `thresholds.break` and fails more
  than `slack` points above it. Each report is an artifact, also when the
  run fails. The caller gives `actions: read`, because the workflow checks
  out its scripts at the commit of the call
  ([ADR 0005](docs/adr/0005-the-mutation-workflow-takes-its-scripts-from-the-commit-of-its-call.md)).
  With `shards` above 1, the Stryker config must set `break` to `null` when
  `MUTATION_SHARD` is `1`. [consuming.md](docs/consuming.md#run-the-mutation-workflow)
  has the detail. A new workflow is a minor version.
- **`mutation-ratchet`**, a new action and command
  ([#37](https://github.com/Bimmiest/shared-workflows/issues/37)). It reads
  the Stryker JSON report and `thresholds.break` of the config, as text. It
  fails when the score is more than `slack` points above the floor, and
  gives the floor to write. It also fails below the floor. The default slack
  is 1 point. A new action is a minor version.

- **`tagRuleset` in the config of `repo-settings-check`**
  ([#41](https://github.com/Bimmiest/shared-workflows/issues/41)). Set it
  in `.repo-settings.json` to the pattern of the release tags, for example
  `"v*"`. The check then fails when no active tag ruleset on that pattern
  blocks updates and deletions, so a release tag cannot move with no
  failure. It reads each tag ruleset by id, with the token that it has now.
  Without the key, the check does not read the tag rulesets, and the
  verdict does not change: this is a new optional input, a minor version.

- **`upstream-release-check`**, a new action and command
  ([#39](https://github.com/Bimmiest/shared-workflows/issues/39)). It fails
  when a version that the repository pins in a file that Dependabot does not
  read is older than the newest release of its upstream on GitHub, and names
  the two versions. Give it the upstream, the file, a pattern for the pin
  and a pattern for the tags. It reads the releases API with `GITHUB_TOKEN`,
  skips drafts and prereleases, and compares versions as numbers with dots.
  It does not change the pin. Use `warn-only` on a pull request. A new action
  is a minor version.
- **`randomised-tests`**, a new action
  ([#40](https://github.com/Bimmiest/shared-workflows/issues/40)). It does
  what the `run:` block of the `randomised` job in the `ci.yml` of
  repo-template does. It runs the tests in an order that a seed shuffles,
  with the `TZ` and `LANG` of its inputs. It writes the seed and the command
  that runs the same order again to the log and the job summary. The default
  command is `npx vitest run`. It makes a seed, or takes one from `seed`,
  and gives it as the `seed` output. `command` runs with no shell, so a seed
  or a command cannot run as shell code. The job stays in the caller. A new
  action is a minor version.

### Changed

- **Breaking: `repo-settings-check` fails when a label that the repository
  uses does not exist** ([#72](https://github.com/Bimmiest/shared-workflows/issues/72)).
  A missing label makes no error: an issue form files its issue without it,
  and nobody can give a pull request `no-issue` or `no-changelog`. The check
  reads the `labels:` of each issue form in `.github/ISSUE_TEMPLATE/`, and a
  new `labels` list in `.repo-settings.json` for the labels that no form
  names, for example `["no-issue", "no-changelog"]`. It lists the labels of
  the repository, each page, and fails for each one that is not there, with
  the file that asks for it. It compares the names only, without regard to
  case. Create each label that it names, with the commands in repo-template
  `docs/repository-settings.md`. On a private repository, give the token
  "Issues: read" too. The check must run in a checkout, as the
  `settings.yml` of repo-template does. This check fails on something that
  it passed before, so this is a major version.
- **Breaking: `baseline-check` asks for `.claude/settings.json` on GitHub**
  ([#78](https://github.com/Bimmiest/shared-workflows/issues/78)). The check
  already asks for `CLAUDE.md`. repo-template now has the Claude Code
  settings, whose hooks and deny rules enforce the rules of `CLAUDE.md`. A
  repository with no `.claude/settings.json` now fails. Take the file from
  repo-template. If nobody runs Claude Code in the repository, add
  `{ "file": ".claude/settings.json", "reason": "…" }` to
  `.baseline-exceptions.json`. If `.gitignore` ignores `.claude/`, ignore
  `.claude/*` and keep `!.claude/settings.json`. The Forgejo list does not
  change, because the Forgejo template does not have the file yet. The
  check does not ask for `.githooks/`: a git hook runs only where the
  `prepare` script of a Node repository set it, `--no-verify` skips it, and
  CI runs the same rules. This check fails on something that it passed
  before, so this is a major version.
- **The `dependabot-review` comment says what the review read**
  ([#105](https://github.com/Bimmiest/shared-workflows/issues/105)). Under
  the verdict, it says that the review read the release notes against the
  places that name each package, and did not read the code of the packages.
  The prompt also tells the model that it does not see that code, so that
  its reasons do not claim more than the facts show. The verdicts do not
  change.
- **`dependabot-review`** sets up its own Node, from the `.nvmrc` of this
  repository ([#106](https://github.com/Bimmiest/shared-workflows/issues/106)).
  The `review` job holds the credential and has no checkout, and the example
  in `docs/consuming.md` set it up with `lts/*`, which moves to a new major
  with no change to the workflow. Remove the `setup-node` step from the
  `review` job; a step that stays does no harm.

## 1.13.0 — 2026-11-11

### Added

- **`include-dev` in `licence-check`**
  ([#98](https://github.com/Bimmiest/shared-workflows/issues/98)). Set it to
  `true` when a bundler copies the devDependencies into what the repository
  ships, as in a SvelteKit app. The check then also reads the `dev` and
  `devOptional` entries of the lockfile. A value that is not `true` or
  `false` fails the step. The default is `false`, so the verdict does not
  change: this is a minor version.
- **`node-version-check`**, a new action
  ([#100](https://github.com/Bimmiest/shared-workflows/issues/100)). It
  fails when `.nvmrc` is not in the Node range of `devEngines.runtime` or
  `engines.node` in `package.json`. It also fails when the lower bound of
  the `devEngines` range is not on the major of `.nvmrc`, so a move to the
  next major cannot leave `package.json` behind. With `engines-major: true`,
  this rule also applies to `engines.node`: set it in an app, and keep
  `false` in a library. A field that is not there is skipped, with a
  notice. A new action is a minor version.

## 1.12.0 — 2026-11-10

### Added

- **`forge` and `stacks` in `baseline-check`**
  ([#67](https://github.com/Bimmiest/shared-workflows/issues/67)). The
  lists are now the core set and the stack layers of repo-template's
  `docs/standard.md`. With `forge: forgejo`, the core set is in `.forgejo/`,
  with `renovate.json` and the tech-debt issue form, and with no `LICENSE`,
  Dependabot, Scorecard or settings files. `stacks` names the stacks of the
  repository: the docs index and the six topic files apply only to
  `node-ts`, `rust` and `opentofu-ansible`, and the Node files only to
  `node-ts`. With the defaults, the list does not change.

## 1.11.0 — 2026-11-10

### Added

- **`lint-allowlist-check`**, a new action
  ([#38](https://github.com/Bimmiest/shared-workflows/issues/38)). A
  repository that adopts a lint rule over existing code lists the findings
  of that day in `scripts/lint-allowlist.json`, by file and by rule, and its
  `eslint.config.js` turns those rules off for those files. The action lints
  the listed files with the rules on again, through the caller's own ESLint,
  and fails when a count is higher or lower than the list. Run it after
  `npm ci`. A rule keeps the options that the config gives it, so
  `no-restricted-syntax` keeps its selectors.

## 1.10.0 — 2026-11-10

### Added

- **Workload identity federation in `dependabot-review`**
  ([#91](https://github.com/Bimmiest/shared-workflows/issues/91)). The new
  inputs `federation-rule-id`, `organization-id`, `service-account-id` and
  `workspace-id` make the step exchange the job's GitHub identity token for a
  short-lived access token, so no API key is stored. The job needs
  `id-token: write`. `api-key` is now optional: with a rule, it is the
  fallback when the exchange fails, with a warning. The step logs which
  credential it used, and the input and output tokens of the request.
  [consuming.md](docs/consuming.md#run-the-advisory-dependabot-review) has
  the rule and the workflow, which now skips GitHub Actions updates.

## 1.9.0 — 2026-11-10

### Added

- **`lockfile-nesting-check`**
  ([#80](https://github.com/Bimmiest/shared-workflows/issues/80)). A new
  action, and a command with the same name. It reports each nested copy of a
  package that a pull request adds to a lockfile, with the version at the top
  level and the nested version, and says to run `npm dedupe`. It warns by
  default; set `level: fail` to fail the step. It reads the base lockfile at
  `HEAD^1`, so check out with `fetch-depth: 2`, or pass `base`.
- **`dependabot-review-facts` and `dependabot-review`**
  ([#81](https://github.com/Bimmiest/shared-workflows/issues/81)). Two new
  actions that give a Dependabot pull request one comment with advice: what
  in the release notes can break the places that use each package. The first
  runs with no secret and collects the facts; the second holds the API key,
  does not check out the pull request, and asks `claude-opus-5-5`. The verdict
  is never a check result. `docs/consuming.md` has the workflow and the key
  setup.

## 1.8.0 — 2026-11-10

### Added

- **`node-patch-check` has an `eol-days` input**
  ([#74](https://github.com/Bimmiest/shared-workflows/issues/74)). Set it to
  a number of days, and the check also fails when the pinned Node line ends in
  fewer days than that. It reads the end date from the Node release schedule.
  With `warn-only`, it only warns. The default is `0`, which turns it off, so
  no consumer gets a new failure from the bump. Set `eol-days: 90` to turn it
  on.
- **`package-contents-check`**
  ([#36](https://github.com/Bimmiest/shared-workflows/issues/36)). A new
  action, and a command with the same name. It fails when `npm pack` would
  leave out a path that `.package-contents.json` requires, or would ship a
  path that a pattern there forbids. Use it in a repository that ships a
  package. A git-dependency install gets the same files.

## 1.7.1 — 2026-10-28

### Fixed

- **`security.yml`'s trivy job tries a second mirror for its database**
  ([#68](https://github.com/Bimmiest/shared-workflows/issues/68)). It tries
  `mirror.gcr.io`, then `public.ecr.aws`, then `ghcr.io`. A new database used
  to fail the job while `mirror.gcr.io` lagged it, and `ghcr.io` can refuse an
  anonymous pull, so the job failed before it scanned anything.

## 1.7.0 — 2026-10-28

### Added

- **`baseline-check`: the repository has the files of repo-template**
  ([#58](https://github.com/Bimmiest/shared-workflows/issues/58)). It fails
  on each missing file of the template's baseline: the governance files, the
  issue forms, the workflows, the scanner and check configs, the docs index
  and the six topic files, and the Node toolchain files where there is a
  `package-lock.json`. Put a file that the repository omits on purpose in
  `.baseline-exceptions.json`, as `{ file, reason }`. An exception for a file
  that exists fails. Nothing changes until a repository adds the step. Run it
  in `ci.yml`: a file goes missing only with a commit.

## 1.6.0 — 2026-10-28

### Added

- **`docs-check` can hold an index of `docs/` to the files**
  ([#55](https://github.com/Bimmiest/shared-workflows/issues/55)). Set
  `docsIndex` to `{ file, glob, exclude }`, for example
  `docs/README.md` for every `docs/**/*.md` less the ADR records. The index
  must have one table row that links each file, and no other, in path
  order (case-insensitive). The failure gives the row to add, remove or
  move. The index is the one place to list the topic files, so a README
  table is no longer needed. Nothing changes until a repository sets
  `docsIndex`.

## 1.5.0 — 2026-10-28

### Added

- **`docs-check` can require each topic file to declare its type**
  ([#51](https://github.com/Bimmiest/shared-workflows/issues/51)). Set
  `docTypes` to `{ glob, exclude, allowed }`. Each Markdown file that `glob`
  matches, less `exclude`, must open with YAML frontmatter whose `type` is
  one of `allowed`, for example the four Diátaxis types. A path tells what a
  root file is for. Only the file can tell what a topic file is for. A
  `maxLines` rule can now match on `type` as well as on `glob`. Nothing
  changes until a repository sets `docTypes`.

## 1.4.0 — 2026-10-28

### Added

- **`docs-check` can hold each class of Markdown file to a line limit**
  ([#49](https://github.com/Bimmiest/shared-workflows/issues/49)). Set
  `maxLines` in `.docs-check.json` to an ordered list of
  `{ glob, max, hint }` rules. The first glob that matches a file sets its
  limit, and `max: null` exempts it. The `hint` is printed with the failure,
  so the message says what belongs where. A file that is over its limit can
  go in `maxLinesExceptions` with a reason, an issue and an expiry date. The
  exception stops the file from growing past its own `max`, and it fails
  when it expires or when the file is back within the rule. `readmeMaxLines`
  continues to work. Nothing changes until a repository sets `maxLines`.

## 1.3.1 — 2026-10-26

### Fixed

- **`repo-settings-check` reads the merge settings with a read-only token**
  ([#42](https://github.com/Bimmiest/shared-workflows/issues/42)). Before,
  the three `merge.*` settings failed as "could not be read" with a token
  that has "Administration: read". GET /repos gives them only to a token
  with "Contents: write". The check now reads them from GraphQL, which
  needs only read access. The token stays the same.

## 1.3.0 — 2026-10-25

### Added

- **`changelog-check`, an action that fails a pull request that changes
  what a user can notice and not the changelog**
  ([#9](https://github.com/Bimmiest/shared-workflows/issues/9)). Give it the
  globs that need an entry in `paths`. The label `no-changelog` exempts a
  change that no user can see. It reads the changed files through the API,
  so it needs no checkout. On a private repository the job needs
  `pull-requests: read`.

## 1.2.0 — 2026-10-25

### Added

- **`scorecard.yml`, a reusable workflow for OpenSSF Scorecard**
  ([#15](https://github.com/Bimmiest/shared-workflows/issues/15)). Call it
  weekly and on push to `main`. It publishes the result for the README badge
  and uploads the findings to code scanning. It reports and does not fail.
  [docs/catalogue.md](docs/catalogue.md) lists the permissions and the limits
  of the caller workflow.

- **`repo-settings-check`, an action that compares the repository settings
  with the template checklist**
  ([#16](https://github.com/Bimmiest/shared-workflows/issues/16)). A template
  copies files, not settings, so a setting drifts with no commit. Run it
  weekly with a fine-grained token that has "Administration: read". Name the
  required checks of `main` in `.repo-settings.json`, and give each
  exception a reason, for example a private repository on the Free plan,
  which has no rulesets.

- **`docs-check` warns on words that ASD-STE100 does not allow**
  ([#20](https://github.com/Bimmiest/shared-workflows/issues/20)). Name the
  files in `.docs-check.json`, for example
  `"ste": ["README.md", "docs/*.md"]`. Each `should`, `may`, `might`,
  `would`, `e.g.`, `i.e.`, `etc.`, contraction and semicolon in prose gets a
  warning with what to write instead. Code, comments and URLs are not read.
  The check never fails, and it is off when `ste` is not set.

### Fixed

- **`pr-hygiene` counts only the links that a reader sees**
  ([#23](https://github.com/Bimmiest/shared-workflows/issues/23)). Before,
  a description could pass with a link that GitHub hides: in a comment that
  one pass of the filter made, or after an unclosed `<!--` at the start of a
  line. CodeQL found it.

### Changed

- **`workflow-lint.yml` runs zizmor through `zizmor-action` 0.7.1**
  ([#6](https://github.com/Bimmiest/shared-workflows/pull/6)). The zizmor
  version stays at the `zizmor-version` input, 1.30.1 by default.

## 1.1.0 — 2026-10-25

### Added

- **`docs-check` can hold the README to a line limit** ([#7](https://github.com/Bimmiest/shared-workflows/issues/7)). Set `"readmeMaxLines": 200` in `.docs-check.json`, and a README over that fails with its length and the limit. Unset, nothing is checked, so no consumer changes on the bump. A value that is not a positive whole number fails rather than switching the check off.

## 1.0.1 — 2026-10-25

### Fixed

- **The npx route runs the check** ([#4](https://github.com/Bimmiest/shared-workflows/issues/4)). Through `npx -y -p github:Bimmiest/shared-workflows#v1 <check>`, every script exited 0 without running, because its main guard compared the unresolved `.bin` symlink with the real file. A local run is now the check CI runs. The actions run the scripts by path and are unaffected.

### Changed

- **`setup-node-project` uses `actions/setup-node` 7.1.0**, which the workflows here already used. Dependabot now also watches the composite actions, whose pins it did not read before.

## 1.0.0 — 2026-10-04

The first release, distilled from the CI of `Bimmiest/propslab` and `Bimmiest/propslab-ent`.

### Reusable workflows

- **`security.yml`**: gitleaks over the whole history, and Trivy over the tree for vulnerabilities and misconfiguration, gated at CRITICAL and HIGH with unfixed advisories ignored.
- **`workflow-lint.yml`**: actionlint and zizmor over the caller's `.github/`.

### Composite actions

- **`setup-node-project`**: Node from `.nvmrc`, the npm cache, and `npm ci --ignore-scripts`.
- **`playwright-browser`**: one Playwright browser, cached on the resolved Playwright version.
- **`coverage-ratchet`**: fails when a vitest coverage floor sits more than a point under its measurement, per-glob thresholds included, and prints the block to write.
- **`audit-check`**: `npm audit` on production dependencies with a floor and an exceptions file whose entries expire.
- **`licence-check`**: every production dependency's licence is on the allowlist, read from the lockfile.
- **`pr-hygiene`**: the branch names a type and an issue, and the description links it.
- **`docs-check`**: relative Markdown links resolve, the ADR index agrees with its directory, numbering gaps are explained, root licences are in the README.
- **`node-patch-check`**: `.nvmrc` is the newest patch of its Node line.
- **`open-or-update-issue`**: one open issue per label for a scheduled check, commented on while the finding persists.
