# Agent Context Map

Use this map when you need code context for geolocation behavior but do not
need to read generated Nitro files, full app bundles, or every scenario screen.

## Start Here for This Task

Pick the smallest entry point that matches your change:

| Task | Read first | Then read |
| --- | --- | --- |
| Public foreground API behavior | `packages/react-native-nitro-geolocation/src/api/` | `packages/react-native-nitro-geolocation/src/NitroGeolocation.nitro.ts`, then platform files below |
| Active watch snapshots and cleanup semantics | `packages/react-native-nitro-geolocation/src/api/getActiveWatches.ts` | `docs/docs/v3/guide/watch-observability.md`, then platform watch registries |
| Community compatibility behavior | `packages/react-native-nitro-geolocation/src/compat/` | `packages/react-native-nitro-geolocation/src/NitroGeolocationCompat.nitro.ts` |
| Background API shape | `packages/background/src/index.ts` | `packages/background/src/NitroBackgroundLocation.nitro.ts` |
| Android foreground native bug | `packages/react-native-nitro-geolocation/android/src/main/java/com/margelo/nitro/nitrogeolocation/NitroGeolocation.kt` | Nearby Android helper for the specific feature |
| Android background native bug | `packages/background/android/src/main/java/com/margelo/nitro/nitrogeobackground/NitroBackgroundLocation.kt` | `packages/background/android/src/main/java/com/margelo/nitro/nitrogeolocation/background/` |
| iOS foreground native bug | `packages/react-native-nitro-geolocation/ios/NitroGeolocation.swift` | Nearby iOS helper for the specific feature |
| iOS background native bug | `packages/background/ios/NitroBackgroundLocation.swift` | `IOSBackgroundLocationDelegate.swift`, `IOSBackgroundMotion.swift`, `IOSBackgroundHttpSync.swift` |
| iOS lifecycle delegate regression | `tests/ios/IOSBackgroundLocationDelegateContract.swift` | `scripts/test-ios-location-lifecycle.sh`, then `IOSBackgroundLocationDelegate.swift` |
| E2E failure | Matching `examples/v0.81.1/.maestro/*.yaml` file | Matching `examples/v0.81.1/src/screens/*Screen.tsx` file |
| E2E shared UI or selectors | `examples/v0.81.1/src/screens/scenario/` | `examples/v0.81.1/src/App.tsx` for route names |

Avoid these until needed:

- `packages/react-native-nitro-geolocation/nitrogen/generated/**`: generated
  bindings. Read only to debug codegen output.
- `docs/doc_build/**`: generated documentation output.
- `examples/*/node_modules/**`: installed dependencies.
- Full scenario screen sweeps. Use the E2E map below to open only the failing
  flow and its screen.

## Native Responsibility Map

Resolve native paths under `packages/react-native-nitro-geolocation/` for
foreground code and `packages/background/` for background tracking. Android
services and receivers retain their original component names.

### Shared TypeScript Layer

| Area | Responsibility | Main files |
| --- | --- | --- |
| Foreground API | Public wrappers for current position, watch, permission, provider, geocoding, heading, settings, and availability APIs. | `src/api/`, `src/NitroGeolocation.nitro.ts` |
| Community compatibility API | `@react-native-community/geolocation`-style callbacks and configuration. | `src/compat/`, `src/NitroGeolocationCompat.nitro.ts` |
| Background API | Public background exports, listener narrowing, iOS lifecycle subscriptions, storage methods, geofence helpers, activity recognition helpers, HTTP sync helper, and task registration. | `packages/background/src/index.ts`, `packages/background/src/locationLifecycle.ts`, `packages/background/src/task.ts`, `packages/background/src/types.ts`, `packages/background/src/NitroBackgroundLocation.nitro.ts` |
| Web fallback | Browser geolocation behavior and web E2E support. | `src/web/`, `src/index.web.tsx`, `packages/background/src/index.web.ts` |

### Android Foreground

| Responsibility | Main files |
| --- | --- |
| Nitro foreground module entry point | `android/src/main/java/com/margelo/nitro/nitrogeolocation/NitroGeolocation.kt` |
| Compatibility module entry point | `android/src/main/java/com/margelo/nitro/nitrogeolocation/NitroGeolocationCompat.kt` |
| One-shot current position | `GetCurrentPosition.kt`, `AndroidFusedRequestFactory.kt` |
| Position watch | `WatchPosition.kt`, `AndroidFusedRequestFactory.kt` |
| Permissions | `RequestAuthorization.kt` |
| Options and conversion | `AndroidGeolocationOptions.kt`, `AndroidGeolocationConversions.kt`, `LocationValues.kt` |
| Provider/settings/status | `AndroidLocationSettings.kt`, `AndroidGeolocationErrors.kt` |
| Heading | `AndroidHeadingManager.kt` |

### Android Background

| Responsibility | Main files |
| --- | --- |
| Nitro background module entry point | `android/src/main/java/com/margelo/nitro/nitrogeobackground/NitroBackgroundLocation.kt` |
| Background orchestration | `android/src/main/java/com/margelo/nitro/nitrogeolocation/background/NitroBackgroundLocationController.kt` |
| Foreground service tracking | `NitroBackgroundLocationService.kt`, `NitroBackgroundNotificationFactory.kt` |
| Location delivery and run-scoped PendingIntents | `NitroLocationUpdateReceiver.kt`, `NitroBackgroundPendingIntents.kt` |
| Event fan-out to JS listeners | `NitroBackgroundEventHub.kt` |
| Native persistence | `NitroBackgroundStore.kt`, `AndroidBackgroundSerialization.kt` |
| Background permission contract | `AndroidBackgroundPermissions.kt` |
| Geofencing | `NitroGeofenceReceiver.kt` |
| Android Headless JS | `NitroBackgroundHeadlessTaskService.kt` |
| Start on boot | `NitroBootReceiver.kt` |
| Activity recognition | `NitroActivityRecognitionReceiver.kt` |
| HTTP sync scheduling, serial admission, and batch ownership | `NitroBackgroundSyncCoordinator.kt`, `NitroBackgroundSyncQueue.kt`, `NitroBackgroundSyncGate.kt` |
| HTTP transport and retry | `AndroidBackgroundHttpSync.kt` |

### iOS Foreground

| Responsibility | Main files |
| --- | --- |
| Nitro foreground module entry point | `ios/NitroGeolocation.swift` |
| Compatibility module entry point | `ios/NitroGeolocationCompat.swift` |
| Core Location manager and delegate | `ios/LocationManager.swift`, `ios/IOSGeolocationDelegate.swift` |
| Options and conversion | `ios/IOSGeolocationOptions.swift`, `ios/IOSGeolocationConversions.swift` |
| Error mapping | `ios/IOSGeolocationErrors.swift` |
| Mock/provider metadata | `ios/CLLocation+GeolocationMetadata.swift` |

### iOS Background

| Responsibility | Main files |
| --- | --- |
| Nitro background module, storage, status, geofences, and Core Location start/stop | `ios/NitroBackgroundLocation.swift` |
| Background Core Location pause and app-triggered resume lifecycle delegate | `ios/IOSBackgroundLocationDelegate.swift` |
| Activity recognition conversion | `ios/IOSBackgroundMotion.swift` |
| HTTP sync scheduling, batch ownership, and store marking | `ios/IOSBackgroundSync.swift`, `ios/IOSBackgroundSyncScheduler.swift` |
| HTTP transport and retry | `ios/IOSBackgroundHttpSync.swift` |
| Persistence serialization | `ios/IOSBackgroundSerialization.swift` |

## E2E Scenario File Map

All native E2E flows live in `examples/v0.81.1/.maestro/`. Route names and deep
links live in `examples/v0.81.1/src/App.tsx`. Shared selectors, result blocks,
permission helpers, and location assertions live in
`examples/v0.81.1/src/screens/scenario/`.

| Flow | Maestro file | App screen |
| --- | --- | --- |
| Master native smoke suite | `all-tests.yaml` | Multiple screens |
| Permission check/request | `permission-check.yaml` | `PermissionCheckScreen.tsx` |
| Current position | `current-position.yaml` | `CurrentPositionScreen.tsx` |
| Watch position | `watch-position.yaml` | `WatchPositionScreen.tsx` |
| Location simulation | `location-simulation.yaml` | `LocationSimulationScreen.tsx` |
| Accuracy presets | `accuracy-presets.yaml` | `AccuracyPresetsScreen.tsx` |
| Last known position | `last-known-position.yaml` | `LastKnownPositionScreen.tsx` |
| Geocoding and reverse geocoding | `geocoding.yaml` | `GeocodingScreen.tsx` |
| Location availability | `location-availability.yaml` | `LocationAvailabilityScreen.tsx` |
| Heading dispatcher | `heading.yaml` | `HeadingScreen.tsx` |
| Android heading | `heading-android.yaml` | `HeadingScreen.tsx` |
| iOS heading | `heading-ios.yaml` | `HeadingScreen.tsx` |
| Android request options | `android-request-options.yaml` | `AndroidRequestOptionsScreen.tsx` |
| Android provider selection | `android-provider-selection.yaml` | `AndroidRequestOptionsScreen.tsx` |
| Android provider settings | `provider-settings.yaml`, `provider-settings-not-ready.yaml` | `ProviderSettingsScreen.tsx` |
| GPS-only / offline recipe | `gps-only-recipe.yaml`, `gps-only-recipe-coarse.yaml`, runner-orchestrated `gps-only-recipe-stale-readiness-prepare.yaml` + `gps-only-recipe-stale-readiness-verify.yaml`, `gps-only-recipe-not-ready.yaml`, `gps-offline-emulator.yaml`, `gps-offline-physical.yaml` | `GpsOfflineRecipeScreen.tsx` |
| iOS location tuning | `ios-location-tuning.yaml` | `IOSLocationTuningScreen.tsx` |
| iOS accuracy authorization | `ios-accuracy-authorization.yaml` | `IOSAccuracyAuthorizationScreen.tsx` |
| iOS release bridge options | `ios-release-options-bridge.yaml` | `IOSReleaseOptionsBridgeScreen.tsx` |
| iOS Core Location lifecycle listener | `location-lifecycle.yaml` | `IOSLocationLifecycleScreen.tsx` |
| Issue 67 coarse Android location | `issue-67-android-coarse-location.yaml` | `Issue67Screen.tsx` |
| Background API smoke | `background-e2e.yaml` | `BackgroundE2EScreen.tsx` |
| Android long-run background | `background-long-run-android.yaml` | `LongRunBackgroundE2EScreen.tsx`, `backgroundLongRunTask.ts` |
| Android long-run reboot arming | `background-long-run-android-arm-reboot.yaml` | `LongRunBackgroundE2EScreen.tsx` |
| Android long-run reboot route drive | `background-long-run-android-reboot-drive.yaml` | Native store proof only; the app remains backgrounded |
| Android long-run reboot proof | `background-long-run-android-reboot.yaml` | `LongRunBackgroundE2EScreen.tsx`, `backgroundLongRunTask.ts` |
| Long-run cleanup | `background-long-run-cleanup.yaml` | `LongRunBackgroundE2EScreen.tsx` |
| iOS long-run background | `background-long-run-ios.yaml` | `LongRunBackgroundE2EScreen.tsx` |
| Mocked metadata Android true | `mocked-metadata-android-true.yaml` | `MockedMetadataScreen.tsx` |
| Mocked metadata Android false | `mocked-metadata-android-false.yaml` | `MockedMetadataScreen.tsx` |
| Mocked metadata iOS true | `mocked-metadata-ios-true.yaml` | `MockedMetadataScreen.tsx` |
| Mocked metadata iOS false | `mocked-metadata-ios-false.yaml` | `MockedMetadataScreen.tsx` |
| API errors | `api-errors.yaml` | `ApiErrorsScreen.tsx` |
| Community compatibility API | `compat-api.yaml` | `CompatScreen.tsx` |
| Web E2E available path | `web-e2e.yaml` | `WebE2EScreen.tsx`, `examples/web-e2e/` |
| Web E2E unavailable path | `web-e2e-unavailable.yaml` | `WebE2EScreen.tsx`, `examples/web-e2e/` |

## E2E Command Map

Run from repo root with the matching workspace script:

| Target | Command |
| --- | --- |
| Android native smoke suite | `yarn workspace react-native-nitro-geolocation-example test:e2e:android` |
| Android GPS/offline verification | `yarn workspace react-native-nitro-geolocation-example test:e2e:gps-offline:android` |
| iOS native smoke suite | `yarn workspace react-native-nitro-geolocation-example test:e2e:ios` |
| Android long-run background | `yarn workspace react-native-nitro-geolocation-example test:e2e:background-long-run:android` |
| Android long-run background with reboot | `RUN_REBOOT=1 yarn workspace react-native-nitro-geolocation-example test:e2e:background-long-run:android` |
| iOS long-run background | `yarn workspace react-native-nitro-geolocation-example test:e2e:background-long-run:ios` |
| Android web E2E | `yarn workspace react-native-nitro-geolocation-example test:e2e:web:android` |
| iOS web E2E | `yarn workspace react-native-nitro-geolocation-example test:e2e:web:ios` |

Android `all-tests.yaml` can include live provider-selection checks through
`android-provider-selection.yaml` when `RUN_ANDROID_PROVIDER_SELECTION=1` is
set.
