import NitroModules

extension NitroGeolocationCompat {
    func requestAuthorization(success: (any Callback<(), Void>)?, error: (any Callback<(CompatGeolocationError), Void>)?) throws -> Void {
        return try requestAuthorization(success: success.map { cb in { cb.callAndForget(()) } }, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getCurrentPosition(success: any Callback<(CompatGeolocationResponse), Void>, options: CompatGeolocationOptions, error: (any Callback<(CompatGeolocationError), Void>)?) throws -> Void {
        return try getCurrentPosition(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func getCurrentPositionWithMetadata(success: any Callback<(CompatGeolocationResponseWithMetadataInternal), Void>, options: CompatGeolocationOptions, error: (any Callback<(CompatGeolocationError), Void>)?) throws -> Void {
        return try getCurrentPositionWithMetadata(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func watchPosition(success: any Callback<(CompatGeolocationResponse), Void>, options: CompatGeolocationOptions, error: (any Callback<(CompatGeolocationError), Void>)?) throws -> Double {
        return try watchPosition(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }

    func watchPositionWithMetadata(success: any Callback<(CompatGeolocationResponseWithMetadataInternal), Void>, options: CompatGeolocationOptions, error: (any Callback<(CompatGeolocationError), Void>)?) throws -> Double {
        return try watchPositionWithMetadata(success: { success.callAndForget($0) }, options: options, error: error.map { cb in { cb.callAndForget($0) } })
    }
}
