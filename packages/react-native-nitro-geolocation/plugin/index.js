const {
  withAndroidManifest,
  withInfoPlist
} = require("expo/config-plugins");

const { FOREGROUND_PERMISSIONS, ensureAndroidPermission, applyForegroundPermission } = require("./permissions");

function validateOptions(options) {
  if (options.enableBackgroundLocation !== undefined && typeof options.enableBackgroundLocation !== "boolean") {
    throw new Error("enableBackgroundLocation must be a boolean");
  }
  if (options.enableBackgroundLocation === true || options.locationAlwaysAndWhenInUsePermission !== undefined) {
    throw new Error("Move background location options to the @react-native-nitro-geolocation/background Expo plugin. For iOS watch-only updates, configure UIBackgroundModes manually.");
  }
}

function applyAndroidManifest(manifest, options = {}) {
  validateOptions(options);
  for (const permission of FOREGROUND_PERMISSIONS) ensureAndroidPermission(manifest, permission);
  return manifest;
}

function applyInfoPlist(infoPlist, options = {}) {
  validateOptions(options);
  applyForegroundPermission(infoPlist, options);
  return infoPlist;
}

function withNitroGeolocation(config, options = {}) {
  const withAndroid = withAndroidManifest(config, (androidConfig) => {
    applyAndroidManifest(androidConfig.modResults.manifest, options);
    return androidConfig;
  });
  return withInfoPlist(withAndroid, (iosConfig) => {
    applyInfoPlist(iosConfig.modResults, options);
    return iosConfig;
  });
}

module.exports = withNitroGeolocation;
module.exports.applyAndroidManifest = applyAndroidManifest;
module.exports.applyInfoPlist = applyInfoPlist;
