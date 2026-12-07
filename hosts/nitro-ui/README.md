# @react-native-nitro-geolocation/nitro-ui

Native geolocation for NitroUI on iOS 16+ and Android API 26+. The package shares the React Native library's location, heading, geocoding, background tracking, and compatibility APIs.

From the repository, run `npm ci && npm pack` in `hosts/nitro-ui`. Install the resulting tarball in a NitroUI 0.3 or 0.4 app using `bun add /path/to/package.tgz`, run `bun run nitro-ui prepare`, and rebuild the app. NitroUI discovers the bare module and installs its Android Activity initializer automatically. Building for iOS requires Xcode 27.

Declare the app's location usage descriptions in Info.plist and the coarse/fine location permissions in AndroidManifest.xml before requesting permission. Background location also requires the platform-specific permissions and capabilities described in the [setup guide](https://react-native-nitro-geolocation.pages.dev).

```ts
import {
  getCurrentPosition,
  requestPermission,
} from "@react-native-nitro-geolocation/nitro-ui";

if ((await requestPermission()) === "granted") {
  const position = await getCurrentPosition();
  console.log(position.coords.latitude, position.coords.longitude);
}
```

Use the `/compat` entry point for the callback-style API or `/background` for background tracking. React Native's Headless JS task registration is specific to the React Native package. In NitroUI, subscribe while the JS runtime is active and read stored background events when the app returns.

## Development

The React Native package owns the shared sources. `npm run prepare:sources` materializes them with the NitroUI adapters in `overrides/` and generates the Nitro 1 bindings. Run `npm run typecheck` to check the result. `npm pack` runs source generation automatically.
