# Permissions

Read `checkBackgroundPermission()` before presenting an action. It returns the
foreground and background grants separately. Use `nextAction` to decide what
to offer. Calling `requestBackgroundPermission()` no longer opens Settings on
the app's behalf.

| `nextAction` | App behavior |
| --- | --- |
| `none` | Confirm both grants before starting tracking. |
| `requestForeground` | Explain foreground use and request it from a user action. |
| `requestBackground` | Explain the additional access and request a background upgrade. |
| `openSettings` | Offer an explicit button to open the app's settings. |
| `restricted` | Explain the restriction and leave tracking off. |

```ts
import {
  checkBackgroundPermission,
  openAppLocationSettings,
  requestBackgroundPermission,
} from '@react-native-nitro-geolocation/background';

export async function onPermissionButtonPress() {
  const permission = await checkBackgroundPermission();
  switch (permission.nextAction) {
    case 'requestForeground':
    case 'requestBackground':
      return requestBackgroundPermission();
    case 'openSettings':
      await openAppLocationSettings();
      break;
  }
  return permission;
}
```

Call `checkBackgroundPermission()` again when the app becomes active. Android
11 and later require a Settings step for background access. On iOS a When In
Use grant can remain unchanged after an Always request, without a new delegate
callback. The request can return the current state before the user decides.
