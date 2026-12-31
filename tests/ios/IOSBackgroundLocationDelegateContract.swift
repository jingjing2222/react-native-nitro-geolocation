import CoreLocation
import Foundation

enum LocationLifecycleState: Equatable {
    case paused
    case resumed

    init?(fromString value: String) {
        switch value {
        case "paused": self = .paused
        case "resumed": self = .resumed
        default: return nil
        }
    }

    var stringValue: String {
        switch self {
        case .paused: return "paused"
        case .resumed: return "resumed"
        }
    }
}

struct LocationLifecycleEvent: Equatable {
    let state: LocationLifecycleState
    let timestamp: Double
}

enum BackgroundEventType: Equatable {
    case lifecycle
    case error
}

struct LocationError: Equatable {
    enum Code { case internalerror }
    let code: Code
    let message: String
}

struct BackgroundLocation: Equatable {}

struct BackgroundEventEnvelope: Equatable {
    let notificationAction: String?
    let location: BackgroundLocation?
    let geofence: String?
    let activity: String?
    let providerStatus: String?
    let lifecycle: LocationLifecycleEvent?
    let result: String?
    let error: LocationError?
    let id: String
    let type: BackgroundEventType
    let timestamp: Double
    let deliveredToJS: Bool
}

struct StoredBackgroundEventEnvelope: Equatable {
    let event: BackgroundEventEnvelope
    let createdAt: Double
    let id: String
    let type: BackgroundEventType
    let timestamp: Double
    let deliveredToJS: Bool
}

enum GeofenceTransition {
    case enter
    case exit
}

final class NitroBackgroundLocation {
    struct UnifiedLifecycleEvent: Equatable {
        let state: LocationLifecycleState
        let runGeneration: UInt64
        let locationSessionGeneration: UInt64
    }

    private(set) var lifecycleEvents: [UnifiedLifecycleEvent] = []

    func handleLocations(
        _ locations: [CLLocation],
        runGeneration: UInt64,
        locationSessionGeneration: UInt64
    ) {}

    var storeGeneration: UInt64 = 1
    var locationSessionGeneration: UInt64 = 1
    var locationSessionActive = true
    var motionRegistrationGeneration: UInt64 = 0
    var motionRegistrationActive = false
    var lastError: LocationError?
    var eventListeners: [String: (BackgroundEventEnvelope) -> Void] = [:]
    var errorListeners: [String: (LocationError) -> Void] = [:]
    var locationListeners: [String: (BackgroundLocation) -> Void] = [:]

    func withStoreLock<T>(_ block: () -> T) -> T { block() }
    func withListenerLock<T>(_ block: () -> T) -> T { block() }

    func handleRegion(
        _ region: CLRegion,
        transition: GeofenceTransition,
        runGeneration: UInt64
    ) {}

    func handleAuthorizationChange(
        runGeneration: UInt64,
        status: CLAuthorizationStatus
    ) {}

    func handleLocationLifecycleChange(
        _ state: LocationLifecycleState,
        runGeneration: UInt64,
        locationSessionGeneration: UInt64
    ) {
        lifecycleEvents.append(
            UnifiedLifecycleEvent(
                state: state,
                runGeneration: runGeneration,
                locationSessionGeneration: locationSessionGeneration
            )
        )
    }
}

@main
enum IOSBackgroundLocationDelegateContract {
    static func main() {
        let owner = NitroBackgroundLocation()
        let delegate = NitroBackgroundLocationDelegate(
            owner: owner,
            runGeneration: 1,
            locationSessionGeneration: 1
        )
        let manager = CLLocationManager()

        delegate.locationManagerDidPauseLocationUpdates(manager)
        delegate.locationManagerDidResumeLocationUpdates(manager)

        precondition(
            owner.lifecycleEvents == [
                .init(state: .paused, runGeneration: 1, locationSessionGeneration: 1),
                .init(state: .resumed, runGeneration: 1, locationSessionGeneration: 1)
            ],
            "Expected pause and resume callbacks to retain their active-session generations"
        )

        precondition(
            shouldAcceptIOSLifecycleEvent(
                runGeneration: 3,
                locationSessionGeneration: 5,
                currentRunGeneration: 3,
                currentLocationSessionGeneration: 5,
                locationSessionActive: true
            )
        )
        precondition(
            !shouldAcceptIOSLifecycleEvent(
                runGeneration: 2,
                locationSessionGeneration: 5,
                currentRunGeneration: 3,
                currentLocationSessionGeneration: 5,
                locationSessionActive: true
            )
        )
        precondition(
            !shouldAcceptIOSLifecycleEvent(
                runGeneration: 3,
                locationSessionGeneration: 4,
                currentRunGeneration: 3,
                currentLocationSessionGeneration: 5,
                locationSessionActive: true
            )
        )

        let persisted = makeIOSLifecycleEventDeliveryPlan(
            state: .paused,
            timestamp: 123,
            id: "lifecycle-1",
            createdAt: 124,
            shouldPersist: true
        )
        precondition(persisted.event.lifecycle == .init(state: .paused, timestamp: 123))
        precondition(persisted.storedEvent?.event == persisted.event)
        precondition(persisted.storedEvent?.createdAt == 124)

        let stored = persisted.storedEvent!
        let delivered = stored.markingDelivered()
        precondition(delivered.deliveredToJS && delivered.event.deliveredToJS)
        precondition(delivered.createdAt == stored.createdAt)
        precondition(delivered.event.lifecycle == persisted.event.lifecycle)
        precondition(delivered.event.id == stored.id && delivered.event.type == stored.type)
        precondition(delivered.event.timestamp == stored.timestamp)
        precondition(delivered.markingDelivered() == delivered)

        var events: [BackgroundEventEnvelope] = []
        var errors: [LocationError] = []
        owner.eventListeners["all"] = { [weak owner] event in
            precondition(owner?.lastError == event.error)
            events.append(event)
        }
        owner.errorListeners["errors"] = { errors.append($0) }
        delegate.locationManager(manager, didFailWithError: CLError(.locationUnknown))
        precondition(events.isEmpty && errors.isEmpty && owner.lastError == nil)

        let failure = CLError(.network)
        delegate.locationManager(manager, didFailWithError: failure)
        precondition(events.count == 1 && errors.count == 1)
        precondition(events[0].type == .error && events[0].error == errors[0])
        precondition(!events[0].id.isEmpty && events[0].timestamp > 0)
        precondition(owner.lastError == errors[0] && errors[0].message == failure.localizedDescription)

        owner.locationSessionActive = false
        delegate.locationManager(manager, didFailWithError: CLError(.denied))
        owner.locationSessionActive = true
        owner.locationSessionGeneration += 1
        delegate.locationManager(manager, didFailWithError: CLError(.denied))
        owner.locationSessionGeneration = 1
        owner.storeGeneration += 1
        delegate.locationManager(manager, didFailWithError: CLError(.denied))
        precondition(events.count == 1 && errors.count == 1 && owner.lastError == errors[0])

        let liveOnly = makeIOSLifecycleEventDeliveryPlan(
            state: .resumed,
            timestamp: 456,
            id: "lifecycle-2",
            createdAt: 457,
            shouldPersist: false
        )
        precondition(liveOnly.storedEvent == nil)
        precondition(
            makeLifecycleEvent(lifecycleDictionary(liveOnly.event.lifecycle!)) ==
                liveOnly.event.lifecycle,
            "Expected production lifecycle serialization to round-trip"
        )
        print("iOS location lifecycle delegate contract passed")
    }
}
