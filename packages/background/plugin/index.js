const {
  withAndroidManifest,
  withInfoPlist
} = require("expo/config-plugins");

const { FOREGROUND_PERMISSIONS, ensureAndroidPermission, applyForegroundPermission, setUsageDescription } = require("./permissions");

const BACKGROUND_PERMISSIONS = [
  "android.permission.ACCESS_BACKGROUND_LOCATION",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_LOCATION",
  "android.permission.POST_NOTIFICATIONS"
];

const DEFAULT_ALWAYS_PERMISSION =
  "Allow $(PRODUCT_NAME) to access your location during active background features.";

function applyAndroidManifest(manifest) {
  for (const permission of [...FOREGROUND_PERMISSIONS, ...BACKGROUND_PERMISSIONS]) {
    ensureAndroidPermission(manifest, permission);
  }
  return manifest;
}

function applyInfoPlist(infoPlist, options = {}) {
  applyForegroundPermission(infoPlist, options);
  setUsageDescription(infoPlist, "NSLocationAlwaysAndWhenInUseUsageDescription",
    "locationAlwaysAndWhenInUsePermission", options.locationAlwaysAndWhenInUsePermission,
    DEFAULT_ALWAYS_PERMISSION);
  setUsageDescription(infoPlist, "NSMotionUsageDescription", "motionPermission",
    options.motionPermission, "Allow $(PRODUCT_NAME) to detect activity changes during location tracking.");
  const modes = Array.isArray(infoPlist.UIBackgroundModes) ? infoPlist.UIBackgroundModes : [];
  infoPlist.UIBackgroundModes = [...new Set([...modes, "location"])];
  return infoPlist;
}

function withNitroGeolocationBackground(config, options = {}) {
  const withAndroid = withAndroidManifest(config, (androidConfig) => {
    applyAndroidManifest(androidConfig.modResults.manifest, options);
    return androidConfig;
  });
  return withInfoPlist(withAndroid, (iosConfig) => {
    applyInfoPlist(iosConfig.modResults, options);
    return iosConfig;
  });
}

module.exports = withNitroGeolocationBackground;
module.exports.applyAndroidManifest = applyAndroidManifest;
module.exports.applyInfoPlist = applyInfoPlist;
