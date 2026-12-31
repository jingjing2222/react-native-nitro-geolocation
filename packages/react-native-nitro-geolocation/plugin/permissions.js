const FOREGROUND_PERMISSIONS = [
  "android.permission.ACCESS_COARSE_LOCATION",
  "android.permission.ACCESS_FINE_LOCATION"
];

const DEFAULT_WHEN_IN_USE_PERMISSION =
  "Allow $(PRODUCT_NAME) to access your location while you use the app.";
function validatePermissionOption(name, value) {
  if (value !== undefined && (typeof value !== "string" || !value.trim())) {
    throw new Error(`${name} must be a non-empty string`);
  }
}

function ensureAndroidPermission(manifest, name) {
  const permissions = Array.isArray(manifest["uses-permission"])
    ? manifest["uses-permission"]
    : [];
  let found = false;
  const nextPermissions = [];

  for (const permission of permissions) {
    if (permission?.$?.["android:name"] !== name) {
      nextPermissions.push(permission);
      continue;
    }
    if (found) continue;
    found = true;
    const attributes = { ...permission.$ };
    delete attributes["android:maxSdkVersion"];
    delete attributes["tools:node"];
    nextPermissions.push({ ...permission, $: attributes });
  }

  if (!found) nextPermissions.push({ $: { "android:name": name } });
  manifest["uses-permission"] = nextPermissions;
}


function setUsageDescription(info, key, option, value, fallback) {
  validatePermissionOption(option, value);
  const existing = info[key];
  if (typeof existing !== "string" || !existing.trim() ||
      (existing === fallback && value !== undefined)) {
    info[key] = value ?? fallback;
  }
}

function applyForegroundPermission(info, options) {
  setUsageDescription(info, "NSLocationWhenInUseUsageDescription",
    "locationWhenInUsePermission", options.locationWhenInUsePermission,
    DEFAULT_WHEN_IN_USE_PERMISSION);
}

module.exports = {
  FOREGROUND_PERMISSIONS, ensureAndroidPermission, applyForegroundPermission, setUsageDescription
};
