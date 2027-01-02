---
title: Start and stop tracking
---

# Start and stop tracking

```ts
import {
  checkBackgroundPermission,
  requestBackgroundPermission,
  startBackgroundLocation,
  stopBackgroundLocation,
  onBackgroundLocation,
} from '@react-native-nitro-geolocation/background';

let subscription;

export async function requestAndMaybeStartTracking() {
  const permission = await requestBackgroundPermission();

  if (permission.nextAction !== 'none') {
    // Register an AppState "active" handler and call resumeBackgroundTracking()
    // after the user returns from settings or the authorization prompt settles.
    return;
  }

  await startIfAllowed(permission);
}

export async function resumeBackgroundTracking() {
  const permission = await checkBackgroundPermission();
  await startIfAllowed(permission);
}

async function startIfAllowed(permission) {
  if (permission.foreground === 'granted' && permission.background === 'granted') {
    await startBackgroundLocation({
      trackingMode: 'continuous',
      interval: 10_000,
      fastestInterval: 5_000,
      distanceFilter: 25,
      persist: true,
      android: {
        locationProvider: 'auto',
        foregroundService: {
          notificationTitle: 'Location tracking active',
          notificationText: 'Your location is being recorded',
        },
      },
    });

    subscription?.remove();
    subscription = onBackgroundLocation(console.log);
  }
}

export async function stopTracking() {
  await stopBackgroundLocation();
  subscription?.remove();
  subscription = undefined;
}
```

Call `subscription.remove()` to detach just that listener. Starting with
background 1.0.1, repeated removal is safe and queued callbacks for the removed
listener are ignored. Call `stopBackgroundLocation()` to stop native tracking.

`android.locationProvider` uses the same public values as foreground configuration:
`'auto'`, `'playServices'`, or `'android'`. Use `'android'` to force the
platform `LocationManager`; the Nitro-only `'android_platform'` spelling is not
part of the public API.

Use [Activity Recognition](/background/activity-recognition) before switching to
`trackingMode: 'activityAware'`. Use [Android Setup](/background/setup-android)
before enabling boot restart or changing foreground-service behavior.
