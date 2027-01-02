---
title: Upgrade from 2.x
description: Choose the native packages your app needs, migrate permissions and storage, and verify the rebuilt app.
---

# Upgrade from 2.x

Version 3 separates foreground location and background tracking into independent
native packages. Choose based on what the app does. Each package works with
React Native and Nitro Modules on its own. Neither installs the other.

| App features | Install alongside `react-native-nitro-modules` |
| --- | --- |
| Current position, foreground watches, heading, geocoding or `/compat` | `react-native-nitro-geolocation@3.0.0` |
| Native tracking, geofences, persistence, activity events, Headless JS or HTTP sync | `@react-native-nitro-geolocation/background@1.0.1` |
| Features from both rows | Both packages |

## Change the native dependencies together

Replace or remove the 2.x dependency in the same change that adds the new
background package. A transitive copy of 2.x can also register the old native
object. Check the lockfile, run the [install doctor](./install-doctor.md) and
resolve that copy before rebuilding. A JavaScript-only update cannot perform
this migration.

For a combined app, install both and rerun CocoaPods if applicable.

```bash
yarn add react-native-nitro-modules react-native-nitro-geolocation@3.0.0 @react-native-nitro-geolocation/background@1.0.1
cd ios && bundle exec pod install
```

Keep foreground and `/compat` imports. Move every background import, including
type-only imports, mocks, native task registration and lazy imports.

```diff
- import { onBackgroundEvent } from 'react-native-nitro-geolocation/background';
+ import { onBackgroundEvent } from '@react-native-nitro-geolocation/background';
```

For Expo development builds, remove `enableBackgroundLocation` from the
foreground config plugin. Add the [background plugin](./expo-development-build.md)
only in apps that use it. Review existing native files when removing tracking.
Keep usage descriptions and permissions required by the app's other libraries.

## Retiring background tracking

If you are removing tracking entirely, ship a 2.x update that stops tracking
and activity recognition, unregisters geofences, and processes any unsent
records under your retention policy. Use `resetBackgroundLocation()` only
after recovery because it deletes the saved queue and configuration. Account
for users who skip that update. A foreground-only build cannot drain the
background store.

Apps that keep tracking should skip that cleanup. The new background package
reads the same on-device records, registration identifiers and delivery flags.
Keep the same application ID and signing identity for in-place updates.

## Update the API calls

| 2.x code | Replacement |
| --- | --- |
| `autoRequestPermission` | Call `requestPermission()` explicitly after the user opts in. |
| `requestLocationSettingsDetailed(options)` | Use `requestLocationSettings(options)` and inspect `outcome`. |
| `status.backgroundModeEnabled` | Read `iosBackgroundModeEnabled` for the iOS app setting and `authorizationStatus` for the grant. |
| `needsSettingsRedirect` or `canRequestBackgroundInline` | Use [`nextAction`](../background/permissions.md). Explain settings access and call `openAppLocationSettings()` from a user action. |
| Background `ios.useSignificantChanges: true` | Set `trackingMode: "significantChanges"` on iOS. Keep the existing Android tracking mode. |
| `startActivityRecognition({ stopOnStill, minimumConfidence })` | Move these options to `BackgroundLocationOptions.activityRecognition`. The [standalone call](../background/activity-recognition.md) starts detection and only accepts `interval` in milliseconds on Android. iOS schedules its own updates. |
| `android.requestIgnoreBatteryOptimizations` | Read `status.android?.isIgnoringBatteryOptimizations` from `getBackgroundLocationStatus()`. Let the user decide whether to change the system setting. |

When displaying [provider status](./api.md#watch-provider-status), read the
authorization scope on both platforms. On Android 10 and later, granting
background access changes `whenInUse` to `always`. On iOS,
`iosBackgroundModeEnabled` can be true even when authorization is `denied`.
Omit that field from Android screens.

If your iOS app combined `activityAware` with `useSignificantChanges: true`,
set `activityRecognition.enabled` to `true` alongside the new tracking mode.
Set `activityRecognition.stopOnStill` to `true` to keep the old default of
pausing while stationary. Preserve an explicit `false` and any existing
`minimumConfidence` value. Restoring saved 2.x options applies this conversion
automatically.

Configuration and start failures reject their promises. Handle both with
`try/catch` or `.catch()`.

With `enabled: true`, `useWatchPosition()` restarts the watch when an option
value changes. Passing a new object with the same values keeps the current
watch. Check `isWatching` after `stopObserving()` or when Android reaches
`maxUpdates`. A transient error can leave the watch active.

[Stored events and locations](../background/storage.md) default to the oldest
100 matching records. Use `order: "desc"` for the newest records. A query with
`limit: 0` returns an empty array. Native sync drains oldest first.

## Verify the upgrade on a device

1. Install the new native build over a 2.x build with unsent records. Check
   recovery before clearing any data. Preserve stable event IDs when retrying.
2. Test a denied permission, return from Settings and recheck the grant.
   Exercise multiple watches and remove each with its own API.
3. For foreground-only apps inspect the merged Android manifest and the
   linked iOS product. Remove obsolete app-owned service declarations, motion
   usage text and background capabilities only if nothing else relies on them.
4. For background apps verify notification actions, start/stop, geofences,
   task registration and [storage recovery](../background/storage.md).
   Keep a matching 2.x native build and JavaScript bundle available for rollback.

NitroUI apps use their host package's existing `/background` path. The package
split described here applies to React Native.
