# Storage Recovery

JavaScript listeners are delivery. Native storage is the source of truth.

```ts
import {
  getStoredBackgroundLocations,
  markStoredBackgroundLocationsDelivered,
} from '@react-native-nitro-geolocation/background';

const locations = await getStoredBackgroundLocations({
  includeDelivered: false,
  limit: 100,
});

await uploadToYourServer(locations);

await markStoredBackgroundLocationsDelivered(
  locations.map((location) => location.id)
);
```

For locations and events, `order: 'asc'` (default) returns the oldest records
first. Choose `order: 'desc'` for the most recent records. Filtering precedes
ordering and the limit. Each query returns up to 100 records by default.
`limit: 0` returns no records. Native HTTP sync continues to process the
oldest pending locations first.

The tracking options `maxStoredLocations` and `maxStoredEvents` control how
many records the device keeps. Omit them to use the built-in caps. Setting
either to `0` disables that cap, so the app must manage retention itself.

Use `getStoredBackgroundEvents()` for mixed event recovery. This includes
iOS `lifecycle` and Android `notificationAction` events when persistence is
enabled. Custom notification actions can be selected with
`getStoredBackgroundEvents({ types: ['notificationAction'] })`.
`providerChange` events are live snapshots for active JavaScript subscriptions
and are not written to the background store.

Handle stored events idempotently using the event ID, then acknowledge them with
`markStoredBackgroundEventsDelivered()`. A notification action can reach the
live listener or Headless JS before the same event is recovered from storage.
