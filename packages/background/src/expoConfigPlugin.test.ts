import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const plugin = require("../app.plugin.js") as {
  (config: Record<string, unknown>): Record<string, unknown>;
  applyAndroidManifest: (
    manifest: Record<string, unknown>,
    options?: { enableBackgroundLocation?: boolean }
  ) => Record<string, unknown>;
  applyInfoPlist: (
    infoPlist: Record<string, unknown>,
    options?: {
      enableBackgroundLocation?: boolean;
      locationAlwaysAndWhenInUsePermission?: string;
      locationWhenInUsePermission?: string;
    }
  ) => Record<string, unknown>;
};

function androidPermissionNames(manifest: Record<string, unknown>) {
  return (
    manifest["uses-permission"] as Array<{
      $: { "android:name": string };
    }>
  ).map((permission) => permission.$["android:name"]);
}

describe("background Expo config plugin", () => {
  it("registers Android and iOS mods only when the plugin is invoked", () => {
    const config = plugin({ name: "Fixture", slug: "fixture" });

    expect(config).toHaveProperty("mods.android.manifest");
    expect(config).toHaveProperty("mods.ios.infoPlist");
  });

  it("configures explicit background access idempotently", () => {
    const manifest: Record<string, unknown> = {};
    const infoPlist: Record<string, unknown> = {};
    const options = {
      locationWhenInUsePermission: "Use location for nearby deliveries.",
      locationAlwaysAndWhenInUsePermission:
        "Use location to continue an active delivery."
    };

    plugin.applyAndroidManifest(manifest, options);
    plugin.applyAndroidManifest(manifest, options);
    plugin.applyInfoPlist(infoPlist, options);
    plugin.applyInfoPlist(infoPlist, options);

    expect(new Set(androidPermissionNames(manifest))).toEqual(
      new Set([
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.FOREGROUND_SERVICE",
        "android.permission.FOREGROUND_SERVICE_LOCATION",
        "android.permission.POST_NOTIFICATIONS"
      ])
    );
    expect(androidPermissionNames(manifest)).toHaveLength(6);
    expect(infoPlist).toMatchObject({
      NSLocationWhenInUseUsageDescription:
        "Use location for nearby deliveries.",
      NSLocationAlwaysAndWhenInUseUsageDescription:
        "Use location to continue an active delivery.",
      UIBackgroundModes: ["location"]
    });
  });

  it("preserves existing app copy and unrelated modes", () => {
    const plist = {
      NSLocationWhenInUseUsageDescription: "Existing app location text",
      NSMotionUsageDescription: "Existing app motion text",
      UIBackgroundModes: ["audio"]
    };
    plugin.applyInfoPlist(plist, {
      locationWhenInUsePermission: "Alternative"
    });
    expect(plist.NSLocationWhenInUseUsageDescription).toBe(
      "Existing app location text"
    );
    expect(plist.NSMotionUsageDescription).toBe("Existing app motion text");
    expect(plist.UIBackgroundModes).toEqual(["audio", "location"]);
    expect(() =>
      plugin.applyInfoPlist({}, { locationAlwaysAndWhenInUsePermission: "" })
    ).toThrow(
      "locationAlwaysAndWhenInUsePermission must be a non-empty string"
    );
  });
});
