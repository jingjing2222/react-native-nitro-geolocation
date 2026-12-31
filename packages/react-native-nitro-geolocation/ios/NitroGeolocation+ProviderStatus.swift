import CoreLocation
import NitroModules

extension NitroGeolocation {
    // MARK: - Provider/Settings API

    func hasServicesEnabled() throws -> Promise<Bool> {
        return Promise.async {
            return CLLocationManager.locationServicesEnabled()
        }
    }

    func getProviderStatus() throws -> Promise<LocationProviderStatus> {
        return Promise.async {
            return createLocationProviderStatus()
        }
    }

    func getLocationAvailability() throws -> Promise<LocationAvailability> {
        return Promise.async {
            guard CLLocationManager.locationServicesEnabled() else {
                return LocationAvailability(
                    available: false,
                    reason: "locationServicesDisabled"
                )
            }

            let status = CLLocationManager.authorizationStatus()
            switch status {
            case .authorizedAlways, .authorizedWhenInUse:
                return LocationAvailability(available: true, reason: nil)
            case .notDetermined:
                return LocationAvailability(
                    available: false,
                    reason: "permissionUndetermined"
                )
            case .denied:
                return LocationAvailability(
                    available: false,
                    reason: "permissionDenied"
                )
            case .restricted:
                return LocationAvailability(
                    available: false,
                    reason: "permissionRestricted"
                )
            @unknown default:
                return LocationAvailability(
                    available: false,
                    reason: "authorizationUnknown"
                )
            }
        }
    }

    func requestLocationSettings(
        success: @escaping (LocationSettingsResult) -> Void,
        options: LocationSettingsOptions,
        error: ((LocationError) -> Void)?
    ) throws -> Void {
        success(createLocationSettingsResult())
    }

    func watchProviderStatus(
        success: @escaping (LocationProviderStatus) -> Void
    ) -> String {
        return providerStatusWatcher.watch(success: success)
    }
}
