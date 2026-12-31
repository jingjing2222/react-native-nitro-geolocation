import { LocationErrorCodes } from "../src";
import type {
  CurrentPositionOptions,
  GeolocationConfiguration,
  LastKnownPositionOptions,
  LocationAvailability,
  LocationAvailabilityReason,
  LocationError,
  LocationErrorCode as LocationErrorCodeType,
  LocationRequestOptions,
  LocationSettingsOptions,
  NullableDouble,
  PermissionStatus,
  UseWatchPositionResult
} from "../src";
import type {
  GeolocationConfiguration as NativeGeolocationConfiguration,
  LocationError as NativeLocationError,
  LocationProvider as NativeLocationProvider,
  LocationRequestOptions as NativeLocationRequestOptions,
  LocationSettingsOptions as NativeLocationSettingsOptions,
  PermissionStatus as NativePermissionStatus
} from "../src/NitroGeolocation.nitro";
import type {
  CompatGeolocationConfigurationInternal,
  LocationProviderInternal
} from "../src/NitroGeolocationCompat.nitro";
import type {
  AndroidAccuracyPreset as CompatAndroidAccuracyPreset,
  AuthorizationLevel as CompatAuthorizationLevel,
  GeolocationCoordinates as CompatGeolocationCoordinates,
  IOSAccuracyPreset as CompatIOSAccuracyPreset,
  IOSActivityType as CompatIOSActivityType,
  LocationAccuracyOptions as CompatLocationAccuracyOptions,
  LocationProvider as CompatLocationProvider,
  NullableDouble as CompatNullableDouble
} from "../src/compat";
import type { CompatGeolocationConfiguration } from "../src/publicTypes";
import type { LocationAvailability as NativeLocationAvailability } from "../src/types";

type Equal<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends <
  Value
>() => Value extends Right ? 1 : 2
  ? true
  : false;
type Expect<Value extends true> = Value;
type Simplify<Value> = { [Key in keyof Value]: Value[Key] };

type _LocationErrorUsesPublicCode = Expect<
  Equal<LocationError["code"], LocationErrorCodeType>
>;
type _LocationErrorMatchesNativeContract = Expect<
  Equal<LocationError, NativeLocationError>
>;
type _LocationErrorCodeIsExact = Expect<
  Equal<
    LocationErrorCodeType,
    | "internalError"
    | "permissionDenied"
    | "positionUnavailable"
    | "timeout"
    | "playServicesUnavailable"
    | "settingsNotSatisfied"
  >
>;
type _LocationAvailabilityReasonIsExact = Expect<
  Equal<
    LocationAvailabilityReason,
    | "unsupported"
    | "permissionUndetermined"
    | "permissionDenied"
    | "permissionRestricted"
    | "locationServicesDisabled"
    | "providerUnavailable"
    | "temporarilyUnavailable"
    | "authorizationUnknown"
    | "unknown"
  >
>;
type _NullableDoubleIsExact = Expect<Equal<NullableDouble, number | null>>;
type _LocationAvailabilityUsesPublicReason = Expect<
  Equal<LocationAvailability["reason"], LocationAvailabilityReason | undefined>
>;
type _NativeAvailabilityWireShapeIsUnchanged = Expect<
  Equal<NativeLocationAvailability["reason"], string | undefined>
>;
type _PermissionStatusMatchesNativeContract = Expect<
  Equal<PermissionStatus, NativePermissionStatus>
>;
type _RequestOptionsMatchNativeContract = Expect<
  Equal<LocationRequestOptions, NativeLocationRequestOptions>
>;
type _SettingsOptionsMatchNativeContract = Expect<
  Equal<LocationSettingsOptions, NativeLocationSettingsOptions>
>;
type _LastKnownPositionOptionsAreCacheSpecific = Expect<
  Equal<
    keyof LastKnownPositionOptions,
    | "maximumAge"
    | "accuracy"
    | "granularity"
    | "waitForAccurateLocation"
    | "maxUpdateAge"
  >
>;
type _CurrentPositionOptionsExcludeWatchLimit = Expect<
  Equal<Extract<"maxUpdates", keyof CurrentPositionOptions>, never>
>;
type _HookResultIsNamed = Expect<
  Equal<UseWatchPositionResult["error"], LocationError | null>
>;
type _CompatEntrypointExportsRelatedRootTypes = Expect<
  Equal<
    [
      CompatAndroidAccuracyPreset,
      CompatAuthorizationLevel,
      CompatGeolocationCoordinates,
      CompatIOSAccuracyPreset,
      CompatIOSActivityType,
      CompatLocationAccuracyOptions,
      CompatLocationProvider,
      CompatNullableDouble
    ],
    [
      import("../src").AndroidAccuracyPreset,
      import("../src").AuthorizationLevel,
      import("../src").GeolocationCoordinates,
      import("../src").IOSAccuracyPreset,
      import("../src").IOSActivityType,
      import("../src").LocationAccuracyOptions,
      import("../src").LocationProvider,
      import("../src").NullableDouble
    ]
  >
>;
type _RootConfigurationMatchesNativeContract = Expect<
  Equal<
    Simplify<
      Omit<GeolocationConfiguration, "locationProvider"> & {
        locationProvider?: NativeLocationProvider;
      }
    >,
    NativeGeolocationConfiguration
  >
>;
type _CompatConfigurationMatchesNativeContract = Expect<
  Equal<
    Simplify<
      Omit<CompatGeolocationConfiguration, "locationProvider"> & {
        locationProvider?: LocationProviderInternal;
      }
    >,
    CompatGeolocationConfigurationInternal
  >
>;

const timeoutCode: LocationErrorCodeType = LocationErrorCodes.TIMEOUT;
type _LocationErrorCodesMatchType = Expect<
  Equal<
    (typeof LocationErrorCodes)[keyof typeof LocationErrorCodes],
    LocationErrorCodeType
  >
>;
void timeoutCode;

declare const nativeRoot: typeof import("../src/index");
declare const webRoot: typeof import("../src/index.web");
const nativeRootFromWeb: typeof nativeRoot = webRoot;
const webRootFromNative: typeof webRoot = nativeRoot;
void nativeRootFromWeb;
void webRootFromNative;

declare const nativeCompat: typeof import("../src/compat/index");
declare const webCompat: typeof import("../src/compat/index.web");
const nativeCompatFromWeb: typeof nativeCompat = webCompat;
const webCompatFromNative: typeof webCompat = nativeCompat;
void nativeCompatFromWeb;
void webCompatFromNative;
