import type {
  AndroidGranularity,
  GeolocationCoordinates,
  LocationAccuracyOptions,
  LocationProviderStatus,
  LocationProviderUsed
} from "./locationTypes";
export type * from "./locationTypes";

export type IOSActivityType =
  | "other"
  | "automotiveNavigation"
  | "fitness"
  | "otherNavigation"
  | "airborne";

/** Options shared by native current-position, cache, and watch operations. */
export interface LocationRequestOptions {
  /** Timeout in milliseconds (default: 600000 / 10 minutes). */
  timeout?: number;
  /** Maximum age of cached location in milliseconds (default: 0). */
  maximumAge?: number;
  /** Platform-specific accuracy preset. */
  accuracy?: LocationAccuracyOptions;
  /** Minimum time interval between updates in milliseconds. */
  interval?: number;
  /** Fastest interval for Android updates. */
  fastestInterval?: number;
  /** Minimum distance change in meters. */
  distanceFilter?: number;
  /** Android location granularity. */
  granularity?: AndroidGranularity;
  /** Wait for a high-accuracy initial Android update. */
  waitForAccurateLocation?: boolean;
  /** Android maximum age for an initial update in milliseconds. */
  maxUpdateAge?: number;
  /** Android maximum batching delay in milliseconds. */
  maxUpdateDelay?: number;
  /** Android maximum number of updates before a watch stops itself. */
  maxUpdates?: number;
  /** Use significant location changes mode on iOS. */
  useSignificantChanges?: boolean;
  /** iOS activity type used to tune Core Location behavior. */
  activityType?: IOSActivityType;
  /** Allow iOS to pause location updates automatically. */
  pausesLocationUpdatesAutomatically?: boolean;
  /** Show the iOS background location indicator. */
  showsBackgroundLocationIndicator?: boolean;
}

/** Android location-settings resolution options. */
export interface LocationSettingsOptions {
  accuracy?: LocationAccuracyOptions;
  interval?: number;
  fastestInterval?: number;
  distanceFilter?: number;
  alwaysShow?: boolean;
  needBle?: boolean;
}

export interface LocationAvailability {
  available: boolean;
  reason?: string;
}

export interface Heading {
  magneticHeading: number;
  trueHeading?: number;
  accuracy?: number;
  timestamp: number;
}

export interface HeadingOptions {
  headingFilter?: number;
}

export type ActiveWatchKind = "position" | "heading";

/** Snapshot entry returned by getActiveWatches(). */
export interface ActiveWatch {
  /** Subscription token accepted by unwatch(). */
  token: string;
  /** Sensor stream owned by the subscription. */
  kind: ActiveWatchKind;
}

export interface GeocodingCoordinates {
  latitude: number;
  longitude: number;
}

export interface GeocodedLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface ReverseGeocodedAddress {
  country?: string;
  region?: string;
  city?: string;
  district?: string;
  street?: string;
  postalCode?: string;
  formattedAddress?: string;
}

/** Expected outcome of a location settings resolution request. */
export type LocationSettingsOutcome =
  | "satisfied"
  | "cancelled"
  | "unavailable"
  | "activityMissing";

/**
 * Deterministic result from `requestLocationSettings()`.
 *
 * Expected platform outcomes resolve through this object. Errors are reserved
 * for failures of the request itself, such as a concurrent request.
 */
export interface LocationSettingsResult {
  outcome: LocationSettingsOutcome;
  providerStatus: LocationProviderStatus;
}

export interface CompatGeolocationResponse {
  coords: GeolocationCoordinates;
  timestamp: number;
}

/** Internal Nitro response used only by explicit Compat metadata calls. */
export interface CompatGeolocationResponseWithMetadataInternal {
  coords: GeolocationCoordinates;
  timestamp: number;
  mocked?: boolean;
  provider: LocationProviderUsed;
}

export interface CompatGeolocationError {
  code: number;
  message: string;
  PERMISSION_DENIED: number;
  POSITION_UNAVAILABLE: number;
  TIMEOUT: number;
}

export interface CompatGeolocationOptions {
  timeout?: number;
  maximumAge?: number;
  enableHighAccuracy?: boolean;
  accuracy?: LocationAccuracyOptions;
  interval?: number;
  fastestInterval?: number;
  distanceFilter?: number;
  useSignificantChanges?: boolean;
  activityType?: IOSActivityType;
  pausesLocationUpdatesAutomatically?: boolean;
  showsBackgroundLocationIndicator?: boolean;
}
