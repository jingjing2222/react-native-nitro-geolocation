import CoreLocation
import Foundation

func createLocationProviderStatus() -> LocationProviderStatus {
    return createLocationProviderStatus(
        locationServicesEnabled: CLLocationManager.locationServicesEnabled()
    )
}

func createLocationProviderStatus(
    locationServicesEnabled: Bool
) -> LocationProviderStatus {
    return LocationProviderStatus(
        authorizationStatus: mapLocationAuthorizationStatus(CLLocationManager.authorizationStatus()),
        locationServicesEnabled: locationServicesEnabled,
        iosBackgroundModeEnabled: isLocationBackgroundModeEnabled(),
        gpsAvailable: nil,
        networkAvailable: nil,
        passiveAvailable: nil,
        googlePlayServicesAvailable: nil,
        googleLocationAccuracyEnabled: nil
    )
}

func mapLocationAuthorizationStatus(_ status: CLAuthorizationStatus) -> LocationAuthorizationStatus {
    switch status {
    case .authorizedAlways: return .always
    case .authorizedWhenInUse: return .wheninuse
    case .denied: return .denied
    case .restricted: return .restricted
    case .notDetermined: return .undetermined
    @unknown default: return .undetermined
    }
}

func isLocationBackgroundModeEnabled() -> Bool {
    guard let backgroundModes = Bundle.main.object(
        forInfoDictionaryKey: "UIBackgroundModes"
    ) as? [String] else {
        return false
    }

    return backgroundModes.contains("location")
}
