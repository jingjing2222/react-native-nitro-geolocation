---
title: Background events
---

# Background events

Subscribe to `onBackgroundEvent` in the standalone background package to
observe location fixes, geofences, activity changes, HTTP sync results and
errors. The stream also carries provider changes, native iOS pause and resume
events, and custom notification actions on Android.

```ts
import { onBackgroundEvent } from '@react-native-nitro-geolocation/background';

const subscription = onBackgroundEvent((event) => {
  switch (event.type) {
    case 'providerChange':
      console.log(event.providerStatus.locationServicesEnabled);
      break;
    case 'lifecycle':
      console.log(event.lifecycle.state, event.lifecycle.timestamp);
      break;
    case 'notificationAction':
      console.log(event.notificationAction.actionId);
      break;
    default:
      handleExistingBackgroundEvent(event);
  }
});

subscription.remove();
```

On Android and iOS, each subscription receives its own initial
`providerChange` snapshot. Later provider changes are delivered once per active
subscriber. Removing a subscription also removes its provider watcher.
Browser listeners return a subscription that can be removed, but emit no events.

Provider snapshots are live-only and are not stored. iOS `lifecycle` events are
stored when the background configuration has persistence enabled, matching
location, geofence, activity, HTTP sync, and Android `notificationAction` events.
Android does not synthesize Core Location lifecycle events. Custom notification
actions are available on Android. See [Android setup](../background/setup-android.md#custom-notification-actions-20)
for configuration and Headless JS delivery.

## Listen only for iOS lifecycle events

`onLocationLifecycleChange()` filters the unified stream for pause and resume
events. Remove the subscription when the component unmounts.

```ts
import { onLocationLifecycleChange } from '@react-native-nitro-geolocation/background';

const subscription = onLocationLifecycleChange(({ state }) => {
  if (state === 'paused') showPausedTrackingState();
});

subscription.remove();
```

The behavior is still observational. A pause does not automatically restart
tracking, and start/stop calls do not fabricate lifecycle events.

## Handle retries

Live delivery and native storage can overlap. Deduplicate by event ID, then
acknowledge successfully handled records. See [storage and recovery](../background/storage.md)
for the query order and delivery flags. On Android, register your
[Headless JS handler](../background/headless-js.md) at the app entry point.
