---
"react-native-nitro-geolocation": major
---

Use `react-native-nitro-geolocation` for foreground location, web and `/compat` without linking motion tracking or Android background components. Move tracking imports from the root and `/background` to `@react-native-nitro-geolocation/background`, move the Expo tracking options to its plugin and rebuild the native app. Request permissions explicitly and replace `requestLocationSettingsDetailed()` with `requestLocationSettings()`. Position hooks now respond to option changes and watch completion.
