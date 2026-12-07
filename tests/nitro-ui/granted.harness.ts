import {
  type GeolocationResponse,
  checkPermission,
  getActiveWatches,
  getCurrentPosition,
  getLastKnownPosition,
  hasServicesEnabled,
  setConfiguration,
  unwatch,
  watchPosition
} from "@react-native-nitro-geolocation/nitro-ui";
import {
  addGeofences,
  checkBackgroundPermission,
  clearStoredBackgroundLocations,
  configureBackgroundLocation,
  getBackgroundConfiguration,
  getBackgroundLocationStatus,
  getRegisteredGeofences,
  getStoredBackgroundLocations,
  removeGeofences,
  resetBackgroundLocation,
  startBackgroundLocation,
  stopBackgroundLocation
} from "@react-native-nitro-geolocation/nitro-ui/background";
import compat, {
  type GeolocationResponse as CompatPosition
} from "@react-native-nitro-geolocation/nitro-ui/compat";
import { expect, it, waitFor } from "nitro-ui-harness";

function expectTestLocation(
  position: { coords: { latitude: number; longitude: number } } | undefined
) {
  expect(position?.coords.latitude).toBeCloseTo(37.42, 3);
  expect(position?.coords.longitude).toBeCloseTo(-122.08, 3);
}
const options = {
  accuracy: { ios: "best", android: "high" },
  maximumAge: 0,
  timeout: 20000,
  distanceFilter: 0
} as const;

it("reads and caches a native fix and releases a position watch", async () => {
  setConfiguration({ locationProvider: "android" });
  expect(await checkPermission()).toBe("granted");
  expect(await hasServicesEnabled()).toBe(true);
  expectTestLocation(await getCurrentPosition(options));
  expectTestLocation(getLastKnownPosition());
  let token: string | undefined;
  try {
    const position = await new Promise<GeolocationResponse>(
      (resolve, reject) => {
        token = watchPosition(resolve, reject, options);
      }
    );
    expectTestLocation(position);
    expect(getActiveWatches().map((watch) => watch.token)).toContain(token);
  } finally {
    if (token !== undefined) unwatch(token);
  }
  expect(getActiveWatches().map((watch) => watch.token)).not.toContain(token);
});

it("delivers the native fix to the compatibility callback", async () => {
  compat.setRNConfiguration({
    skipPermissionRequests: true,
    locationProvider: "android"
  });
  expectTestLocation(
    await new Promise<CompatPosition>((resolve, reject) => {
      compat.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      });
    })
  );
});

it("starts tracking, persists a native location and stops tracking", async () => {
  expect((await checkBackgroundPermission()).foreground).toBe("granted");
  try {
    await configureBackgroundLocation({
      trackingMode: "continuous",
      persist: true,
      interval: 1000,
      distanceFilter: 0,
      android: {
        locationProvider: "android",
        foregroundService: {
          notificationTitle: "GeoSmoke",
          notificationText: "Testing location"
        }
      }
    });
    expect((await getBackgroundConfiguration())?.persist).toBe(true);
    await startBackgroundLocation();
    await waitFor(
      async () => {
        expect((await getBackgroundLocationStatus()).isRunning).toBe(true);
        const locations = await getStoredBackgroundLocations({
          includeDelivered: true
        });
        expectTestLocation(locations.at(-1));
      },
      { timeout: 30000, interval: 500 }
    );
    await stopBackgroundLocation();
    expect((await getBackgroundLocationStatus()).isRunning).toBe(false);
    await clearStoredBackgroundLocations();
    expect(
      await getStoredBackgroundLocations({ includeDelivered: true })
    ).toEqual([]);
  } finally {
    await resetBackgroundLocation();
  }
});

it("registers, reads and removes a native geofence", async () => {
  const identifier = "geo-smoke";
  try {
    await addGeofences([
      {
        identifier,
        latitude: 37.42,
        longitude: -122.08,
        radius: 200,
        notifyOnEntry: true,
        notifyOnExit: true
      }
    ]);
    expect(
      (await getRegisteredGeofences()).map((region) => region.identifier)
    ).toContain(identifier);
  } finally {
    await removeGeofences([identifier]);
  }
  expect(
    (await getRegisteredGeofences()).map((region) => region.identifier)
  ).not.toContain(identifier);
});
