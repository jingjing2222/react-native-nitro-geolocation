import NitroModules

extension NitroGeolocation {
    func requestPermission(success: any Callback<(PermissionStatus), Void>, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try requestPermission(success: { success.callAndForget($0) }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func watchProviderStatus(success: any Callback<(LocationProviderStatus), Void>) throws -> String {
        return try watchProviderStatus(success: { success.callAndForget($0) })
    }

    func requestLocationSettings(success: any Callback<(LocationSettingsResult), Void>, options: LocationSettingsOptions, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try requestLocationSettings(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func requestTemporaryFullAccuracy(purposeKey: String, success: any Callback<(AccuracyAuthorization), Void>, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try requestTemporaryFullAccuracy(purposeKey: purposeKey, success: { success.callAndForget($0) }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getCurrentPosition(success: any Callback<(GeolocationResponse), Void>, options: LocationRequestOptions, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try getCurrentPosition(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getCurrentPositionCancellable(requestId: String, success: any Callback<(GeolocationResponse), Void>, options: LocationRequestOptions, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try getCurrentPositionCancellable(requestId: requestId, success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getLastKnownPosition(success: any Callback<(GeolocationResponse), Void>, options: LocationRequestOptions, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try getLastKnownPosition(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func geocode(address: String, success: any Callback<([GeocodedLocation]), Void>, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try geocode(address: address, success: { success.callAndForget($0) }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func reverseGeocode(coords: GeocodingCoordinates, success: any Callback<([ReverseGeocodedAddress]), Void>, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try reverseGeocode(coords: coords, success: { success.callAndForget($0) }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getHeading(success: any Callback<(Heading), Void>, error: (any Callback<(LocationError), Void>)?) throws -> Void {
        return try getHeading(success: { success.callAndForget($0) }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func watchHeading(success: any Callback<(Heading), Void>, options: HeadingOptions, error: (any Callback<(LocationError), Void>)?) throws -> String {
        return try watchHeading(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func watchPosition(success: any Callback<(GeolocationResponse), Void>, options: LocationRequestOptions, error: (any Callback<(LocationError), Void>)?) throws -> String {
        return try watchPosition(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }
}
