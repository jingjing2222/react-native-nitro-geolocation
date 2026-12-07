---
"react-native-nitro-geolocation": minor
---

Report `provider: "accessory"` on iOS 15+ when CoreLocation says an external accessory, such as a CarPlay vehicle, produced the location fix. Background locations on iOS now carry the same provider detection instead of always reporting `unknown`.

`LocationProviderUsed` gains the `"accessory"` member. TypeScript code that handles every provider value exhaustively (for example a `switch` with a `never` check in its `default` branch) needs an `"accessory"` case.
