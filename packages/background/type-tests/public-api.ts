import type {
  AndroidBackgroundProvider,
  AccuracyAuthorization as BackgroundAccuracyAuthorization,
  BackgroundActivityEvent,
  AndroidAccuracyPreset as BackgroundAndroidAccuracyPreset,
  AndroidGranularity as BackgroundAndroidGranularity,
  BackgroundGeofenceEvent,
  GeolocationCoordinates as BackgroundGeolocationCoordinates,
  GeolocationResponse as BackgroundGeolocationResponse,
  IOSAccuracyPreset as BackgroundIOSAccuracyPreset,
  LocationAccuracyOptions as BackgroundLocationAccuracyOptions,
  BackgroundLocationDiagnosis,
  LocationError as BackgroundLocationError,
  LocationErrorCode as BackgroundLocationErrorCode,
  LocationProviderStatus as BackgroundLocationProviderStatus,
  LocationProviderUsed as BackgroundLocationProviderUsed,
  NullableDouble as BackgroundNullableDouble,
  PermissionStatus as BackgroundPermissionStatus,
  IOSBackgroundLocationOptions,
  StartActivityRecognitionOptions
} from "../src";
import type {
  BackgroundActivityEventEnvelope as NativeBackgroundActivityEvent,
  BackgroundGeofenceEventEnvelope as NativeBackgroundGeofenceEvent
} from "../src/types";
const unsupportedDeferredOptions: IOSBackgroundLocationOptions = {
  // @ts-expect-error Deferred delivery was never implemented and is not a 2.0 contract.
  deferredUpdatesDistance: 100
};
void unsupportedDeferredOptions;

// @ts-expect-error Nitro's nullable bridge envelope is not a public API type.
import type { BackgroundEventEnvelope } from "../src";
// @ts-expect-error Nitro's stored bridge envelope is not a public API type.
import type { StoredBackgroundEventEnvelope } from "../src";

type _BackgroundEventEnvelopeMustStayPrivate = BackgroundEventEnvelope;
type _StoredBackgroundEventEnvelopeMustStayPrivate =
  StoredBackgroundEventEnvelope;

type Equal<Left, Right> = (<Value>() => Value extends Left ? 1 : 2) extends <
  Value
>() => Value extends Right ? 1 : 2
  ? true
  : false;
type Expect<Value extends true> = Value;
type _BackgroundDiagnosisIsNamed = Expect<
  Equal<BackgroundLocationDiagnosis["healthy"], boolean>
>;
type _BackgroundProviderIsPublic = Expect<
  Equal<AndroidBackgroundProvider, "auto" | "playServices" | "android">
>;
type _BackgroundGeofenceEventHasPublicName = Expect<
  Equal<BackgroundGeofenceEvent, NativeBackgroundGeofenceEvent>
>;
type _BackgroundActivityEventHasPublicName = Expect<
  Equal<BackgroundActivityEvent, NativeBackgroundActivityEvent>
>;
type _StartActivityOptionsAreActionSpecific = Expect<
  Equal<
    StartActivityRecognitionOptions,
    {
      interval?: number;
    }
  >
>;
type _BackgroundEntrypointExportsRelatedRootTypes = Expect<
  Equal<
    [
      BackgroundAccuracyAuthorization,
      BackgroundAndroidAccuracyPreset,
      BackgroundAndroidGranularity,
      BackgroundGeolocationCoordinates,
      BackgroundGeolocationResponse,
      BackgroundIOSAccuracyPreset,
      BackgroundLocationAccuracyOptions,
      BackgroundLocationError,
      BackgroundLocationErrorCode,
      BackgroundLocationProviderStatus,
      BackgroundLocationProviderUsed,
      BackgroundNullableDouble,
      BackgroundPermissionStatus
    ],
    [
      import("../src/locationTypes").AccuracyAuthorization,
      import("../src/locationTypes").AndroidAccuracyPreset,
      import("../src/locationTypes").AndroidGranularity,
      import("../src/locationTypes").GeolocationCoordinates,
      import("../src/locationTypes").GeolocationResponse,
      import("../src/locationTypes").IOSAccuracyPreset,
      import("../src/locationTypes").LocationAccuracyOptions,
      import("../src/locationTypes").LocationError,
      import("../src/locationTypes").LocationErrorCode,
      import("../src/locationTypes").LocationProviderStatus,
      import("../src/locationTypes").LocationProviderUsed,
      import("../src/locationTypes").NullableDouble,
      import("../src/locationTypes").PermissionStatus
    ]
  >
>;

declare const nativeBackground: typeof import("../src/index");
declare const webBackground: typeof import("../src/index.web");
const nativeBackgroundFromWeb: typeof nativeBackground = webBackground;
const webBackgroundFromNative: typeof webBackground = nativeBackground;
void nativeBackgroundFromWeb;
void webBackgroundFromNative;
