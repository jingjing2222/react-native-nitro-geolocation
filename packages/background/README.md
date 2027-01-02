# @react-native-nitro-geolocation/background

Native location tracking, geofencing, activity events, stored event recovery,
Android Headless JS and optional HTTP sync for React Native apps.

Using NitroUI? Install the [NitroUI prerelease](https://github.com/jingjing2222/react-native-nitro-geolocation/tree/main/hosts/nitro-ui)
and import tracking APIs from `@react-native-nitro-geolocation/nitro-ui/background`.

```bash
yarn add react-native-nitro-modules @react-native-nitro-geolocation/background@1.0.1
cd ios && bundle exec pod install
```

Use React Native 0.75+ with the New Architecture. This package runs independently.
Add `react-native-nitro-geolocation@3.0.0` only for foreground APIs or `/compat`.
Remove any 2.x installation before adding this package to avoid duplicate native
registrations. Rebuild the app after changing native dependencies.

## Set up the app

- On [iOS](https://react-native-nitro-geolocation.pages.dev/v3/background/setup-ios),
  configure usage descriptions, the location background mode and any motion
  disclosure required by your build.
- On [Android](https://react-native-nitro-geolocation.pages.dev/v3/background/setup-android),
  review the merged manifest, request runtime permissions and configure the
  tracking notification.
- For [Expo development builds](https://react-native-nitro-geolocation.pages.dev/v3/guide/expo-development-build),
  add `@react-native-nitro-geolocation/background` to `plugins` and rebuild.

After native setup, run `yarn nitro-background-location doctor` to find missing
usage descriptions and conflicting native registrations.

## Start after permission is granted

```ts
import {
  checkBackgroundPermission,
  onBackgroundEvent,
  startBackgroundLocation,
  stopBackgroundLocation,
} from '@react-native-nitro-geolocation/background';

export async function startTrip() {
  const permission = await checkBackgroundPermission();
  if (permission.nextAction !== 'none') return permission.nextAction;
  await startBackgroundLocation({
    trackingMode: 'continuous',
    distanceFilter: 25,
    persist: true,
    android: {
      foregroundService: {
        notificationTitle: 'Trip in progress',
        notificationText: 'Recording the route for this trip',
      },
    },
  });
  const subscription = onBackgroundEvent(event => console.log(event.type));
  return async () => {
    subscription.remove();
    await stopBackgroundLocation();
  };
}
```

You can call `subscription.remove()` more than once. It skips queued callbacks
for that listener and leaves native tracking active until you stop it.

Use the [permission guide](https://react-native-nitro-geolocation.pages.dev/v3/background/permissions)
to handle each action and recheck access on resume. Use
[storage recovery](https://react-native-nitro-geolocation.pages.dev/v3/background/storage)
when JavaScript was unavailable. Review retention and sync configuration
before collecting real locations. Platform limits apply even with permission.

[Upgrade from 2.x](https://react-native-nitro-geolocation.pages.dev/v3/guide/upgrade-from-v2)
· [Background guide](https://react-native-nitro-geolocation.pages.dev/v3/background/overview)
· [Privacy](https://react-native-nitro-geolocation.pages.dev/v3/guide/privacy-compliance)
