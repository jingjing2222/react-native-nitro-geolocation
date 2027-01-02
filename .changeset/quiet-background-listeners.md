---
"@react-native-nitro-geolocation/background": patch
---

Ignore queued background callbacks after `subscription.remove()`. Repeated cleanup detaches the native listener only once and leaves other subscriptions active.
