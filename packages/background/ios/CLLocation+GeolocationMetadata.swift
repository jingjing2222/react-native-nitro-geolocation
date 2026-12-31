import CoreLocation
import NitroModules
#if canImport(NitroModulesCxx)
import NitroModulesCxx
#endif

extension CLLocation {
    var nitroGeolocationMocked: Bool? {
        if #available(iOS 15.0, *) {
            return sourceInformation?.isSimulatedBySoftware
        }

        return nil
    }

    var nitroGeolocationProvider: LocationProviderUsed {
        // A fix produced by an external accessory, e.g. a CarPlay vehicle's own GPS
        if #available(iOS 15.0, *), sourceInformation?.isProducedByAccessory == true {
            return .accessory
        }

        return .unknown
    }

    var nitroGeolocationAltitude: NullableDouble {
        return verticalAccuracy < 0 ? .first(NullType.null) : .second(altitude)
    }

    var nitroGeolocationAltitudeAccuracy: NullableDouble {
        return verticalAccuracy < 0 ? .first(NullType.null) : .second(verticalAccuracy)
    }

    var nitroGeolocationHeading: NullableDouble {
        return course >= 0 ? .second(course) : .first(NullType.null)
    }

    var nitroGeolocationSpeed: NullableDouble {
        return speed >= 0 ? .second(speed) : .first(NullType.null)
    }
}
