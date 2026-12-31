import CoreLocation
import Foundation

extension StoredBackgroundEventEnvelope {
    func markingDelivered() -> StoredBackgroundEventEnvelope {
        StoredBackgroundEventEnvelope(
            event: BackgroundEventEnvelope(
                notificationAction: event.notificationAction,
                location: event.location,
                geofence: event.geofence,
                activity: event.activity,
                providerStatus: event.providerStatus,
                lifecycle: event.lifecycle,
                result: event.result,
                error: event.error,
                id: event.id,
                type: event.type,
                timestamp: event.timestamp,
                deliveredToJS: true
            ),
            createdAt: createdAt,
            id: id,
            type: type,
            timestamp: timestamp,
            deliveredToJS: true
        )
    }
}

extension NitroBackgroundLocation {
    func handleError(
        _ error: Error,
        runGeneration: UInt64,
        locationSessionGeneration: UInt64
    ) {
        // Location unknown is transient and Core Location continues trying.
        if let clError = error as? CLError, clError.code == .locationUnknown {
            return
        }
        let event = BackgroundEventEnvelope(
            notificationAction: nil,
            location: nil,
            geofence: nil,
            activity: nil,
            providerStatus: nil,
            lifecycle: nil,
            result: nil,
            error: LocationError(code: .internalerror, message: error.localizedDescription),
            id: UUID().uuidString,
            type: .error,
            timestamp: Date().timeIntervalSince1970 * 1000,
            deliveredToJS: false
        )
        dispatchInProcess(
            event: event,
            runGeneration: runGeneration,
            locationSessionGeneration: locationSessionGeneration
        )
    }

    func dispatchInProcess(
        event: BackgroundEventEnvelope,
        location: BackgroundLocation? = nil,
        runGeneration: UInt64,
        locationSessionGeneration: UInt64? = nil,
        motionRegistrationGeneration: UInt64? = nil
    ) {
        withListenerLock {
            guard withStoreLock({
                guard runGeneration == storeGeneration else { return false }
                if let locationSessionGeneration {
                    guard self.locationSessionGeneration == locationSessionGeneration,
                        locationSessionActive
                    else { return false }
                }
                if let motionRegistrationGeneration {
                    guard self.motionRegistrationGeneration == motionRegistrationGeneration,
                        motionRegistrationActive
                    else { return false }
                }
                if let error = event.error {
                    lastError = error
                }
                return true
            }) else { return }
            for listener in Array(eventListeners.values) {
                listener(event)
            }
            if let error = event.error {
                for listener in Array(errorListeners.values) {
                    listener(error)
                }
            }
            if let location {
                for listener in Array(locationListeners.values) {
                    listener(location)
                }
            }
        }
    }
}
