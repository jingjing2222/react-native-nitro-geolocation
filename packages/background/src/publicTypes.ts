import type {
  AndroidGranularity,
  LocationAccuracyOptions
} from "./locationTypes";
import type {
  ActivityRecognitionOptions,
  AndroidForegroundServiceOptions,
  BackgroundErrorEvent,
  BackgroundEventBase,
  BackgroundHttpSyncEvent,
  BackgroundHttpSyncOptions,
  BackgroundLifecycleEvent,
  BackgroundLocationEvent,
  BackgroundNotificationActionEvent,
  BackgroundProviderChangeEvent,
  BackgroundTrackingMode,
  DetectedActivity,
  GeofenceEvent,
  GeofencingOptions,
  BackgroundPermissionResult as NativeBackgroundPermissionResult,
  IOSBackgroundLocationOptions as NativeIOSBackgroundLocationOptions
} from "./types";

// Keep the background package self-contained: consumers should be able
// to import every named type referenced by its public options, status, and
// event contracts without reaching through the main package entry point.
export type {
  AccuracyAuthorization,
  AndroidAccuracyPreset,
  AndroidGranularity,
  IOSAccuracyPreset,
  LocationAccuracyOptions,
  LocationAuthorizationStatus,
  LocationProviderStatus,
  LocationProviderUsed,
  PermissionStatus
} from "./locationTypes";
export type {
  GeolocationCoordinates,
  GeolocationResponse,
  NullableDouble
} from "./locationTypes";
export type { LocationError, LocationErrorCode } from "./locationTypes";

export type {
  ActivityRecognitionOptions,
  AndroidNotificationAction,
  BackgroundNotificationActionEvent,
  NotificationActionEvent,
  AndroidBackgroundLocationStatus,
  AndroidForegroundServiceOptions,
  BackgroundErrorEvent,
  BackgroundEventBase,
  BackgroundEventType,
  BackgroundHttpMethod,
  BackgroundHttpSyncEvent,
  BackgroundHttpSyncOptions,
  BackgroundHttpSyncResult,
  BackgroundLifecycleEvent,
  BackgroundLocation,
  BackgroundLocationDiagnosis,
  BackgroundLocationEvent,
  BackgroundLocationSource,
  BackgroundLocationState,
  BackgroundLocationStatus,
  BackgroundStorageOrder,
  BackgroundPermissionStatus,
  BackgroundProviderChangeEvent,
  BackgroundSubscription,
  BackgroundTrackingMode,
  BatterySnapshot,
  DetectedActivity,
  DetectedActivityType,
  GeofenceEvent,
  GeofenceRegion,
  GeofenceTransition,
  GeofencingOptions,
  GetStoredBackgroundEventsOptions,
  GetStoredBackgroundLocationsOptions,
  IOSBackgroundActivityType,
  IOSBackgroundLocationStatus,
  LocationLifecycleEvent,
  LocationLifecycleState,
  StoredBackgroundLocation
} from "./types";

export type BackgroundPermissionAction =
  | "none"
  | "requestForeground"
  | "requestBackground"
  | "openSettings"
  | "restricted";

export type BackgroundPermissionResult = Omit<
  NativeBackgroundPermissionResult,
  "canRequestBackgroundInline" | "needsSettingsRedirect"
> & { nextAction: BackgroundPermissionAction };

/** Android provider selection exposed by the public background API. */
export type AndroidBackgroundProvider = "auto" | "playServices" | "android";

/** Supported iOS controls; Core Location's retired deferred-update API is excluded. */
export type IOSBackgroundLocationOptions = Omit<
  NativeIOSBackgroundLocationOptions,
  | "deferredUpdatesDistance"
  | "deferredUpdatesInterval"
  | "useSignificantChanges"
>;

export interface AndroidBackgroundLocationOptions {
  locationProvider?: AndroidBackgroundProvider;
  foregroundService: AndroidForegroundServiceOptions;
  requestNotificationPermission?: boolean;
}

/** Options accepted by background configuration and start operations. */
export interface BackgroundLocationOptions {
  trackingMode?: BackgroundTrackingMode;
  accuracy?: LocationAccuracyOptions;
  granularity?: AndroidGranularity;
  interval?: number;
  fastestInterval?: number;
  distanceFilter?: number;
  maxUpdateDelay?: number;
  waitForAccurateLocation?: boolean;
  persist?: boolean;
  /** Unset uses the native safety cap; `0` selects unbounded storage. */
  maxStoredLocations?: number;
  /** Unset uses the native safety cap; `0` selects unbounded storage. */
  maxStoredEvents?: number;
  stopOnTerminate?: boolean;
  startOnBoot?: boolean;
  android?: AndroidBackgroundLocationOptions;
  ios?: IOSBackgroundLocationOptions;
  /** Android defaults for new registrations and persisted-region restoration. */
  geofencing?: GeofencingOptions;
  activityRecognition?: ActivityRecognitionOptions;
  sync?: BackgroundHttpSyncOptions;
}

/** Options for an explicit `startActivityRecognition()` call. */
export interface StartActivityRecognitionOptions {
  /** Android interval in milliseconds. iOS determines its own cadence. */
  interval?: number;
}

export interface BackgroundGeofenceEvent extends BackgroundEventBase {
  type: "geofence";
  geofence: GeofenceEvent;
}

export interface BackgroundActivityEvent extends BackgroundEventBase {
  type: "activity";
  activity: DetectedActivity;
}

/** Discriminated event delivered by background listeners and tasks. */
export type BackgroundEvent =
  | BackgroundNotificationActionEvent
  | BackgroundLocationEvent
  | BackgroundGeofenceEvent
  | BackgroundActivityEvent
  | BackgroundProviderChangeEvent
  | BackgroundLifecycleEvent
  | BackgroundHttpSyncEvent
  | BackgroundErrorEvent;

export interface StoredBackgroundEvent extends BackgroundEventBase {
  event: BackgroundEvent;
  createdAt: number;
}

export type BackgroundTaskHandler = (
  event: BackgroundEvent
) => void | Promise<void>;
