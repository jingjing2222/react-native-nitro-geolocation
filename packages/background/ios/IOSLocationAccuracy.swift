import CoreLocation

func resolveIOSLocationAccuracy(preset: IOSAccuracyPreset?) -> CLLocationAccuracy {
    guard let preset else {
        return kCLLocationAccuracyHundredMeters
    }

    switch preset {
    case .bestfornavigation:
        return kCLLocationAccuracyBestForNavigation
    case .best:
        return kCLLocationAccuracyBest
    case .nearesttenmeters:
        return kCLLocationAccuracyNearestTenMeters
    case .hundredmeters:
        return kCLLocationAccuracyHundredMeters
    case .kilometer:
        return kCLLocationAccuracyKilometer
    case .threekilometers:
        return kCLLocationAccuracyThreeKilometers
    case .reduced:
        return kCLLocationAccuracyReduced
    }
}
