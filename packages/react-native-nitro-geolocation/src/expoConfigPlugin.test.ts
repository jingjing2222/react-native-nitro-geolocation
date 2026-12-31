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

describe("opt-in Expo config plugin", () => {
  it("registers Android and iOS mods only when the plugin is invoked", () => {
    const config = plugin({ name: "Fixture", slug: "fixture" });

    expect(config).toHaveProperty("mods.android.manifest");
    expect(config).toHaveProperty("mods.ios.infoPlist");
  });

  it("adds only missing foreground permissions and preserves app-owned values", () => {
    const manifest = {
      "uses-permission": [
        {
          $: {
            "android:maxSdkVersion": "30",
            "android:name": "android.permission.ACCESS_COARSE_LOCATION",
            "tools:node": "remove"
          }
        },
        { $: { "android:name": "com.example.CUSTOM" } }
      ]
    };
    const infoPlist = {
      NSLocationWhenInUseUsageDescription: "Keep the app's existing copy."
    };

    plugin.applyAndroidManifest(manifest);
    plugin.applyAndroidManifest(manifest);
    plugin.applyInfoPlist(infoPlist);

    expect(androidPermissionNames(manifest)).toEqual([
      "android.permission.ACCESS_COARSE_LOCATION",
      "com.example.CUSTOM",
      "android.permission.ACCESS_FINE_LOCATION"
    ]);
    expect(
      (manifest["uses-permission"] as Array<{ $: Record<string, string> }>)[0].$
    ).toEqual({
      "android:name": "android.permission.ACCESS_COARSE_LOCATION"
    });
    expect(infoPlist.NSLocationWhenInUseUsageDescription).toBe(
      "Keep the app's existing copy."
    );
  });

  it("directs old background settings to the standalone plugin", () => {
    expect(() =>
      plugin.applyAndroidManifest({}, { enableBackgroundLocation: true })
    ).toThrow("@react-native-nitro-geolocation/background");
    expect(() =>
      plugin.applyInfoPlist({}, { enableBackgroundLocation: true })
    ).toThrow("@react-native-nitro-geolocation/background");
    const plist = plugin.applyInfoPlist({});
    expect(plist).not.toHaveProperty("NSMotionUsageDescription");
    expect(plist).not.toHaveProperty("UIBackgroundModes");
  });

  it("rejects empty permission copy instead of generating an invalid app", () => {
    expect(() =>
      plugin.applyInfoPlist({}, { locationWhenInUsePermission: "  " })
    ).toThrow("locationWhenInUsePermission must be a non-empty string");
  });

  it("rejects a string background flag instead of enabling sensitive permissions", () => {
    expect(() =>
      plugin.applyAndroidManifest({}, {
        enableBackgroundLocation: "false"
      } as unknown as {
        enableBackgroundLocation?: boolean;
      })
    ).toThrow("enableBackgroundLocation must be a boolean");
    expect(() =>
      plugin.applyInfoPlist({}, {
        enableBackgroundLocation: "true"
      } as unknown as {
        enableBackgroundLocation?: boolean;
      })
    ).toThrow("enableBackgroundLocation must be a boolean");
  });
});
