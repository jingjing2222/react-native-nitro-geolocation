import type {
  AccuracyAuthorization,
  AndroidGranularity,
  LocationAccuracyOptions,
  LocationProviderStatus,
  LocationProviderUsed,
  PermissionStatus
} from "./locationTypes";
import type { GeolocationResponse as SchemaGeolocationResponse } from "./locationTypes";
import type { LocationError } from "./locationTypes";

export type BackgroundPermissionStatus =
  | "granted"
  | "denied"
  | "restricted"
  | "undetermined";

export interface BackgroundPermissionResult {
  foreground: PermissionStatus;
  background: BackgroundPermissionStatus;
  accuracyAuthorization?: AccuracyAuthorization;
  canRequestBackgroundInline?: boolean;
  /** Whether another foreground system prompt is known to be possible. */
  canAskAgain?: boolean;
}

export type BackgroundLocationState =
  | "idle"
  | "starting"
  | "running"
  | "stopping"
  | "stopped"
  | "error";

export interface AndroidBackgroundLocationStatus {
  isForegroundServiceRunning: boolean;
  isIgnoringBatteryOptimizations?: boolean;
  notificationPermission?: PermissionStatus;
}

export interface IOSBackgroundLocationStatus {
  allowsBackgroundLocationUpdates: boolean;
  significantChangesEnabled: boolean;
}

export type LocationLifecycleState = "paused" | "resumed";

export interface LocationLifecycleEvent {
  state: LocationLifecycleState;
  timestamp: number;
}

export interface BackgroundLocationStatus {
  state: BackgroundLocationState;
  isRunning: boolean;
  isConfigured: boolean;
  foregroundPermission: PermissionStatus;
  backgroundPermission: BackgroundPermissionStatus;
  accuracyAuthorization?: AccuracyAuthorization;
  locationServicesEnabled: boolean;
  providerStatus?: LocationProviderStatus;
  storedLocationCount: number;
  storedEventCount: number;
  /** Native recording time of the newest retained background location. */
  lastLocationAt?: number;
  /** Native event time of the newest retained background event. */
  lastEventAt?: number;
  geofenceCount: number;
  android?: AndroidBackgroundLocationStatus;
  ios?: IOSBackgroundLocationStatus;
  lastError?: LocationError;
}

export type BackgroundTrackingMode =
  | "continuous"
  | "significantChanges"
  | "activityAware";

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
  /**
   * Max number of locations retained in the on-device store before older rows are pruned.
   * Unset → a built-in safety cap (the native default). Set to `0` for UNBOUNDED storage.
   */
  maxStoredLocations?: number;
  /**
   * Max number of events retained in the on-device store before older rows are pruned.
   * Unset → a built-in safety cap (the native default). Set to `0` for UNBOUNDED storage.
   */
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

export type AndroidBackgroundProvider =
  | "auto"
  | "playServices"
  | "android_platform";

export interface AndroidBackgroundLocationOptions {
  locationProvider?: AndroidBackgroundProvider;
  foregroundService: AndroidForegroundServiceOptions;
  requestNotificationPermission?: boolean;
}

export interface AndroidForegroundServiceOptions {
  notificationId?: number;
  notificationTitle: string;
  notificationText: string;
  notificationChannelId?: string;
  notificationChannelName?: string;
  notificationChannelDescription?: string;
  notificationIcon?: string;
  /** Android notification accent color, for example `#336699`. Invalid colors are ignored. */
  notificationColor?: string;
  /** Adds a native action that stops this tracking run. Omit to hide the action. */
  stopActionTitle?: string;
  /** Custom Android notification buttons. At most 3 buttons including the stop action. */
  actions?: AndroidNotificationAction[];
}

export interface AndroidNotificationAction {
  /** Stable, non-empty identifier returned in notificationAction events. */
  id: string;
  /** Non-empty label displayed by Android. */
  title: string;
}

export interface NotificationActionEvent {
  actionId: string;
}

export type IOSBackgroundActivityType =
  | "other"
  | "automotiveNavigation"
  | "fitness"
  | "otherNavigation"
  | "airborne";

export interface IOSBackgroundLocationOptions {
  activityType?: IOSBackgroundActivityType;
  pausesLocationUpdatesAutomatically?: boolean;
  showsBackgroundLocationIndicator?: boolean;
  useSignificantChanges?: boolean;
  deferredUpdatesDistance?: number;
  deferredUpdatesInterval?: number;
}

export type BackgroundLocationSource =
  | "foregroundService"
  | "background"
  | "significantChange"
  | "geofence"
  | "deferred"
  | "manual"
  | "unknown";

export interface BatterySnapshot {
  level?: number;
  isCharging?: boolean;
}

export interface BackgroundLocation extends SchemaGeolocationResponse {
  id?: string;
  source: BackgroundLocationSource;
  isFromBackground: boolean;
  provider?: LocationProviderUsed;
  mocked?: boolean;
  recordedAt: number;
  activity?: DetectedActivity;
  battery?: BatterySnapshot;
}

export interface StoredBackgroundLocation extends BackgroundLocation {
  id: string;
  deliveredToJS: boolean;
  synced: boolean;
  createdAt: number;
}

export type BackgroundEventType =
  | "location"
  | "geofence"
  | "activity"
  | "providerChange"
  | "lifecycle"
  | "httpSync"
  | "error"
  | "notificationAction";

export interface BackgroundEventBase {
  id: string;
  type: BackgroundEventType;
  timestamp: number;
  deliveredToJS: boolean;
}

export interface BackgroundLocationEvent extends BackgroundEventBase {
  type: "location";
  location: BackgroundLocation;
}

export interface BackgroundGeofenceEventEnvelope extends BackgroundEventBase {
  type: "geofence";
  geofence: GeofenceEvent;
}

export interface BackgroundActivityEventEnvelope extends BackgroundEventBase {
  type: "activity";
  activity: DetectedActivity;
}

export interface BackgroundProviderChangeEvent extends BackgroundEventBase {
  type: "providerChange";
  providerStatus: LocationProviderStatus;
}

export interface BackgroundLifecycleEvent extends BackgroundEventBase {
  type: "lifecycle";
  lifecycle: LocationLifecycleEvent;
}

export interface BackgroundHttpSyncEvent extends BackgroundEventBase {
  type: "httpSync";
  result: BackgroundHttpSyncResult;
}

export interface BackgroundErrorEvent extends BackgroundEventBase {
  type: "error";
  error: LocationError;
}

export interface BackgroundEventEnvelope extends BackgroundEventBase {
  notificationAction?: NotificationActionEvent;
  location?: BackgroundLocation;
  geofence?: GeofenceEvent;
  activity?: DetectedActivity;
  providerStatus?: LocationProviderStatus;
  lifecycle?: LocationLifecycleEvent;
  result?: BackgroundHttpSyncResult;
  error?: LocationError;
}

export type BackgroundEvent =
  | BackgroundNotificationActionEvent
  | BackgroundLocationEvent
  | BackgroundGeofenceEventEnvelope
  | BackgroundActivityEventEnvelope
  | BackgroundProviderChangeEvent
  | BackgroundLifecycleEvent
  | BackgroundHttpSyncEvent
  | BackgroundErrorEvent;

export interface BackgroundNotificationActionEvent extends BackgroundEventBase {
  type: "notificationAction";
  notificationAction: NotificationActionEvent;
}

export type GeofenceTransition = "enter" | "exit" | "dwell";

export interface GeofenceRegion {
  identifier: string;
  latitude: number;
  longitude: number;
  radius: number;
  notifyOnEntry?: boolean;
  notifyOnExit?: boolean;
  notifyOnDwell?: boolean;
  loiteringDelay?: number;
  expirationDuration?: number;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface GeofencingOptions {
  /** Android-only initial transitions. An empty array disables initial triggers. */
  initialTrigger?: GeofenceTransition[];
  /** Android-only notification responsiveness in milliseconds. */
  notificationResponsiveness?: number;
}

export interface GeofenceEvent {
  region: GeofenceRegion;
  transition: GeofenceTransition;
  location?: BackgroundLocation;
  timestamp: number;
}

export type DetectedActivityType =
  | "still"
  | "walking"
  | "running"
  | "onFoot"
  | "onBicycle"
  | "inVehicle"
  | "tilting"
  | "unknown";

export interface DetectedActivity {
  type: DetectedActivityType;
  confidence: number;
  timestamp: number;
}

export interface ActivityRecognitionOptions {
  enabled?: boolean;
  interval?: number;
  stopOnStill?: boolean;
  minimumConfidence?: number;
}

export type BackgroundHttpMethod = "POST" | "PUT" | "PATCH";

export interface BackgroundHttpSyncOptions {
  url: string;
  method?: BackgroundHttpMethod;
  headers?: Record<string, string>;
  batch?: boolean;
  batchSize?: number;
  syncThreshold?: number;
  syncInterval?: number;
  retry?: boolean;
  maxRetries?: number;
  bodyTemplate?: Record<string, string | number | boolean | null>;
  autoClear?: boolean;
}

export interface BackgroundHttpSyncResult {
  success: boolean;
  statusCode?: number;
  syncedLocationIds: string[];
  failedLocationIds: string[];
  error?: string;
}

export interface StoredBackgroundEvent extends BackgroundEventBase {
  event: BackgroundEvent;
  createdAt: number;
}

export interface StoredBackgroundEventEnvelope extends BackgroundEventBase {
  event: BackgroundEventEnvelope;
  createdAt: number;
}

export type BackgroundStorageOrder = "asc" | "desc";

export interface GetStoredBackgroundLocationsOptions {
  limit?: number;
  since?: number;
  includeDelivered?: boolean;
  includeSynced?: boolean;
  /** Oldest first by default. */
  order?: BackgroundStorageOrder;
}

export interface GetStoredBackgroundEventsOptions {
  types?: BackgroundEventType[];
  limit?: number;
  since?: number;
  includeDelivered?: boolean;
  /** Oldest first by default. */
  order?: BackgroundStorageOrder;
}

export interface BackgroundSubscription {
  /** Detach once and ignore callbacks still queued for this subscription. */
  remove(): void;
}

/** Result returned by `diagnoseBackgroundLocation()`. */
export interface BackgroundLocationDiagnosis {
  /** True when no blocking issues were found. */
  healthy: boolean;
  /** The raw status the diagnosis was derived from. */
  status: BackgroundLocationStatus;
  /** Human-readable, actionable reasons. Empty when healthy. */
  issues: string[];
}

export type BackgroundTaskHandler = (
  event: BackgroundEvent
) => void | Promise<void>;
