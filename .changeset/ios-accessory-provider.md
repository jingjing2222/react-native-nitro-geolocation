---
"react-native-nitro-geolocation": minor
---

Report `provider: "accessory"` on iOS 15+ when CoreLocation says an external accessory, such as a CarPlay vehicle, produced the location fix. Background locations on iOS now carry the same provider detection instead of always reporting `unknown`.
