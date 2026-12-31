import CoreLocation
import Foundation

// Core Location keeps the monitored set across managers and app restarts.
final class CLLocationManager {
    static var regions = Set<CLRegion>()
    var monitoredRegions: Set<CLRegion> { Self.regions }
    var delegate: Any?
    func stopMonitoring(for region: CLRegion) {
        Self.regions = Self.regions.filter { $0.identifier != region.identifier }
    }
    func stopUpdatingLocation() {}
    func stopMonitoringSignificantLocationChanges() {}
}

struct GeofenceRegion {
    let identifier: String
    var latitude = 37.56
    var longitude = 126.97
    var radius = 100.0
    var notifyOnEntry: Bool?
    var notifyOnExit: Bool?
}

struct Promise<T> {
    static func async(_ work: () -> T) -> Promise<T> {
        _ = work()
        return Promise<T>()
    }
}

final class NitroBackgroundLocation {
    var geofences = [GeofenceRegion(identifier: "first"), GeofenceRegion(identifier: "second")]
    var manager: CLLocationManager?
    var delegate: Any?
    var storeGeneration: UInt64 = 0
    var options: Any?
    var lastError: Any?
    var lastSyncAt = 0
    var isRunning = false
    enum State { case idle }
    var state = State.idle
    var storedLocations = [String]()
    var storedEvents = [String]()
    var backgroundMotionRequested = false
    var standaloneMotionRequested = false
    var activityPausedLocationUpdates = false
    var optionsKey = "options"
    var defaults: NitroBackgroundLocation { self }
    func removeObject(forKey: String) {}
    func stopLocationSession() {}
    func updateMotionUpdates() {}
    func persistStore() {}
    func persistGeofences() {}
    func withStoreLock<T>(_ work: () -> T) -> T { work() }
    func withLifecycleLock<T>(_ work: () -> T) -> T { work() }
    func withListenerLock<T>(_ work: () -> T) -> T { work() }
    func runOnMainSync(_ work: @escaping () -> Void) { work() }

    // PRODUCTION_METHODS
}

@main
struct GeofenceContract {
    static func main() throws {
        var failures = 0
        for warm in [false, true] {
            for operation in ["selected", "empty", "all", "reset"] {
                let module = NitroBackgroundLocation()
                if warm { module.manager = CLLocationManager() }
                CLLocationManager.regions = Set(["first", "second", "unrelated"].map {
                    CLCircularRegion(center: CLLocationCoordinate2D(latitude: 37.56, longitude: 126.97),
                                     radius: 100, identifier: $0)
                })
                let remaining: Set<String>
                switch operation {
                case "selected":
                    _ = try module.removeGeofences(identifiers: ["first", "unrelated"])
                    remaining = ["second"]
                case "empty":
                    _ = try module.removeGeofences(identifiers: [])
                    remaining = ["first", "second"]
                case "all":
                    _ = try module.removeGeofences(identifiers: nil)
                    remaining = []
                default:
                    _ = try module.resetBackgroundLocation()
                    remaining = []
                }
                let stored = Set(module.geofences.map(\.identifier))
                let monitored = Set(CLLocationManager.regions.map(\.identifier))
                let ok = stored == remaining && monitored == remaining.union(["unrelated"])
                if !ok { failures += 1 }
                print("\(ok ? "PASS" : "FAIL")  \(operation), manager initialized=\(warm), monitored=\(monitored.sorted())")
            }
        }
        if failures != 0 { exit(1) }
    }
}
