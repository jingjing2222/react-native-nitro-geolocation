---
"react-native-nitro-geolocation": patch
---

Keep both delivery flags in sync when acknowledging stored iOS background events. Report active iOS location errors to the unified listener and `status.lastError` as well as the error listener. Background diagnostics no longer flag an empty location queue as a failure. On iOS, removing geofences or resetting tracking unregisters only regions stored by this package, including after app relaunch.
