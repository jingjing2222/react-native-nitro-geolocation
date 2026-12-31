import type { CompatGeolocationConfigurationInternal } from "../NitroGeolocationCompat.nitro";
import { NitroGeolocationHybridCompatObject } from "../NitroGeolocationCompatModule";
import type { CompatGeolocationConfiguration } from "../publicTypes";

// Mapping layer: convert "android" to "android_platform" for C++
function mapConfigToInternal(
  config: CompatGeolocationConfiguration
): CompatGeolocationConfigurationInternal {
  return {
    skipPermissionRequests: config.skipPermissionRequests,
    authorizationLevel: config.authorizationLevel,
    enableBackgroundLocationUpdates: config.enableBackgroundLocationUpdates,
    locationProvider:
      config.locationProvider === "android"
        ? "android_platform"
        : config.locationProvider
  };
}

export function setRNConfiguration(
  config: CompatGeolocationConfiguration
): void {
  NitroGeolocationHybridCompatObject.setRNConfiguration(
    mapConfigToInternal(config)
  );
}
