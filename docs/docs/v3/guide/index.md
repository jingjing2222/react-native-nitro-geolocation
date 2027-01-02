---
title: Choose your path
description: Pick the shortest React Native Nitro Geolocation 3.x path for a new app, migration, Expo build, or background integration.
---

# Choose your path

Choose a path for the foreground package, the background package or both.

| I want to… | Start here | Outcome |
| --- | --- | --- |
| Add foreground location to a new app | [Install and get a location](./quick-start.md) | A foreground-only screen that renders coordinates |
| Upgrade Nitro Geolocation 2.x | [Upgrade from 2.x](./upgrade-from-v2.md) | The native packages and permission workflow for your app |
| Upgrade Nitro Geolocation 1.x | [Upgrade from 1.x](./upgrade-from-v1.md) | All eight 2.0 breaking changes reviewed and tested |
| Replace `@react-native-community/geolocation` | [Community migration](./community-migration.md) | `/compat` first, then optionally adopt direct functions and hooks |
| Replace `react-native-geolocation-service` | [Service migration](./service-migration.md) | Named imports from the package |
| Use an Expo app | [Expo development builds](./expo-development-build.md) | A custom native build; Expo Go is not supported |
| Use a NitroUI app | [NitroUI prerelease](https://github.com/jingjing2222/react-native-nitro-geolocation/tree/main/hosts/nitro-ui) | One NitroUI package for foreground location, `/compat` and `/background` |
| Track when the app is not active | [Background Location](../background/overview.md) | Native background tracking with platform-specific setup |
| Evaluate release readiness | [Release readiness](./release-readiness.md) | Tested-stack, release-policy, and ship-checklist review |
| Diagnose an existing integration | [Troubleshooting](./troubleshooting.md) | A readiness snapshot and a useful issue report |

## Choose an API surface

Use the foreground package, the background package or both. Neither depends on the other.

| Surface | Import | Best for | Platform boundary |
| --- | --- | --- | --- |
| **Functions and hooks** | `react-native-nitro-geolocation` | New foreground code, Promise APIs, typed readiness, React watches | Native and web foreground |
| **Compatibility API** | `react-native-nitro-geolocation/compat` | A controlled migration from the core community callback API | Native and web foreground |
| **Background API** | `@react-native-nitro-geolocation/background` | Tracking, geofencing, persistence, Headless JS, and native sync | Native only; web imports return unsupported results |

`/compat` preserves the core callback methods and numeric error contract. It is
a migration-friendly API-shape path, not a promise that every legacy global,
default, or platform-specific option behaves identically. Review the
[compatibility matrix](./compat-api.md#compatibility-scope) before shipping.

## Check the support boundary

- React Native 0.75 or newer with New Architecture and Nitro Modules is
  required for native apps.
- Bare React Native and Expo development/custom native builds are supported.
  Expo Go is not supported.
- CocoaPods is the recommended production iOS dependency path. React Native
  0.87.x SwiftPM-only projects have an experimental precompiled integration;
  use the exact compatibility matrix in the Swift Package Manager guide.
- Both foreground APIs support browser builds through
  `navigator.geolocation`. Background Location is native-only.
- Android and iOS share public contracts but retain documented OS behavior and
  reliability limits.

The peer range describes where installation is allowed; it is broader than the
single reference combination continuously exercised by this repository. See
[Release readiness](./release-readiness.md) for the declared and tested scopes.

## Release expectations

Install an exact version when reproducing or approving behavior:

```bash
yarn add react-native-nitro-modules@0.35.10 react-native-nitro-geolocation@3.0.0
```

Pin exact versions in a production lockfile. Keep a tested 2.x native build
and its matching JavaScript bundle until the [upgrade checklist](./upgrade-from-v2.md)
and [release checklist](./release-readiness.md#ship-checklist) pass in your app.

## Next action

For a new integration, continue to [Install and get a location](./quick-start.md).
For any existing Nitro Geolocation 1.x app, start with
[Upgrade from 1.x](./upgrade-from-v1.md) before opening the API reference.
