# react-native-nitro-geolocation

[![NPM](https://img.shields.io/npm/v/react-native-nitro-geolocation)](https://www.npmjs.com/package/react-native-nitro-geolocation)

**Nitro-powered geolocation for React Native apps**

A native iOS/Android geolocation module for React Native 0.75+ apps using the
New Architecture and Nitro Modules. Start by replacing
[`@react-native-community/geolocation`](https://github.com/michalchudziak/react-native-geolocation)
with `/compat`, then move to the typed API when you are ready.
Version 3 ships foreground location and `/compat` with web support. Native
tracking, geofencing, recovery, Headless JS and HTTP sync live in
[`@react-native-nitro-geolocation/background`](https://www.npmjs.com/package/@react-native-nitro-geolocation/background).
Use either package alone or install both. Remove any 2.x copy and rebuild when
[migrating from 2.x](https://react-native-nitro-geolocation.pages.dev/v3/guide/upgrade-from-v2).

`watchProviderStatus(callback)` reports native authorization changes
through `status.authorizationStatus` (`always`, `whenInUse`, `denied`,
`restricted`, or `undetermined`). Clean up with `unwatch(token)`.

- 🎯 **Simple functional API** — Direct function calls, no complex abstractions
- ⚡ **JSI-powered performance** — Direct native calls without Bridge overhead
- 🔁 **Compat API** — Drop-in compatible with the core native community API
- 🧹 **Hook cleanup** — `useWatchPosition` removes its own subscription on unmount
- 📱 **Consistent behavior** across iOS and Android
- 🛠️ **DevTools Plugin** — Mock locations with interactive map (Rozenite)

![react-native-nitro-geolocation](https://raw.githubusercontent.com/jingjing2222/react-native-nitro-geolocation/main/demo.gif)

---

## NitroUI

For NitroUI 0.3–0.8 apps, install the separate [NitroUI prerelease](./hosts/nitro-ui/README.md).
It includes foreground location, `/compat` and `/background` in one package.

```sh
bun add --exact @react-native-nitro-geolocation/nitro-ui@next
bun run nitro-ui prepare
```

Set up location permissions and rebuild the native app.

## 📘 Documentation

Full documentation available at:
👉 [https://react-native-nitro-geolocation.pages.dev](https://react-native-nitro-geolocation.pages.dev/v3/)

---

## When should I use this?

| Use case | Recommendation |
|---|---|
| Bare React Native 0.75+ app with New Architecture/Nitro enabled | Use Nitro Geolocation |
| Migrating from `@react-native-community/geolocation` | Start with `/compat` |
| New Architecture / Nitro-based app | Recommended |
| Expo development build or custom native build | Supported with native setup |
| Expo managed app without native rebuild | Use `expo-location` |
| Web support required | Use the package import or `/compat` callback API |
| Full background tracking / geofencing | Use `@react-native-nitro-geolocation/background` |

Web support is available for the package import and the `/compat`
subpath. Browser builds resolve both entries to implementations backed by
`navigator.geolocation` and do not load Nitro native bindings. Background
location remains native-only.

---

## 🧭 Introduction

Choose from three APIs across the two packages.

### 1. API (Recommended)

**Simple functional API** with direct calls and a single hook for tracking:

```tsx
import {
  setConfiguration,
  requestPermission,
  getCurrentPosition,
} from "react-native-nitro-geolocation";

setConfiguration({
  authorizationLevel: "whenInUse",
  locationProvider: "auto",
});

const status = await requestPermission();

if (status === "granted") {
  const position = await getCurrentPosition({
    accuracy: { android: "high", ios: "best" },
    timeout: 15_000,
  });
  console.log(position.metadata);
  // { source, age, quality, staleReason? }
}
```

Foreground responses include optional observational metadata for the
delivery source, age, horizontal-accuracy quality band, and stale reason. This
metadata never causes the library to reject a stale or low-accuracy position;
applications can apply their own policy. The `/compat` response shape is
unchanged.

See the [API guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/api)
for watches, geocoding, heading, cached reads, Android settings, and iOS
accuracy authorization.

### 2. Compat API (Compatibility)

Drop-in compatible with the core native
`@react-native-community/geolocation` API:

```tsx
import Geolocation from "react-native-nitro-geolocation/compat";

Geolocation.getCurrentPosition(
  (position) => console.log(position),
  (error) => console.error(error),
  { enableHighAccuracy: true }
);

const watchId = Geolocation.watchPosition((position) => console.log(position));
Geolocation.clearWatch(watchId);
```

The `/compat` subpath covers the core native community API, including
`setRNConfiguration`, `requestAuthorization`, `getCurrentPosition`,
`watchPosition`, `clearWatch`, and `stopObserving`. It also has a browser entry
for callback-style foreground geolocation. See the
[Compat API guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/compat-api)
for the full compatibility matrix and option notes.

### 3. Background API

Native background tracking, geofencing, activity events, Android Headless JS,
HTTP sync, stored event recovery, and silent-delivery diagnosis should use the
standalone `@react-native-nitro-geolocation/background` package.

```bash
yarn add react-native-nitro-modules @react-native-nitro-geolocation/background@1.0.1
```

Background location is native-only. Browser builds expose unsupported stubs so
web bundles can still import shared code safely. Start with the
[Background Location guide](https://react-native-nitro-geolocation.pages.dev/v3/background/overview)
for permissions, start/stop, geofencing, storage recovery, and native sync.
Use `diagnoseBackgroundLocation()` from that package to turn the raw
background status into actionable issues when delivery is silent.

---

## ⚡ Quick Start

### 1. Installation

```bash
# Install Nitro core and Geolocation module
yarn add react-native-nitro-modules react-native-nitro-geolocation@3.0.0

# or using npm
npm install react-native-nitro-modules react-native-nitro-geolocation@3.0.0
```

Rebuild your native app:

```bash
cd ios && bundle exec pod install
```

Use `pod install` directly when your app does not check in a `Gemfile`.
React Native 0.87.x can use the experimental precompiled Swift Package Manager
path with Nitro Modules 0.37.1 and an app configuration helper. CocoaPods
remains the recommended production path; follow the
[Swift Package Manager guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/swift-package-manager)
exactly before converting an RN 0.87 app.

After configuring the native projects, inspect the installation without
changing any files:

```bash
yarn nitro-geolocation doctor
```

Use `nitro-geolocation doctor --project apps/mobile --json` for monorepos or
CI. Missing generated native folders are warnings; rerun it after native
generation to verify permissions and usage descriptions.

Expo development builds can opt into native permission generation by listing
`react-native-nitro-geolocation` in the app config `plugins` array. Installation
alone does not mutate native files. See the
[Expo development build guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/expo-development-build)
for foreground and explicit background options.

Before release, review the project's [privacy statement](./PRIVACY.md) and the
[privacy and compliance guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/privacy-compliance)
for runtime data flows, permission disclosures, dependency inventory, SBOM, and
scanner guidance.

Released npm builds try to use the matching GitHub Release prebuilts first:
Android downloads the release AAR and reuses its native `.so` files, while iOS
downloads the release XCFramework. If the prebuilt asset is unavailable, the
native source build is used automatically. Android prebuilts are used only when
the app's React Native and Nitro Modules major/minor versions match the release
asset build. To force source builds, set `NITRO_GEOLOCATION_USE_PREBUILT=0`.

---

### 2. iOS Setup

Add permissions to your **Info.plist**:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>This app requires access to your location while it's in use.</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app requires access to your location at all times.</string>
```

For background tracking, also enable the `location` background mode in
`UIBackgroundModes`.

---

### 3. Android Setup

Add permissions to **AndroidManifest.xml**:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

The foreground package adds no Android services or receivers. See the
[Android background setup guide](https://react-native-nitro-geolocation.pages.dev/v3/background/setup-android)
if your app uses background tracking.

---

### 4. DevTools Plugin

Use the Rozenite DevTools plugin to mock locations during development with an
interactive map. It works with the package import.

![DevTools Plugin Demo](https://raw.githubusercontent.com/jingjing2222/react-native-nitro-geolocation/main/devtools.gif)

```bash
yarn add @react-native-nitro-geolocation/rozenite-plugin
```

```tsx
import {
  createPosition,
  useGeolocationDevTools,
} from "@react-native-nitro-geolocation/rozenite-plugin";

function App() {
  useGeolocationDevTools({
    initialPosition: createPosition("Seoul, South Korea"),
  });

  return <RootNavigator />;
}
```

The plugin requires Rozenite 2.2 or newer in your app. See the
[DevTools Plugin guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/devtools)
for setup, presets, troubleshooting, and the demo.

---

### 5. Continue In The Docs

Use the docs site for the detailed flows:

- [Quick Start](https://react-native-nitro-geolocation.pages.dev/v3/guide/quick-start) - install, set native permissions, and read your first location.
- [Swift Package Manager](https://react-native-nitro-geolocation.pages.dev/v3/guide/swift-package-manager) - RN 0.87 compatibility and migration gate.
- [API](https://react-native-nitro-geolocation.pages.dev/v3/guide/api) - accuracy presets, watches, Android settings, cached reads, geocoding, heading, and iOS accuracy authorization.
- [Compat API](https://react-native-nitro-geolocation.pages.dev/v3/guide/compat-api) - callback compatibility and web behavior.
- [Background Location](https://react-native-nitro-geolocation.pages.dev/v3/background/overview) - native background tracking, geofencing, storage recovery, Headless JS, HTTP sync, and delivery diagnosis.
- [Migration Assistance](https://react-native-nitro-geolocation.pages.dev/v3/guide/migration-assistance) - choose the community or service migration path.
- [Expo Development Builds](https://react-native-nitro-geolocation.pages.dev/v3/guide/expo-development-build) - use the package in Expo custom native builds.
- [DevTools Plugin](https://react-native-nitro-geolocation.pages.dev/v3/guide/devtools) - mock locations during development.

## 📖 Learn More

- [Introduction](https://react-native-nitro-geolocation.pages.dev/v3/guide/)
- [Quick Start Guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/quick-start)
- [Swift Package Manager Guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/swift-package-manager)
- [API Reference](https://react-native-nitro-geolocation.pages.dev/v3/guide/api)
- [Compat API Reference](https://react-native-nitro-geolocation.pages.dev/v3/guide/compat-api)
- [Migration Skills](https://react-native-nitro-geolocation.pages.dev/v3/guide/migration-assistance)
- [Community Migration](https://react-native-nitro-geolocation.pages.dev/v3/guide/community-migration)
- [Service Migration](https://react-native-nitro-geolocation.pages.dev/v3/guide/service-migration)
- [Expo Development Build Guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/expo-development-build)
- [DevTools Plugin Guide](https://react-native-nitro-geolocation.pages.dev/v3/guide/devtools)
- [Why Nitro Module?](https://react-native-nitro-geolocation.pages.dev/v3/guide/why-nitro-module)
- [Benchmark Results](https://react-native-nitro-geolocation.pages.dev/v3/guide/benchmark)

---

## License

MIT License.
