import CoreLocation
import Foundation

let INTERNAL_ERROR = LocationErrorCode.internalerror
let PERMISSION_DENIED = LocationErrorCode.permissiondenied
let POSITION_UNAVAILABLE = LocationErrorCode.positionunavailable
let TIMEOUT = LocationErrorCode.timeout
let PLAY_SERVICE_NOT_AVAILABLE = LocationErrorCode.playservicesunavailable
let SETTINGS_NOT_SATISFIED = LocationErrorCode.settingsnotsatisfied
let DEFAULT_HEADING_TIMEOUT_MS: Double = 10_000

func createLocationError(code: LocationErrorCode, message: String) -> LocationError {
    return LocationError(
        code: code,
        message: message
    )
}

func createLocationSettingsResult() -> LocationSettingsResult {
    let providerStatus = createLocationProviderStatus()
    return LocationSettingsResult(
        outcome: providerStatus.locationServicesEnabled ? .satisfied : .unavailable,
        providerStatus: providerStatus
    )
}
