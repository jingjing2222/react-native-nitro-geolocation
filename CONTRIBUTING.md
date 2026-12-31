# Contributing to React Native Nitro Geolocation

Thank you for helping improve **react-native-nitro-geolocation**. This document finishes off the remaining "contributing guide" task from [issue #25 (Roadmap)](https://github.com/jingjing2222/react-native-nitro-geolocation/issues/25) by outlining how to report problems, work on a change, and ship it.

## Getting started

1. Enable Corepack (the repo is pinned to [Yarn 4.9.4](https://yarnpkg.com/)): `corepack enable`.
2. Install dependencies from the workspace root: `yarn install`.
3. Run `yarn` commands from the repo root per the scripts in `package.json`. For example:
   - `yarn format` to format everything with Biome.
   - `yarn lint` and `yarn typecheck` to keep the workspace healthy.
   - `yarn build:all` to ensure every package and example compiles.

## Issue workflow

- Search for an existing issue before opening a new one. When reporting a bug or requesting a feature, use the templates under `.github/ISSUE_TEMPLATE/` so the maintainers get the right information up front.
- Provide reproduction steps, platform/device details, and any code you ran. That helps the reviewer triage the problem quickly.
- Reference relevant docs (the `docs/` site or package READMEs) and the examples in `examples/` whenever possible so the context stays clear.

## Development workflow

1. Branch off the latest `main`: `git switch main && git pull && git switch -c issue-<number>-short-description`.
2. Make small, self-contained commits that explain *what* changed and *why*.
3. Keep formatting consistent by running `yarn format` (or `biome format --write .`). The repository uses Biome for linting and formatting across all packages.
4. If you add a new package or example, remember to update the workspace (e.g., `package.json`, `nx.json`, `yarn.lock`) so the change is visible to the rest of the monorepo.

## Working on the two native packages

The foreground package lives in `packages/react-native-nitro-geolocation`.
Tracking lives in `packages/background`. Apps can install either one or both.
Keep the packages independent, including type imports and native autolinking.
Edit shared sources in the foreground package and run `yarn codegen` to copy
the files listed in `scripts/sync-package-sources.mjs` and regenerate both
Nitro bindings. Commit the generated files.

## Testing & validation

- Run `yarn lint` and `yarn typecheck` from the root to validate your changes.
- `yarn build:all` ensures every workspace project builds; it’s a heavier command but helps catch bundling issues.
- Use `yarn format:check` to confirm Biome formatting matches the existing style before submitting a PR.
- For the documentation site inside `docs/`, you can run `cd docs && yarn dev` to preview changes or `yarn build` to verify the static site compiles.
- When you touch runtime behavior, rerun the Maestro E2E test suite from the example app as described in the PR template:
  ```bash
  cd examples/v0.81.1
  yarn test:e2e:ios  # or yarn test:e2e:android
  ```
  Provide the Maestro output (or mark it as "N/A" if your change is docs-only) in the PR.

### Package and upgrade tests

- `yarn check:packages` installs the two npm tarballs separately and together.
  It checks types, browser bundles, Expo plugin ordering and native registrations.
- `scripts/test-android-packages.sh` checks merged manifests and native libraries
  in all three APKs, first from source and then with checksum-verified AARs.
- On macOS, `scripts/test-spm-rn087.sh` checks a foreground-only Release app
  with CocoaPods and SwiftPM. Set
  `NITRO_RELEASE_VARIANT=background` for tracking alone or `NITRO_SPM_BOTH=1`
  for a combined consumer.
- With two Release simulator builds of `examples/v0.81.1`, run
  `python3 scripts/test-ios-background-upgrade.py /path/to/v2.app /path/to/v3.app`.
  The test creates a temporary simulator, seeds a 2.x queue, installs 3.x over
  it, and rolls back to 2.x. It checks event IDs, delivery, sync and geofences
  before deleting the simulator. Use a 2.x build with the delivery flag fix.
- With Release APKs signed by the same key, run
  `scripts/test-android-background-upgrade.sh /path/to/v2.apk /path/to/v3.apk`.
  The script uses a temporary Android 34 Google APIs emulator, installs both
  versions in place and checks location history, Headless JS delivery and
  geofence transitions after each install. It uses `su 0` on the temporary
  userdebug image to snapshot private SQLite records and compare IDs, delivery
  flags and sync state. Set `ANDROID_EMULATOR_PORT` if port 5588 is busy.

## Documentation & examples

- The main README (`README.md`) and each package README (for example, `packages/react-native-nitro-geolocation/README.md`) are the canonical entry points. Keep them in sync with any API or workflow changes.
- The `/docs` site is powered by Rspress. Update the content under `docs/docs/` and rerun `yarn build` if you touch the published documentation.
- Examples live in `examples/`; rebuild or rerun sample apps whenever you change native modules so you can verify on-device behavior.

## Pull request checklist

Before opening a PR:

- [ ] Update the changelog via `yarn changeset` when your change affects the published API or user experience.
- [ ] Fill out the `.github/pull_request_template.md` sections, including the type of change, testing status, platform matrix, and Maestro artifacts.
- [ ] Reference the issue you’re closing with `Closes #<issue-number>` in the PR description so GitHub can track progress.
- [ ] Mention any manual steps needed to test the change (e.g., rebuild the docs or run a specific example).

## After the PR

- Watch the CI checks (GitHub Actions) and address any formatting or linting failures.
- Respond to review comments promptly; mention if you need help reproducing something locally.
- Once merged, the maintainers will release through Changesets. If you were told to add a release note, keep the text concise and accurate.

## Release workflow

- The repo uses a single Changesets-driven workflow in `.github/workflows/release.yml` for every published package.
- On `main`, that workflow either updates the version PR or publishes the packages that were versioned by a merged Changesets PR.
- Select each affected package in `yarn changeset`. The version command updates its pins in the v3 documentation and the example Pod lock. The v1 and v2 documentation stays on the corresponding historical releases.
- Configure npm trusted publishing for each package before its first automated release. Stable builds use `latest`. Release candidates use `rc`.
- The release workflow then builds and uploads the native prebuilts. No separate promotion or `NPM_TOKEN` is required for new stable releases. **Promote validated GA to latest** remains available to recover older releases staged under `ga-candidate`; that manual workflow requires a valid `NPM_TOKEN`.
- Git tags and GitHub Releases follow the package-version format that Changesets generates, such as `react-native-nitro-geolocation@3.0.0` and `@react-native-nitro-geolocation/background@1.0.0`.
- Keep package release notes in each package's `CHANGELOG.md`; Changesets uses the matching version section when it creates GitHub Releases.

Thanks again for contributing — every fix, doc tweak, and example improvement makes the library better for everyone.
