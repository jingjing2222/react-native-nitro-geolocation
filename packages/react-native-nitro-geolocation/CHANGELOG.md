# react-native-nitro-geolocation

## 3.0.0

### Major Changes

- 5ff82cd: Use `react-native-nitro-geolocation` for foreground location, web and `/compat` without linking motion tracking or Android background components. Move tracking imports from the root and `/background` to `@react-native-nitro-geolocation/background`, move the Expo tracking options to its plugin and rebuild the native app. Request permissions explicitly and replace `requestLocationSettingsDetailed()` with `requestLocationSettings()`. Position hooks now respond to option changes and watch completion.

## 2.1.1

### Patch Changes

- 28e0d26: Fix Android builds with Kotlin 2.5, which rejects a bare `return` in an expression-body function without an explicit return type.
- 1a3b51e: Keep both delivery flags in sync when acknowledging stored iOS background events. Report active iOS location errors to the unified listener and `status.lastError` as well as the error listener. Background diagnostics no longer flag an empty location queue as a failure. On iOS, removing geofences or resetting tracking unregisters only regions stored by this package, including after app relaunch.

## 2.1.0

### Minor Changes

- 60c5845: Report `provider: "accessory"` on iOS 15+ when CoreLocation says an external accessory, such as a CarPlay vehicle, produced the location fix. Background locations on iOS now carry the same provider detection instead of always reporting `unknown`.
  
  `LocationProviderUsed` gains the `"accessory"` member. TypeScript code that handles every provider value exhaustively (for example a `switch` with a `never` check in its `default` branch) needs an `"accessory"` case.

## 2.0.5

### Patch Changes

- f0da934: Share Android host integration points with the new NitroUI package.

## 2.0.4

### Patch Changes

- 9190ba7: Apply iOS background location configuration when the location manager is created or configuration changes, including when permission was granted previously or by another library. Explicitly disabling or omitting the option restores foreground-only updates, and the location background mode remains required.

## 2.0.3

### Patch Changes

- 6f72ddd: Fix Android boot crashes on older Android versions by adding an explicit timing constraint to the geofence restoration job. Skip restoration when no geofences are stored and handle scheduling errors without crashing the app process.

## 2.0.2

### Patch Changes

- Publish stable releases directly to the npm `latest` tag instead of staging them under `ga-candidate`. Release candidates continue to use `rc` and cannot publish to `latest`.
- 4070937: Disable incompatible iOS prebuilt binaries when the consumer React Native or NitroModules version does not match the prebuilt target, falling back to a source build.

## 2.0.1

### Patch Changes

- fb2d3e7: Align the Android NDK version with the root project to prevent libc++ runtime mismatches.

## 2.0.0

### Major Changes

- 8bbd6de: Replace API numeric location error codes with readable string discriminants while preserving numeric W3C codes under `/compat`.
- cbb4d17: Remove the deprecated duplicate configuration alias. Use
  `GeolocationConfiguration` instead.
- 65e100e: Make Watch Manager v2 delivery semantics the default: native acquisition stays
  shared, while each watch independently enforces its own callback
  thresholds and cleanup lifecycle.
- 189a661: Split last-known position reads into synchronous module-cache and asynchronous
  platform-cache APIs. `getLastKnownPosition()` now returns the module cache
  immediately, while `getLastKnownPositionAsync(options)` queries cache-only native
  sources or filters observed Web and DevTools caches without starting a fresh
  location request.
- 3a54d84: Remove `enableHighAccuracy` from the API. Requests and Android
  settings now use explicit platform `accuracy` presets, while the `/compat`
  entry point retains `enableHighAccuracy` for drop-in compatibility.
- c03b5ac: Route provider status and iOS location lifecycle changes through the unified
  background event stream, retain lifecycle events when persistence is enabled,
  and keep `onLocationLifecycleChange()` as a convenience filter.
- 7587f42: Return a deterministic result from `requestLocationSettings()` with a
  `satisfied`, `cancelled`, `unavailable`, or `activityMissing` outcome and the
  latest provider status. Expected Android resolution outcomes no longer reject.

### Minor Changes

- 75054a6: Allow custom foreground service notification actions on Android. Actions survive service restoration and emit typed notificationAction events through onBackgroundEvent, stored event recovery, and Headless JS. Obsolete notifications cannot dispatch actions into a newer tracking run.
- e44352e: Include app authorization scope in native provider status snapshots and events. `watchProviderStatus()` now reports permission-only changes, including iOS Always/WhenInUse transitions and Android location app-op changes, with existing token-based cleanup.
- 03ea183: Add a copyable consumer E2E contract page and Maestro happy-path and
  permission-denied flows, with guidance for release-build CI verification.
- 374e40c: Add the read-only `nitro-geolocation doctor` command for checking React Native,
  Nitro, Android permission, iOS usage-description, and New Architecture setup.
- 7b6f4dc: Add `requestLocationSettingsDetailed()` as the explicit detailed-result API for
  Android settings resolution while preserving the v2 deterministic method.
- 4c24ecb: Add a read-only `getPermissionDetails()` API for normalized permission scope, accuracy, prompt capability, and settings guidance across native and Web.
- 0b2ee95: Add request-scoped `AbortSignal` cancellation to `getCurrentPosition()` on Android, iOS, and web.
- a56f54f: Add per-call opt-in mock and provider metadata to the Compat API without changing its default response shape.
- 292d12b: Add optional response metadata for delivery source, age, horizontal
  accuracy quality, and stale reasons without changing location acceptance
  policy.
- 791353b: Add native background reliability timestamps, run- and config-generation-aware serialized HTTP sync with bounded burst coalescing and automatic batch draining, long-run assertions, and a foreground/background/termination/reboot verification contract.
- fe9521a: Add active watch snapshots and document native merge and cleanup semantics.
- 91c342e: Add a read-only `getLocationReadiness()` diagnosis API with permission, provider, services, availability, cache, Play Services state, and remediation codes.
- 8463f74: Add a cancellable provider status watcher that emits an initial snapshot and distinct readiness changes.
- 441fb48: Add an iOS Core Location pause and app-triggered resume lifecycle listener.
- 0e73c37: Add an opt-in Expo config plugin for foreground permissions and explicitly
  enabled background location configuration.

### Patch Changes

- 301c4cc: Finish the 2.0 contract audit: evaluate iOS accuracy state on the main thread,
  verify Android authorization scope changes against real permission snapshots,
  document notification-action recovery and live-only provider events, and remove
  remaining RC onboarding prose when the documentation switches to stable.
  Refresh the Vitest and TOML-parser development dependencies to patched versions
  and retain the separately documented upstream security findings.
- f44252a: Add experimental React Native 0.87 Swift Package Manager support through a
  checksum-verified binary package containing matching Nitro Modules and Nitro
  Geolocation XCFrameworks, an autolinking plugin, and a consumer configuration
  helper. Release validation now builds the package and links Debug and Release
  RN 0.87 consumers before the artifact can gate a `latest` promotion.
- 8aaca3b: Align the native and browser public API surfaces, export a named
  `UseWatchPositionResult`, and keep background function declarations expressed
  in public types instead of inferred Nitro spec signatures. Background provider
  configuration now uses the same public `"android"` spelling as the root and
  compat APIs while retaining `"android_platform"` only inside the Nitro bridge.
  The `LocationErrorCode` type and `LocationErrorCodes` runtime constants now
  have distinct names so type-only and value imports are unambiguous.
- 782c0a2: Restructure the 2.0 release-candidate documentation around installation,
  upgrade, background setup, release readiness, and support journeys without
  changing package runtime behavior.
- f81c255: Reduce location, heading, and background-processing hot-path work across
  Android, iOS, and Web. Response conversion and metadata allocation are deferred
  until delivery, sensor buffers and shared polling are reused, unchanged native
  configuration and persistence writes are skipped, and batched background work
  avoids repeated serialization, sync admission, and unindexed queue scans.
- 95e7509: Require Rozenite 2.2 and upgrade the DevTools package and example host. Mock
  watches now preserve the v2 per-subscription distance, Android interval,
  `maxUpdates`, and idempotent cleanup contracts. The default Seoul fixture is
  available immediately, and DevTools activation is released when the hook
  unmounts.
- d7c7825: Harden the 2.0 release candidate before freezing its stable contract:

  - Keep iOS permission requests pending until a user decision and remove concurrent lazy watcher initialization.
  - Settle cancelled requests even if native or browser startup/teardown throws; ignore results from stopped browser watches and prior React hook subscriptions.
  - Implement Android foreground notification color and an optional native stop action scoped to its tracking run.
  - Apply background accuracy/granularity, preserve storage and activity policies across Android restarts, and retain iOS accuracy in persisted configuration.
  - Apply and restore Android geofencing defaults, and preserve a newer run's restart policy when an obsolete notification stop action arrives.
  - Reject unsafe native numeric options and HTTP retry counts without integer-conversion crashes or retry overflow.
  - RC contract correction: remove the never-implemented iOS deferred-delivery options from the public types and returned configuration. See the eighth item in the 2.0 migration guide.
  - Fix stable documentation promotion, including RC navigation markers, the default 2.x routes, the 1.x archive, and redirects for existing /v2/ links.
- ee6cd92: Fix prebuilt packaging and portable checksums, and stage stable releases behind a validated, commit-matched manual `latest` promotion.
- f721c84: Ship the iOS SDK privacy manifest and document runtime data flows, retention,
  permission ownership, dependency disclosure, SBOM generation, and license and
  vulnerability review.
- 5e65d79: Simplify API terminology across package documentation, migration tooling,
  examples, and internal implementation names while keeping the Compat API
  unchanged.
- de8fc5c: Restore the combined 2.0 roadmap contracts after independent feature
  integration, including web readiness and metadata behavior, native background
  and location settings, and regenerated Nitro bindings.
- 8a300af: Harden the v2 public type boundary by moving shared schemas out of Nitro
  codegen declarations, keeping bridge envelopes internal, narrowing
  operation-specific options, and exposing stable location availability reason
  codes. The root, `/compat`, and `/background` entry points now export every
  named supporting type referenced by their public contracts, while legacy
  TypeScript `node` module resolution can resolve both public subpaths.

## 2.0.0-rc.7

### Minor Changes

- 75054a6: Allow custom foreground service notification actions on Android. Actions survive service restoration and emit typed notificationAction events through onBackgroundEvent, stored event recovery, and Headless JS. Obsolete notifications cannot dispatch actions into a newer tracking run.
- e44352e: Include app authorization scope in native provider status snapshots and events. `watchProviderStatus()` now reports permission-only changes, including iOS Always/WhenInUse transitions and Android location app-op changes, with existing token-based cleanup.

## 2.0.0-rc.6

### Patch Changes

- d7c7825: Harden the 2.0 release candidate before freezing its stable contract:
  
  - Keep iOS permission requests pending until a user decision and remove concurrent lazy watcher initialization.
  - Settle cancelled requests even if native or browser startup/teardown throws; ignore results from stopped browser watches and prior React hook subscriptions.
  - Implement Android foreground notification color and an optional native stop action scoped to its tracking run.
  - Apply background accuracy/granularity, preserve storage and activity policies across Android restarts, and retain iOS accuracy in persisted configuration.
  - Apply and restore Android geofencing defaults, and preserve a newer run's restart policy when an obsolete notification stop action arrives.
  - Reject unsafe native numeric options and HTTP retry counts without integer-conversion crashes or retry overflow.
  - RC contract correction: remove the never-implemented iOS deferred-delivery options from the public types and returned configuration. See the eighth item in the 2.0 migration guide.
  - Fix stable documentation promotion, including RC navigation markers, the default 2.x routes, the 1.x archive, and redirects for existing /v2/ links.

## 2.0.0-rc.5

### Patch Changes

- 95e7509: Require Rozenite 2.2 and upgrade the DevTools package and example host. Mock
  watches now preserve the v2 per-subscription distance, Android interval,
  `maxUpdates`, and idempotent cleanup contracts. The default Seoul fixture is
  available immediately, and DevTools activation is released when the hook
  unmounts.
- 5e65d79: Simplify API terminology across package documentation, migration tooling,
  examples, and internal implementation names while keeping the Compat API
  unchanged.

## 2.0.0-rc.4

### Patch Changes

- f44252a: Add experimental React Native 0.87 Swift Package Manager support through a
  checksum-verified binary package containing matching Nitro Modules and Nitro
  Geolocation XCFrameworks, an autolinking plugin, and a consumer configuration
  helper. Release validation now builds the package and links Debug and Release
  RN 0.87 consumers before the artifact can gate a `latest` promotion.

## 2.0.0-rc.3

### Patch Changes

- ee6cd92: Fix prebuilt packaging and portable checksums, and stage stable releases behind a validated, commit-matched manual `latest` promotion.

## 2.0.0-rc.2

### Patch Changes

- f81c255: Reduce location, heading, and background-processing hot-path work across
  Android, iOS, and Web. Response conversion and metadata allocation are deferred
  until delivery, sensor buffers and shared polling are reused, unchanged native
  configuration and persistence writes are skipped, and batched background work
  avoids repeated serialization, sync admission, and unindexed queue scans.

## 2.0.0-rc.1

### Patch Changes

- 8aaca3b: Align the native and browser public API surfaces, export a named
  `UseWatchPositionResult`, and keep background function declarations expressed
  in public types instead of inferred Nitro spec signatures. Background provider
  configuration now uses the same public `"android"` spelling as the root and
  compat APIs while retaining `"android_platform"` only inside the Nitro bridge.
  The `LocationErrorCode` type and `LocationErrorCodes` runtime constants now
  have distinct names so type-only and value imports are unambiguous.
- 782c0a2: Restructure the 2.0 release-candidate documentation around installation,
  upgrade, background setup, release readiness, and support journeys without
  changing package runtime behavior.
- 8a300af: Harden the v2 public type boundary by moving shared schemas out of Nitro
  codegen declarations, keeping bridge envelopes internal, narrowing
  operation-specific options, and exposing stable location availability reason
  codes. The root, `/compat`, and `/background` entry points now export every
  named supporting type referenced by their public contracts, while legacy
  TypeScript `node` module resolution can resolve both public subpaths.

## 2.0.0-rc.0

### Major Changes

- 8bbd6de: Replace API numeric location error codes with readable string discriminants while preserving numeric W3C codes under `/compat`.
- cbb4d17: Remove the deprecated duplicate configuration alias. Use
  `GeolocationConfiguration` instead.
- 65e100e: Make Watch Manager v2 delivery semantics the default: native acquisition stays
  shared, while each watch independently enforces its own callback
  thresholds and cleanup lifecycle.
- 189a661: Split last-known position reads into synchronous module-cache and asynchronous
  platform-cache APIs. `getLastKnownPosition()` now returns the module cache
  immediately, while `getLastKnownPositionAsync(options)` queries cache-only native
  sources or filters observed Web and DevTools caches without starting a fresh
  location request.
- 3a54d84: Remove `enableHighAccuracy` from the API. Requests and Android
  settings now use explicit platform `accuracy` presets, while the `/compat`
  entry point retains `enableHighAccuracy` for drop-in compatibility.
- c03b5ac: Route provider status and iOS location lifecycle changes through the unified
  background event stream, retain lifecycle events when persistence is enabled,
  and keep `onLocationLifecycleChange()` as a convenience filter.
- 7587f42: Return a deterministic result from `requestLocationSettings()` with a
  `satisfied`, `cancelled`, `unavailable`, or `activityMissing` outcome and the
  latest provider status. Expected Android resolution outcomes no longer reject.

### Minor Changes

- 03ea183: Add a copyable consumer E2E contract page and Maestro happy-path and
  permission-denied flows, with guidance for release-build CI verification.
- 374e40c: Add the read-only `nitro-geolocation doctor` command for checking React Native,
  Nitro, Android permission, iOS usage-description, and New Architecture setup.
- 7b6f4dc: Add `requestLocationSettingsDetailed()` as the explicit detailed-result API for
  Android settings resolution while preserving the v2 deterministic method.
- 4c24ecb: Add a read-only `getPermissionDetails()` API for normalized permission scope, accuracy, prompt capability, and settings guidance across native and Web.
- 0b2ee95: Add request-scoped `AbortSignal` cancellation to `getCurrentPosition()` on Android, iOS, and web.
- a56f54f: Add per-call opt-in mock and provider metadata to the Compat API without changing its default response shape.
- 292d12b: Add optional response metadata for delivery source, age, horizontal
  accuracy quality, and stale reasons without changing location acceptance
  policy.
- 791353b: Add native background reliability timestamps, run- and config-generation-aware serialized HTTP sync with bounded burst coalescing and automatic batch draining, long-run assertions, and a foreground/background/termination/reboot verification contract.
- fe9521a: Add active watch snapshots and document native merge and cleanup semantics.
- 91c342e: Add a read-only `getLocationReadiness()` diagnosis API with permission, provider, services, availability, cache, Play Services state, and remediation codes.
- 8463f74: Add a cancellable provider status watcher that emits an initial snapshot and distinct readiness changes.
- 441fb48: Add an iOS Core Location pause and app-triggered resume lifecycle listener.
- 0e73c37: Add an opt-in Expo config plugin for foreground permissions and explicitly
  enabled background location configuration.

### Patch Changes

- f721c84: Ship the iOS SDK privacy manifest and document runtime data flows, retention,
  permission ownership, dependency disclosure, SBOM generation, and license and
  vulnerability review.
- de8fc5c: Restore the combined 2.0 roadmap contracts after independent feature
  integration, including web readiness and metadata behavior, native background
  and location settings, and regenerated Nitro bindings.

## 1.4.3

### Patch Changes

- 338316b: Fix iOS permission callback re-entrancy so nested permission requests are not dropped.

## 1.4.2

### Patch Changes

- 7a3f42a: Use the mise-managed Node.js 24.18.0 toolchain in CI.
- d08cf25: Update `react-native-nitro-modules` to 0.35.10 and regenerate Nitrogen bindings.
- 1f85a01: Publish Android AAR and iOS XCFramework prebuilt assets to GitHub Releases and use matching prebuilts during native installs when available.

## 1.4.1

### Patch Changes

- 9c1682f: Skip Android Headless JS dispatch when a live background listener already received the foreground-service event.

  This prevents React Native from warning `No task registered for key NitroBackgroundLocationTask` on every Android background location update when apps use foreground-service tracking without registering a Headless JS task.

## 1.4.0

### Minor Changes

- 09a735d: Add a `diagnoseBackgroundLocation()` helper and its `BackgroundLocationDiagnosis` type.

  When the background pipeline is silent, it inspects the current status and returns human-readable, actionable reasons delivery may not be working — a recorded native error, missing foreground/background permission, disabled location services, a service that is configured but not running, or running with no fix yet — without callers having to interpret the raw status object. Returns `{ healthy, status, issues }`.

  Also drops the internal `undefined as any` casts in the background bridge so the public typings flow through unchanged.

## 1.3.3

### Patch Changes

- 414ab7d: Repair and harden the Android background location pipeline, plus iOS parity fixes.

  - Android delivery: make the fused callback `PendingIntent` mutable so the OS dispatches location updates; start the foreground service with an explicit `location` type and handle start failures; guard headless task dispatch against background-start rejection; report `RUNNING` only after updates register; stop swallowing service-startup and per-listener failures and surface them via `lastError`.
  - Android hardening: run HTTP sync on a shared executor instead of a thread per location, with exponential backoff + jitter and connection draining; enable WAL on the store; isolate background event listeners so one failure does not drop the rest; run boot-resume off the broadcast main thread; add tagged logging.
  - Store cap contract (`maxStoredLocations` / `maxStoredEvents`), applied consistently on Android and iOS:
    - unset → use the native default safety cap
    - `0` or negative → unbounded storage
    - positive value → explicit cap
  - iOS parity: ignore transient `kCLErrorLocationUnknown` in the background delegate.

## 1.3.2

### Patch Changes

- a4e769a: Fix Android requestPermission prompting from a denied initial state and avoid requesting iOS Motion & Fitness permission when background motion tracking was not started.

## 1.3.1

### Patch Changes

- 3244af3: Fix Android foreground service background location startup requiring background location permission.
- 4d234ea: Add README guidance for the Rozenite DevTools plugin.

## 1.3.0

### Minor Changes

- 8216b3d: Add Compat API web support through a browser conditional export backed by `navigator.geolocation`.
- 104417c: Prefer Google Play Services fused location for Android `auto` and `playServices` provider configuration, with Android platform provider fallback when fused location is unavailable or cannot start. Keep explicit `android` provider configuration on the platform `LocationManager` path.
- 16681aa: Add web support to the package entry point through a browser conditional export backed by `navigator.geolocation`.
- b90c38b: Add a dedicated `./background` API with native-storage-backed background location tracking, geofencing, activity recognition events, Headless JS delivery, HTTP sync, documentation, and E2E examples.

### Patch Changes

- 7651df9: Refresh release documentation and simplify first-run guidance without changing
  package runtime behavior.
- f8b9060: Add repository dead-code guardrails, clean stale package metadata, and remove confirmed unused example/native code. The web implementation now keeps browser helpers, watch state, and the React hook in separate modules while preserving the public API surface.
- 73dafb9: Split native geolocation adapters, background controllers, and E2E scenario runners into focused helper modules, and add source line-count guardrails plus an agent context map for future maintenance.

## 1.2.6

### Patch Changes

- 1e398d1: Document scoped migration skills for community geolocation and geolocation-service migrations.

## 1.2.5

### Patch Changes

- 86d80e4: Add `sideEffects: false` to enable tree shaking in bundlers.
- b6dc32a: Fix an iOS Release issue where location request options could be dropped while bridging optional options structs through Nitro's Swift bridge.

## 1.2.4

### Patch Changes

- a282f25: Fix iOS heading firehose: default `headingFilter` to 1° (Apple's documented default) instead of 0°.

  Before this fix, callers who didn't supply `headingFilter` (or whose options didn't reach native) hit `kCLHeadingFilterNone` (-1) — every CLHeading tick fired the success callback, producing sub-degree firehose updates on a stationary device.

## 1.2.3

### Patch Changes

- e8dec33: Fix iOS build error caused by ambiguous `abs` overload in `angularDistance`. Qualify with `Swift.abs(...)` so the compiler picks the generic signed-numeric overload instead of conflicting with Foundation's `fabs`.

## 1.2.2

### Patch Changes

- a1f42d6: Improve launch-readiness docs and npm metadata with clearer positioning,
  compatibility coverage, Android reliability guidance, Expo development build
  notes, benchmark scope, and migration/Directory preparation guides.

## 1.2.1

### Patch Changes

- 043e788: Clarify that Android `locationProvider: "auto"` currently uses the platform `LocationManager` by default, while `playServices` explicitly opts into Google Play Services fused location.
- 3842d7a: Add an Agent Skills-compatible API migration playbook with a package-manager-aware compat bootstrap script for migrations from legacy geolocation APIs.

## 1.2.0

### Minor Changes

- efc25f1: Add platform-specific accuracy presets to the API while preserving `enableHighAccuracy`.
  Android now supports `high`, `balanced`, `low`, and `passive` presets, and iOS supports Core Location accuracy presets including `bestForNavigation`, `nearestTenMeters`, and `reduced`.
  `enableHighAccuracy` is now deprecated for the API in favor of explicit accuracy presets.
- 93c2ce2: Add Android provider/settings APIs: `hasServicesEnabled()`, `getProviderStatus()`, and `requestLocationSettings(options?)`. Android now checks native provider state and uses Google Play Services `SettingsClient` to show the system settings resolution dialog when high-accuracy location requirements are not satisfied.
- d54aa44: Add optional `mocked` and `provider` metadata to location responses with Android and iOS native mappings.
  Add `GeolocationConfiguration` as the preferred API configuration type while preserving a deprecated compatibility alias.
  Keep the Compat API response shape unchanged for the drop-in replacement contract.
  Normalize missing native coordinate values to explicit `null` unions and include the same metadata in Rozenite DevTools mock responses.
- 5bd6b3e: Add `geocode(address)` and `reverseGeocode(coords)`, backed by Android `Geocoder` and iOS `CLGeocoder` in the same package.
- cca38f3: Add explicit cached-position access with `getLastKnownPosition(options?)`, iOS location tuning options, and precise/reduced accuracy authorization APIs.
- 48e70a6: Add `getLocationAvailability()`, heading APIs (`getHeading()` and `watchHeading()`), and selected Android request controls for granularity, accurate initial updates, update age/delay, and maximum watch updates.
- b5efa00: Extend the location error contract with `INTERNAL_ERROR`, `PLAY_SERVICE_NOT_AVAILABLE`, and `SETTINGS_NOT_SATISFIED`. Native code now sends structured `{ code, message }` error classification directly to both callbacks and public Promise rejections, while preserving the `/compat` callback error shape.
- a27ca39: Avoid blocking the UI thread when Android resolves provider status after a successful location settings request by checking Google Location Accuracy asynchronously.

### Patch Changes

- dd45dda: Align release validation documentation with the v1.2 native geolocation flows and use a deterministic geocoding fixture in examples.

## 1.1.4

### Patch Changes

- f1ec8fb: Add README to the npm package.

## 1.1.3

### Patch Changes

- b84154b: Guard geolocation devtools activation behind React Native `__DEV__`.

## 1.1.2

### Patch Changes

- 93d92a0: fix: Android coarse-only location handling

## 1.1.1

### Patch Changes

- 2d30232: Change the package license to MIT.

## 1.1.0

### Minor Changes

- 322af9c: Update the package for Nitro Modules 0.35.

  - Regenerate `nitrogen/generated/**` with Nitro 0.35-compatible bindings
  - Update Android JNI bootstrap to use `facebook::jni::initialize(...)` and `registerAllNatives()`
  - Relax the `react-native-nitro-modules` peer dependency range to `*`

## 1.0.0

### Major Changes

- 2e9da67: feat: E2E, unlicense license

## 0.5.0

### Minor Changes

- ebda398: feat: devtools
- 37c6d36: docs: devtools package name

### Patch Changes

- 0c7b851: docs: delete comming soon

## 0.4.0

### Minor Changes

- 1e5c2a1: feat: change API hook to functon

## 0.3.0

### Minor Changes

- bd454a9: docs: update

### Patch Changes

- c8f4d44: feat: stateless

## 0.2.0

### Minor Changes

- 4691c54: feat: version update for nitro-modules (0.29.6 -> 0.32.0)
- 52ae0d1: feat: functional API
- f20e92f: docs: update
- a628093: chore: type alias variant_nulltype_double
- db27c99: feat: origin method to compat(drop in)

## 0.1.2

### Patch Changes

- 4751d9e: delete README.md
- 9340af5: improve IOS performance - delete queueing in delegate, use pure loginc
