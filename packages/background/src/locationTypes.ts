// Shared Nitro schema structs. Public entry points expose these through the
// package's public type facade.
export type PermissionStatus =
  | "granted"
  | "denied"
  | "restricted"
  | "undetermined";

export type LocationProviderUsed =
  | "fused"
  | "gps"
  | "network"
  | "passive"
  | "unknown"
  /** iOS only: CoreLocation reports that an external accessory, such as a CarPlay vehicle, produced the fix. */
  | "accessory";
export type NullableDouble = number | null;
export type AndroidAccuracyPreset = "high" | "balanced" | "low" | "passive";
export type AndroidGranularity = "permission" | "coarse" | "fine";
export type IOSAccuracyPreset =
  | "bestForNavigation"
  | "best"
  | "nearestTenMeters"
  | "hundredMeters"
  | "kilometer"
  | "threeKilometers"
  | "reduced";
export type AccuracyAuthorization = "full" | "reduced" | "unknown";
export interface LocationAccuracyOptions {
  android?: AndroidAccuracyPreset;
  ios?: IOSAccuracyPreset;
}
export type LocationErrorCode =
  | "internalError"
  | "permissionDenied"
  | "positionUnavailable"
  | "timeout"
  | "playServicesUnavailable"
  | "settingsNotSatisfied";

export interface LocationError {
  code: LocationErrorCode;
  message: string;
}

export interface GeolocationCoordinates {
  latitude: number;
  longitude: number;
  altitude: NullableDouble;
  accuracy: number;
  altitudeAccuracy: NullableDouble;
  heading: NullableDouble;
  speed: NullableDouble;
}

export interface GeolocationResponse {
  coords: GeolocationCoordinates;
  timestamp: number;
  mocked?: boolean;
  provider?: LocationProviderUsed;
}
/** App location authorization scope reported by iOS and Android. */
export type LocationAuthorizationStatus =
  | "undetermined"
  | "denied"
  | "restricted"
  | "whenInUse"
  | "always";

/**
 * Native authorization and provider/settings status.
 *
 * Android includes device-level location services, provider availability, and
 * Google Location Accuracy when Google Play Services exposes it.
 *
 * iOS includes authorization scope, Core Location service availability, and app
 * background location mode. Android-specific provider fields are `undefined` on iOS.
 */
export interface LocationProviderStatus {
  /** App authorization scope reported by the OS. Native only. */
  authorizationStatus?: LocationAuthorizationStatus;

  /** Android system location switch, or iOS Core Location services state. */
  locationServicesEnabled: boolean;

  /** iOS only. Whether UIBackgroundModes contains the location mode. */
  iosBackgroundModeEnabled?: boolean;

  /** Android-only GPS provider availability. Undefined on iOS. */
  gpsAvailable?: boolean;

  /** Android-only network provider availability. Undefined on iOS. */
  networkAvailable?: boolean;

  /** Android-only passive provider availability. Undefined on iOS. */
  passiveAvailable?: boolean;

  /** Android-only Google Play Services availability. Undefined on iOS. */
  googlePlayServicesAvailable?: boolean;

  /**
   * Android-only Google Location Accuracy state when Google Play Services
   * exposes it. Undefined on iOS or when unavailable.
   */
  googleLocationAccuracyEnabled?: boolean;
}
