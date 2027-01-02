# @react-native-nitro-geolocation/background

## 1.0.1

### Patch Changes

- f74b41b: Ignore queued background callbacks after `subscription.remove()`. Repeated cleanup detaches the native listener only once and leaves other subscriptions active.

## 1.0.0

### Major Changes

- 5ff82cd: Install `@react-native-nitro-geolocation/background` independently for tracking, native storage, geofences, activity recognition, Headless JS and HTTP sync. Replace 2.x tracking imports and rebuild the app to keep existing records and registrations. Check `nextAction` before opening settings. Stored records default to oldest first. Use `order: "desc"` for newest first. A zero query limit returns no records. Configuration and start failures now reject their promises.
