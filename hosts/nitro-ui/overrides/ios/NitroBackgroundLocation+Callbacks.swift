import NitroModules

extension NitroBackgroundLocation {
    func addBackgroundEventListener(listener: any Callback<(BackgroundEventEnvelope), Void>) throws -> String {
        return try addBackgroundEventListener(listener: { listener.callAndForget($0) })
    }

    func addBackgroundLocationListener(listener: any Callback<(BackgroundLocation), Void>) throws -> String {
        return try addBackgroundLocationListener(listener: { listener.callAndForget($0) })
    }

    func addBackgroundErrorListener(listener: any Callback<(LocationError), Void>) throws -> String {
        return try addBackgroundErrorListener(listener: { listener.callAndForget($0) })
    }
}
