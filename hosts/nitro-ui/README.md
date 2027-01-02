# @react-native-nitro-geolocation/nitro-ui

Native geolocation for NitroUI 0.3–0.8 on iOS 16+ and Android API 26+.
This prerelease includes foreground location, heading, geocoding, background
tracking and the callback API in one package. React Native apps use
[the React Native packages](https://github.com/jingjing2222/react-native-nitro-geolocation#readme).

## Install in a NitroUI app

```sh
bun add --exact @react-native-nitro-geolocation/nitro-ui@next
bun run nitro-ui prepare
```

NitroUI discovers the bare module and registers its Android Activity initializer.
Configure permissions before rebuilding the native app.

- **iOS** (Xcode 27) — Add `NSLocationWhenInUseUsageDescription` to
  `Info.plist`. This package also links Core Motion for activity tracking,
  so include `NSMotionUsageDescription` when shipping.
- **Android** — Declare `android.permission.ACCESS_COARSE_LOCATION` and
  `android.permission.ACCESS_FINE_LOCATION` in `AndroidManifest.xml`.
- **Background tracking** — Follow the additional native setup for
  [iOS](https://react-native-nitro-geolocation.pages.dev/v3/background/setup-ios)
  and [Android](https://react-native-nitro-geolocation.pages.dev/v3/background/setup-android).
  Use the `/background` entry point of this package.

## Read a position

Call this function from a user action after explaining why the app needs location.

```ts
import {
  getCurrentPosition,
  requestPermission,
} from "@react-native-nitro-geolocation/nitro-ui";

async function showPosition() {
  if ((await requestPermission()) !== "granted") return;
  const { coords } = await getCurrentPosition();
  console.log(coords.latitude, coords.longitude);
}
```

Use `@react-native-nitro-geolocation/nitro-ui/compat` for the callback API or
`@react-native-nitro-geolocation/nitro-ui/background` for tracking and geofences.
React Native's Headless JS task registration is unavailable in NitroUI.
Subscribe while the JS runtime is active and read stored events when the app returns.

## Development

From `hosts/nitro-ui` in the repository, run `npm ci && npm pack`, then
`npm run typecheck`. Packing combines sources from both React Native packages
with the adapters in `overrides/` and generates the Nitro 1 bindings. NitroUI
0.3–0.8 uses Nitro Core `1.0.0-alpha.nightly.137.gd4793c40b8b8`. Keep Nitrogen
on the same version.

To test a checkout, replace the first install command with
`bun add /path/to/package.tgz` using the file from `npm pack`.
Release maintainers can verify the tarball and dist-tag with
`npm run publish:next -- --dry-run`.
