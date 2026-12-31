---
"react-native-nitro-geolocation": major
"@react-native-nitro-geolocation/background": major
---

Move background tracking, native storage, geofences, activity recognition and sync to the independent `@react-native-nitro-geolocation/background` package. Replace root and `/background` tracking imports, move the Expo plugin options and rebuild the native app. The main package keeps permission details, foreground watches, web and `/compat` without linking motion tracking or Android background components.

Use `requestLocationSettings()` for structured results and request permissions explicitly. Position hooks now react to option changes and watch completion. Stored records default to oldest first, with `order: "desc"` for newest first. Check `nextAction` before explicitly opening settings.
