import CoreLocation
import CoreMotion
import Foundation
import NitroModules
import UIKit

class NitroBackgroundLocation: HybridNitroBackgroundLocationSpec {
    private let defaults = UserDefaults.standard
    private let locationsKey = "nitro.background.locations"
    private let eventsKey = "nitro.background.events"
    private let geofencesKey = "nitro.background.geofences"
    private let optionsKey = "nitro.background.options"
    var options: BackgroundLocationOptions?
    private var state: BackgroundLocationState = .idle
    var isRunning = false
    var eventListeners: [String: (BackgroundEventEnvelope) -> Void] = [:]
    var locationListeners: [String: (BackgroundLocation) -> Void] = [:]
    var errorListeners: [String: (LocationError) -> Void] = [:]
    var providerListenerTokens: [String: String] = [:]
    lazy var unifiedProviderStatusWatcher = IOSProviderStatusWatcher()
    var storedLocations: [StoredBackgroundLocation] = []
    private var storedEvents: [StoredBackgroundEventEnvelope] = []
    private var geofences: [GeofenceRegion] = []
    private let storeLock = NSRecursiveLock()
    private let listenerLock = NSRecursiveLock()
    let lifecycleLock = NSRecursiveLock()
    var storeGeneration: UInt64 = 0
    var locationSessionGeneration: UInt64 = 0
    var syncConfigRevision: UInt64 = 0
    var locationSessionActive = false
    var manager: CLLocationManager?
    var delegate: NitroBackgroundLocationDelegate?
    let motionManager = CMMotionActivityManager()
    let motionQueue = OperationQueue()
    var isMotionUpdatesRunning = false
    var motionRegistrationGeneration: UInt64 = 0
    var motionRegistrationActive = false
    var backgroundMotionRequested = false
    var standaloneMotionRequested = false
    var activityPausedLocationUpdates = false
    let syncScheduler = IOSBackgroundSyncScheduler()
    let httpSync = IOSBackgroundHttpSync()
    var permissionRequest: IOSBackgroundPermissionRequest?
    var lastSyncAt: TimeInterval = 0

    override init() {
        super.init()
        loadPersistedStore()
    }

    func checkBackgroundPermission() throws -> Promise<BackgroundPermissionResult> {
        return Promise.async {
            return self.permissionResult()
        }
    }

    func requestBackgroundPermission() throws -> Promise<BackgroundPermissionResult> {
        return Promise.async {
            return self.requestBackgroundPermissionResult()
        }
    }

    func openAppLocationSettings() throws -> Promise<Void> {
        return Promise.async {
            if let url = URL(string: UIApplication.openSettingsURLString) {
                DispatchQueue.main.async {
                    UIApplication.shared.open(url)
                }
            }
        }
    }

    func configureBackgroundLocation(options: BackgroundLocationOptions) throws -> Promise<Void> {
        return Promise.async {
            self.withLifecycleLock {
                self.withStoreLock {
                    self.syncConfigRevision &+= 1
                    self.options = options
                    self.persistOptions(options)
                }
            }
        }
    }

    func getBackgroundConfiguration() throws -> Promise<BackgroundLocationOptions?> {
        return Promise.async {
            return self.withStoreLock { self.options }
        }
    }

    func startBackgroundLocation(options: BackgroundLocationOptions?) throws -> Promise<Void> {
        return Promise.async {
            defer {
                self.withListenerLock { /* Barrier for the location session that was replaced. */ }
            }
            try self.withLifecycleLock {
                let current = self.withStoreLock { options ?? self.options }
                guard let current else {
                    throw RuntimeError.error(withMessage: "Background location is not configured")
                }
                self.ensureManager()
                let permission = self.permissionResult()
                guard permission.background == .granted else {
                    self.withStoreLock { self.state = .error }
                    throw RuntimeError.error(withMessage: "Background location permission is required")
                }
                try self.validateBackgroundLocationMode()
                let motionRequested = current.trackingMode == .activityaware ||
                    current.activityRecognition?.enabled == true
                do {
                    if motionRequested {
                        try self.settleMotionAuthorization()
                    }
                } catch {
                    self.withStoreLock {
                        if !self.isRunning {
                            self.state = .error
                        }
                    }
                    throw error
                }
                self.withStoreLock {
                    if let options {
                        self.syncConfigRevision &+= 1
                        self.options = options
                        self.persistOptions(options)
                    }
                    self.state = .starting
                }
                _ = self.replaceLocationSession()
                self.activityPausedLocationUpdates = false
                self.apply(current)
                self.backgroundMotionRequested = motionRequested
                self.updateMotionUpdates()
                self.withStoreLock {
                    self.isRunning = true
                    self.state = .running
                }
            }
        }
    }

    func stopBackgroundLocation() throws -> Promise<Void> {
        return Promise.async {
            self.withLifecycleLock {
                self.withStoreLock { self.state = .stopping }
                self.stopLocationSession()
                self.activityPausedLocationUpdates = false
                self.backgroundMotionRequested = false
                self.updateMotionUpdates()
                self.withStoreLock {
                    self.isRunning = false
                    self.state = .stopped
                }
            }
            self.withListenerLock { /* Stop resolves after prior-session delivery drains. */ }
        }
    }

    func resetBackgroundLocation() throws -> Promise<Void> {
        return Promise.async {
            self.withLifecycleLock {
                self.stopLocationSession()
                self.withStoreLock {
                    self.storeGeneration &+= 1
                    self.options = nil
                    self.defaults.removeObject(forKey: self.optionsKey)
                    self.lastSyncAt = 0
                    self.isRunning = false
                    self.state = .idle
                    self.storedLocations.removeAll()
                    self.storedEvents.removeAll()
                    self.geofences.removeAll()
                    self.persistStore()
                }
                self.runOnMainSync {
                    self.manager?.stopUpdatingLocation()
                    self.manager?.stopMonitoringSignificantLocationChanges()
                    self.manager?.monitoredRegions.forEach { self.manager?.stopMonitoring(for: $0) }
                    self.manager?.delegate = nil
                    self.manager = nil
                    self.delegate = nil
                }
                self.backgroundMotionRequested = false
                self.standaloneMotionRequested = false
                self.activityPausedLocationUpdates = false
                self.updateMotionUpdates()
            }
            // Do not overlap listenerLock with lifecycleLock: callbacks may re-enter lifecycle APIs.
            self.withListenerLock { /* Barrier for callbacks already dispatching at reset. */ }
        }
    }

    func getBackgroundLocationStatus() throws -> Promise<BackgroundLocationStatus> {
        return Promise.async {
            return self.withLifecycleLock {
                let permission = self.permissionResult()
                let snapshot = self.withStoreLock {
                    (
                        state: self.state,
                        isRunning: self.isRunning,
                        isConfigured: self.options != nil,
                        significantChangesEnabled: self.options?.trackingMode == .significantchanges ||
                            self.options?.ios?.useSignificantChanges == true,
                        locationCount: Double(self.storedLocations.count),
                        eventCount: Double(self.storedEvents.count),
                        lastLocationAt: self.storedLocations.max {
                            $0.recordedAt < $1.recordedAt
                        }?.recordedAt,
                        lastEventAt: self.storedEvents.max {
                            $0.timestamp < $1.timestamp
                        }?.timestamp,
                        geofenceCount: Double(self.geofences.count)
                    )
                }
                return BackgroundLocationStatus(
                    state: snapshot.state,
                    isRunning: snapshot.isRunning,
                    isConfigured: snapshot.isConfigured,
                    foregroundPermission: permission.foreground,
                    backgroundPermission: permission.background,
                    accuracyAuthorization: permission.accuracyAuthorization,
                    locationServicesEnabled: CLLocationManager.locationServicesEnabled(),
                    providerStatus: nil,
                    storedLocationCount: snapshot.locationCount,
                    storedEventCount: snapshot.eventCount,
                    lastLocationAt: snapshot.lastLocationAt,
                    lastEventAt: snapshot.lastEventAt,
                    geofenceCount: snapshot.geofenceCount,
                    android: nil,
                    ios: IOSBackgroundLocationStatus(
                        allowsBackgroundLocationUpdates: self.manager?.allowsBackgroundLocationUpdates ?? false,
                        significantChangesEnabled: snapshot.significantChangesEnabled
                    ),
                    lastError: nil
                )
            }
        }
    }

    func handleLocationLifecycleChange(
        _ state: LocationLifecycleState,
        runGeneration: UInt64,
        locationSessionGeneration: UInt64
    ) {
        let timestamp = Date().timeIntervalSince1970 * 1000
        let plan: IOSLifecycleEventDeliveryPlan? = withStoreLock {
            guard shouldAcceptIOSLifecycleEvent(
                runGeneration: runGeneration,
                locationSessionGeneration: locationSessionGeneration,
                currentRunGeneration: storeGeneration,
                currentLocationSessionGeneration: self.locationSessionGeneration,
                locationSessionActive: locationSessionActive
            ) else { return nil }
            let plan = makeIOSLifecycleEventDeliveryPlan(
                state: state,
                timestamp: timestamp,
                id: UUID().uuidString,
                createdAt: timestamp,
                shouldPersist: shouldPersist()
            )
            if let storedEvent = plan.storedEvent {
                appendStoredEvent(storedEvent)
                persistEvents()
            }
            return plan
        }
        guard let plan else { return }
        dispatchInProcess(
            event: plan.event,
            runGeneration: runGeneration,
            locationSessionGeneration: locationSessionGeneration
        )
    }

    func getStoredBackgroundLocations(
        options: GetStoredBackgroundLocationsOptions?
    ) throws -> Promise<[StoredBackgroundLocation]> {
        return Promise.async {
            return self.withStoreLock {
                let includeDelivered = options?.includeDelivered == true
                let includeSynced = options?.includeSynced == true
                let since = options?.since
                let limit = self.safePrefixCount(
                    options?.limit,
                    defaultValue: 100,
                    upperBound: self.storedLocations.count
                )
                return Array(self.storedLocations.lazy.filter { location in
                    if !includeDelivered && location.deliveredToJS { return false }
                    if !includeSynced && location.synced { return false }
                    if let since, location.createdAt < since { return false }
                    return true
                }.prefix(limit))
            }
        }
    }

    func clearStoredBackgroundLocations(ids: [String]?) throws -> Promise<Void> {
        return Promise.async {
            self.withStoreLock {
                guard let ids else {
                    self.storedLocations.removeAll()
                    self.persistLocations()
                    return
                }
                let idSet = Set(ids)
                let previousCount = self.storedLocations.count
                self.storedLocations.removeAll { idSet.contains($0.id) }
                if self.storedLocations.count != previousCount {
                    self.persistLocations()
                }
            }
        }
    }

    func markStoredBackgroundLocationsDelivered(ids: [String]) throws -> Promise<Void> {
        return Promise.async {
            self.withStoreLock {
                let idSet = Set(ids)
                var changed = false
                for index in self.storedLocations.indices
                where idSet.contains(self.storedLocations[index].id) &&
                    !self.storedLocations[index].deliveredToJS {
                    let location = self.storedLocations[index]
                    self.storedLocations[index] = StoredBackgroundLocation(
                        id: location.id,
                        deliveredToJS: true,
                        synced: location.synced,
                        createdAt: location.createdAt,
                        source: location.source,
                        isFromBackground: location.isFromBackground,
                        provider: location.provider,
                        mocked: location.mocked,
                        recordedAt: location.recordedAt,
                        activity: location.activity,
                        battery: location.battery,
                        coords: location.coords,
                        timestamp: location.timestamp
                    )
                    changed = true
                }
                if changed {
                    self.persistLocations()
                }
            }
        }
    }

    func getStoredBackgroundEvents(
        options: GetStoredBackgroundEventsOptions?
    ) throws -> Promise<[StoredBackgroundEventEnvelope]> {
        return Promise.async {
            return self.withStoreLock {
                let includeDelivered = options?.includeDelivered == true
                let since = options?.since
                let types = options?.types
                let limit = self.safePrefixCount(
                    options?.limit,
                    defaultValue: 100,
                    upperBound: self.storedEvents.count
                )
                return Array(self.storedEvents.lazy.filter { event in
                    if !includeDelivered && event.deliveredToJS { return false }
                    if let since, event.createdAt < since { return false }
                    if let types, !types.isEmpty, !types.contains(event.type) { return false }
                    return true
                }.prefix(limit))
            }
        }
    }

    func clearStoredBackgroundEvents(ids: [String]?) throws -> Promise<Void> {
        return Promise.async {
            self.withStoreLock {
                guard let ids else {
                    self.storedEvents.removeAll()
                    self.persistEvents()
                    return
                }
                let idSet = Set(ids)
                let previousCount = self.storedEvents.count
                self.storedEvents.removeAll { idSet.contains($0.id) }
                if self.storedEvents.count != previousCount {
                    self.persistEvents()
                }
            }
        }
    }

    func markStoredBackgroundEventsDelivered(ids: [String]) throws -> Promise<Void> {
        return Promise.async {
            self.withStoreLock {
                let idSet = Set(ids)
                var changed = false
                for index in self.storedEvents.indices
                where idSet.contains(self.storedEvents[index].id) &&
                    !self.storedEvents[index].deliveredToJS {
                    let event = self.storedEvents[index]
                    self.storedEvents[index] = StoredBackgroundEventEnvelope(
                        event: event.event,
                        createdAt: event.createdAt,
                        id: event.id,
                        type: event.type,
                        timestamp: event.timestamp,
                        deliveredToJS: true
                    )
                    changed = true
                }
                if changed {
                    self.persistEvents()
                }
            }
        }
    }

    func addGeofences(regions: [GeofenceRegion], options: GeofencingOptions?) throws -> Promise<Void> {
        return Promise.async {
            try self.withLifecycleLock {
                self.ensureManager()
                guard self.permissionResult().background == .granted else {
                    throw RuntimeError.error(withMessage: "Background location permission is required to register geofences")
                }
                let sanitized = regions.map(sanitizedGeofence)
                self.runOnMainSync {
                    for region in sanitized {
                        let circular = CLCircularRegion(
                            center: CLLocationCoordinate2D(
                                latitude: region.latitude,
                                longitude: region.longitude
                            ),
                            radius: region.radius,
                            identifier: region.identifier
                        )
                        circular.notifyOnEntry = region.notifyOnEntry ?? true
                        circular.notifyOnExit = region.notifyOnExit ?? true
                        self.manager?.startMonitoring(for: circular)
                    }
                }
                let sanitizedIdentifiers = Set(sanitized.map(\.identifier))
                self.withStoreLock {
                    self.geofences.removeAll {
                        sanitizedIdentifiers.contains($0.identifier)
                    }
                    self.geofences.append(contentsOf: sanitized)
                    self.persistGeofences()
                }
            }
        }
    }

    func removeGeofences(identifiers: [String]?) throws -> Promise<Void> {
        return Promise.async {
            self.withLifecycleLock {
                guard let identifiers else {
                    self.runOnMainSync {
                        self.manager?.monitoredRegions.forEach { self.manager?.stopMonitoring(for: $0) }
                    }
                    self.withStoreLock {
                        self.geofences.removeAll()
                        self.persistGeofences()
                    }
                    return
                }
                let identifierSet = Set(identifiers)
                self.runOnMainSync {
                    self.manager?.monitoredRegions
                        .filter { identifierSet.contains($0.identifier) }
                        .forEach { self.manager?.stopMonitoring(for: $0) }
                }
                self.withStoreLock {
                    self.geofences.removeAll { identifierSet.contains($0.identifier) }
                    self.persistGeofences()
                }
            }
        }
    }

    func getRegisteredGeofences() throws -> Promise<[GeofenceRegion]> {
        return Promise.async {
            return self.withStoreLock {
                self.geofences.map(bridgeSafeGeofence)
            }
        }
    }

    func startActivityRecognition(options: ActivityRecognitionOptions?) throws -> Promise<Void> {
        return Promise.async {
            try self.withLifecycleLock {
                try self.settleMotionAuthorization()
                self.standaloneMotionRequested = true
                self.updateMotionUpdates()
            }
        }
    }

    func stopActivityRecognition() throws -> Promise<Void> {
        return Promise.async {
            self.withLifecycleLock {
                self.standaloneMotionRequested = false
                self.updateMotionUpdates()
            }
            self.withListenerLock { /* Drain delivery from a stopped physical registration. */ }
        }
    }

    func syncStoredLocations() throws -> Promise<BackgroundHttpSyncResult> {
        return Promise.async {
            let generation = self.withStoreLock { self.storeGeneration }
            return self.syncScheduler.sync {
                self.performSyncStoredLocations(runGeneration: generation)
            }
        }
    }

    func handleLocations(
        _ locations: [CLLocation],
        runGeneration: UInt64,
        locationSessionGeneration: UInt64
    ) {
        guard !locations.isEmpty,
            isCurrentLocationSession(runGeneration, locationSessionGeneration)
        else { return }
        var deliveries: [(
            id: String,
            createdAt: Double,
            location: BackgroundLocation,
            event: BackgroundEventEnvelope
        )] = []
        deliveries.reserveCapacity(locations.count)

        for location in locations {
            let id = UUID().uuidString
            let createdAt = Date().timeIntervalSince1970 * 1000
            let coords = GeolocationCoordinates(
                latitude: location.coordinate.latitude,
                longitude: location.coordinate.longitude,
                altitude: .second(location.altitude),
                accuracy: location.horizontalAccuracy,
                altitudeAccuracy: .second(location.verticalAccuracy),
                heading: location.course >= 0 ? .second(location.course) : nil,
                speed: location.speed >= 0 ? .second(location.speed) : nil
            )
            let backgroundLocation = BackgroundLocation(
                id: id,
                source: .background,
                isFromBackground: true,
                provider: location.nitroGeolocationProvider,
                mocked: location.sourceInformation?.isSimulatedBySoftware,
                recordedAt: createdAt,
                activity: nil,
                battery: nil,
                coords: coords,
                timestamp: location.timestamp.timeIntervalSince1970 * 1000
            )
            let event = BackgroundEventEnvelope(
                notificationAction: nil,
                location: backgroundLocation,
                geofence: nil,
                activity: nil,
                providerStatus: nil,
                lifecycle: nil,
                result: nil,
                error: nil,
                id: UUID().uuidString,
                type: .location,
                timestamp: createdAt,
                deliveredToJS: false
            )
            deliveries.append((
                id: id,
                createdAt: createdAt,
                location: backgroundLocation,
                event: event
            ))
        }

        let acceptedForRun: Bool = withStoreLock {
            guard runGeneration == storeGeneration,
                self.locationSessionGeneration == locationSessionGeneration,
                locationSessionActive,
                options != nil
            else { return false }

            if shouldPersist() {
                storedLocations.reserveCapacity(storedLocations.count + deliveries.count)
                storedEvents.reserveCapacity(storedEvents.count + deliveries.count)
                for delivery in deliveries {
                    let location = delivery.location
                    storedLocations.append(StoredBackgroundLocation(
                        id: delivery.id,
                        deliveredToJS: false,
                        synced: false,
                        createdAt: delivery.createdAt,
                        source: location.source,
                        isFromBackground: true,
                        provider: location.provider,
                        mocked: location.mocked,
                        recordedAt: location.recordedAt,
                        activity: nil,
                        battery: nil,
                        coords: location.coords,
                        timestamp: location.timestamp
                    ))
                    storedEvents.append(
                        StoredBackgroundEventEnvelope(
                            event: delivery.event,
                            createdAt: delivery.createdAt,
                            id: delivery.event.id,
                            type: delivery.event.type,
                            timestamp: delivery.event.timestamp,
                            deliveredToJS: false
                        )
                    )
                }
                trimStoredLocationsIfNeeded()
                trimStoredEventsIfNeeded()
                persistLocationsAndEvents()
            }
            return true
        }
        guard acceptedForRun else { return }

        for delivery in deliveries {
            dispatchInProcess(
                event: delivery.event,
                location: delivery.location,
                runGeneration: runGeneration,
                locationSessionGeneration: locationSessionGeneration
            )
        }
        scheduleSyncIfNeeded(
            runGeneration: runGeneration,
            locationSessionGeneration: locationSessionGeneration
        )
    }

    func handleRegion(
        _ region: CLRegion,
        transition: GeofenceTransition,
        runGeneration: UInt64
    ) {
        guard let geofence = withStoreLock({ () -> GeofenceRegion? in
            guard runGeneration == storeGeneration else { return nil }
            return geofences.first(where: { $0.identifier == region.identifier })
        }) else {
            return
        }
        let timestamp = Date().timeIntervalSince1970 * 1000
        let event = BackgroundEventEnvelope(
            notificationAction: nil,
            location: nil,
            geofence: GeofenceEvent(
                region: geofence,
                transition: transition,
                location: nil,
                timestamp: timestamp
            ),
            activity: nil,
            providerStatus: nil,
            lifecycle: nil,
            result: nil,
            error: nil,
            id: UUID().uuidString,
            type: .geofence,
            timestamp: timestamp,
            deliveredToJS: false
        )
        let storedForRun: Bool = withStoreLock {
            guard runGeneration == storeGeneration else { return false }
            appendStoredEvent(
                StoredBackgroundEventEnvelope(
                    event: event,
                    createdAt: timestamp,
                    id: event.id,
                    type: event.type,
                    timestamp: event.timestamp,
                    deliveredToJS: false
                ),
                allowUnconfigured: true
            )
            persistEvents()
            return true
        }
        guard storedForRun else { return }
        dispatchInProcess(event: event, runGeneration: runGeneration)
    }

    private func validateBackgroundLocationMode() throws {
        guard hasBackgroundLocationMode() else {
            withStoreLock { state = .error }
            throw RuntimeError.error(
                withMessage: "UIBackgroundModes must include location for iOS background location"
            )
        }
    }

    private func apply(_ options: BackgroundLocationOptions) {
        runOnMainSync {
            guard let manager = self.manager else { return }
            manager.allowsBackgroundLocationUpdates = true
            manager.pausesLocationUpdatesAutomatically =
                options.ios?.pausesLocationUpdatesAutomatically ?? false
            manager.showsBackgroundLocationIndicator =
                options.ios?.showsBackgroundLocationIndicator ?? false
            manager.desiredAccuracy = options.accuracy?.ios.map {
                ParsedOptions.resolveAccuracy(preset: $0)
            } ?? kCLLocationAccuracyBest
            manager.distanceFilter = options.distanceFilter ?? kCLDistanceFilterNone
            manager.activityType = mapActivityType(options.ios?.activityType)
            if options.trackingMode == .significantchanges ||
                options.ios?.useSignificantChanges == true {
                manager.startMonitoringSignificantLocationChanges()
            } else {
                manager.startUpdatingLocation()
            }
        }
    }

    func runOnMainSync(_ work: @escaping () -> Void) {
        if Thread.isMainThread {
            work()
        } else {
            DispatchQueue.main.sync(execute: work)
        }
    }

    private func hasBackgroundLocationMode() -> Bool {
        guard let modes = Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] else {
            return false
        }
        return modes.contains("location")
    }

    func withStoreLock<T>(_ work: () throws -> T) rethrows -> T {
        storeLock.lock()
        defer { storeLock.unlock() }
        return try work()
    }

    func withListenerLock<T>(_ work: () throws -> T) rethrows -> T {
        listenerLock.lock()
        defer { listenerLock.unlock() }
        return try work()
    }

    func isCurrentGeneration(_ generation: UInt64) -> Bool {
        return withStoreLock { generation == storeGeneration }
    }

    private func loadPersistedStore() {
        withStoreLock {
            storedLocations = (defaults.array(forKey: locationsKey) as? [[String: Any]] ?? [])
                .compactMap(makeStoredLocation)
            let eventDictionaries = defaults.array(forKey: eventsKey) as? [[String: Any]] ?? []
            let needsLocationIndex = eventDictionaries.contains {
                $0["location"] == nil && $0["locationId"] != nil
            }
            let storedLocationsById = needsLocationIndex
                ? storedLocations.reduce(into: [String: StoredBackgroundLocation]()) { index, location in
                    index[location.id] = location
                }
                : [:]
            geofences = (defaults.array(forKey: geofencesKey) as? [[String: Any]] ?? [])
                .compactMap(makeGeofenceRegion)
            storedEvents = eventDictionaries
                .compactMap { makeStoredEvent($0, storedLocationsById: storedLocationsById) }
            options = defaults.dictionary(forKey: optionsKey).flatMap(makeBackgroundOptions)
        }
    }

    func persistStore() {
        withStoreLock {
            persistLocations()
            persistEvents()
            persistGeofences()
        }
    }

    func persistLocations() {
        withStoreLock {
            defaults.set(storedLocations.map(storedLocationDictionary), forKey: locationsKey)
        }
    }

    func persistEvents() {
        withStoreLock {
            defaults.set(storedEvents.map(storedEventDictionary), forKey: eventsKey)
        }
    }

    private func persistGeofences() {
        withStoreLock {
            defaults.set(geofences.map(geofenceDictionary), forKey: geofencesKey)
        }
    }

    private func persistLocationsAndEvents() {
        withStoreLock {
            persistLocations()
            persistEvents()
        }
    }

    private func shouldPersist(allowUnconfigured: Bool = false) -> Bool {
        guard let options else { return allowUnconfigured }
        return options.persist != false
    }

    // Default store cap (rows) applied when maxStored* is unset, matching the Android side. An
    // explicit value <= 0 means UNBOUNDED (no cap), preserving the library's original opt-out.
    private static let defaultMaxStoredRows = 10_000

    private func resolveMaxStored(_ configured: Double?, default def: Int) -> Int? {
        return iosStorageLimit(configured, defaultValue: def)
    }

    func appendStoredEvent(
        _ event: StoredBackgroundEventEnvelope,
        allowUnconfigured: Bool = false
    ) {
        withStoreLock {
            guard shouldPersist(allowUnconfigured: allowUnconfigured) else { return }
            storedEvents.append(event)
            trimStoredEventsIfNeeded()
        }
    }

    private func trimStoredLocationsIfNeeded() {
        if let max = resolveMaxStored(
            options?.maxStoredLocations,
            default: Self.defaultMaxStoredRows
        ), storedLocations.count > max {
            storedLocations = Array(storedLocations.suffix(max))
        }
    }

    private func trimStoredEventsIfNeeded() {
        if let max = resolveMaxStored(
            options?.maxStoredEvents,
            default: Self.defaultMaxStoredRows
        ), storedEvents.count > max {
            storedEvents = Array(storedEvents.suffix(max))
        }
    }

    private func persistOptions(_ options: BackgroundLocationOptions) {
        defaults.set(backgroundOptionsDictionary(options), forKey: optionsKey)
    }

}
