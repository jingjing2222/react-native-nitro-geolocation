import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const core = "react-native-nitro-geolocation";
const background = "@react-native-nitro-geolocation/background";
const source = path.join(root, "packages", core);
const scratch = mkdtempSync(path.join(tmpdir(), "nitro-package-boundaries-"));
const read = (file) => readFileSync(file, "utf8");
const run = (cmd, args, cwd, env = process.env) => {
  try {
    return execFileSync(cmd, args, {
      cwd,
      env,
      encoding: "utf8",
      stdio: "pipe"
    });
  } catch (error) {
    console.error(error.stdout, error.stderr);
    throw error;
  }
};

function pack(folder) {
  const [metadata] = JSON.parse(
    run(
      "npm",
      ["pack", "--ignore-scripts", "--json", "--pack-destination", scratch],
      path.join(root, "packages", folder)
    )
  );
  assert.ok(
    !metadata.files.some(
      ({ path }) => path.includes("/test/") || /\.(test|spec)\.tsx?$/.test(path)
    )
  );
  return path.join(scratch, metadata.filename);
}

const coreContract = `
import { getCurrentPosition, getPermissionDetails, useWatchPosition, requestLocationSettings } from "react-native-nitro-geolocation";
import compat from "react-native-nitro-geolocation/compat";
const id: number = compat.watchPosition(() => {});
compat.clearWatch(id);
getCurrentPosition();
getPermissionDetails();
requestLocationSettings();
useWatchPosition({enabled: false});
// @ts-expect-error Background methods live only in the tracking package.
import { startBackgroundLocation as legacy } from "react-native-nitro-geolocation";
// @ts-expect-error The legacy subpath must not resolve.
import { getStoredBackgroundLocations as old } from "react-native-nitro-geolocation/background";
// @ts-expect-error Removed alias.
import { requestLocationSettingsDetailed } from "react-native-nitro-geolocation";
`;
const trackingContract = `
import { startBackgroundLocation, checkBackgroundPermission, getStoredBackgroundLocations,
  registerBackgroundTask, startActivityRecognition } from "@react-native-nitro-geolocation/background";
startBackgroundLocation({trackingMode: "significantChanges"});
getStoredBackgroundLocations({order: "desc", limit: 1});
registerBackgroundTask(async event => { if (event.type === "location") event.location.coords.latitude; });
checkBackgroundPermission().then(permission => {
  const action: "none" | "requestForeground" | "requestBackground" | "openSettings" | "restricted" = permission.nextAction;
  // @ts-expect-error The legacy flags could contradict one another.
  permission.needsSettingsRedirect;
});
// @ts-expect-error The background package exposes no foreground watches.
import { watchPosition as misplaced } from "@react-native-nitro-geolocation/background";
// @ts-expect-error Only tracking options control the pause policy.
startActivityRecognition({stopOnStill: true});
// @ts-expect-error An explicit tracking mode replaces the redundant iOS flag.
startBackgroundLocation({ios: {useSignificantChanges: true}});
`;

function prepareConsumer(app, names, archives) {
  const fixture = path.join(root, "examples/v0.87.1");
  for (const file of [
    "package.json",
    "permission.ts",
    "react-native.config.js"
  ]) {
    copyFileSync(path.join(fixture, file), path.join(app, file));
  }
  run(
    process.execPath,
    [
      path.join(root, "scripts/prepare-spm-consumer.mjs"),
      names[0] === core ? "core" : "background",
      ...names.map((name) => archives.get(name))
    ],
    app
  );
  const dependencies = JSON.parse(
    read(path.join(app, "package.json"))
  ).dependencies;
  for (const name of [core, background]) {
    assert.equal(
      dependencies[name],
      names.includes(name) ? `file:${archives.get(name)}` : undefined
    );
  }
  // Keep the offline install focused on the two tarballs. The host dependencies
  // are supplied below from the workspace.
  writeFileSync(path.join(app, "package.json"), '{"private":true}');
}

// Load the packed plugins by their public package names, the way Expo does
// during prebuild. No native project files or network access are required.
function verifyExpo(app, plugins) {
  const tracking = plugins.includes(background);
  const infoPlist = {
    NSLocationWhenInUseUsageDescription: "App copy",
    UIBackgroundModes: ["audio"]
  };
  const expo = {
    name: "NitroCheck",
    slug: "nitro-check",
    ios: { bundleIdentifier: "com.nitro.check", infoPlist },
    android: { package: "com.nitro.check" },
    plugins
  };
  writeFileSync(path.join(app, "app.json"), JSON.stringify({ expo }));
  const result = run(
    process.execPath,
    ["node_modules/expo/bin/cli", "config", "--type", "introspect", "--json"],
    app,
    { ...process.env, EXPO_OFFLINE: "1", EXPO_NO_TELEMETRY: "1" }
  );
  const { ios, android } = JSON.parse(result)._internal.modResults;
  const plist = ios.infoPlist;
  assert.equal(plist.NSLocationWhenInUseUsageDescription, "App copy");
  assert.equal(Boolean(plist.NSMotionUsageDescription), tracking);
  assert.equal(
    Boolean(plist.NSLocationAlwaysAndWhenInUseUsageDescription),
    tracking
  );
  assert.deepEqual(
    plist.UIBackgroundModes,
    tracking ? ["audio", "location"] : ["audio"]
  );
  const permissions = android.manifest.manifest["uses-permission"].map(
    (permission) => permission.$["android:name"]
  );
  for (const key of [
    "ACCESS_COARSE_LOCATION",
    "ACCESS_FINE_LOCATION",
    "ACCESS_BACKGROUND_LOCATION",
    "FOREGROUND_SERVICE",
    "FOREGROUND_SERVICE_LOCATION",
    "POST_NOTIFICATIONS"
  ]) {
    const expected =
      tracking ||
      key === "ACCESS_COARSE_LOCATION" ||
      key === "ACCESS_FINE_LOCATION";
    assert.equal(
      permissions.filter((name) => name === `android.permission.${key}`).length,
      Number(expected),
      key
    );
  }
}

function verifyDoctor(app, names) {
  const modules = path.join(app, "node_modules");
  const inspect = (name, project = app) => {
    const doctor = path.join(modules, name, "scripts", "doctor.mjs");
    const result = spawnSync(
      process.execPath,
      [doctor, "doctor", "--json", "--project", project],
      { encoding: "utf8" }
    );
    assert.ok(result.status === 0 || result.status === 1, result.stderr);
    return JSON.parse(result.stdout);
  };
  const hasConflict = (report) =>
    report.checks.some(
      ({ code }) => code === "background-duplicate-registration"
    );
  for (const name of names) assert.equal(hasConflict(inspect(name)), false);
  if (!names.includes(background)) return;
  const legacy = {
    name: core,
    version: "2.1.1",
    exports: { "./background": "./src/background/index.ts" }
  };
  for (const parent of [
    "legacy-library",
    "@acme/library",
    ".pnpm/legacy@1.0.0"
  ]) {
    const nested = path.join(modules, parent, "node_modules", core);
    mkdirSync(nested, { recursive: true });
    writeFileSync(path.join(nested, "package.json"), JSON.stringify(legacy));
    const conflict = inspect(background);
    assert.equal(hasConflict(conflict), true, parent);
    assert.equal(conflict.ok, false);
    rmSync(nested, { recursive: true });
    assert.equal(hasConflict(inspect(background)), false, parent);
  }

  const workspace = path.join(app, "workspace");
  const mobile = path.join(workspace, "apps/mobile");
  const library = path.join(workspace, "packages/library");
  const hoisted = path.join(workspace, "node_modules", core);
  const writeManifest = (dir, data) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "package.json"), JSON.stringify(data));
  };
  const conflict = () => hasConflict(inspect(background, mobile));
  writeManifest(hoisted, legacy);
  writeManifest(mobile, { dependencies: { [background]: "1.x" } });
  assert.equal(
    conflict(),
    false,
    "a sibling app may still use bundled tracking"
  );
  writeManifest(mobile, {
    dependencies: { [core]: "2.x", [background]: "1.x" }
  });
  assert.equal(conflict(), true, "hoisted 2.x");
  writeManifest(mobile, {
    dependencies: { library: "*", [background]: "1.x" }
  });
  writeManifest(library, { name: "library", dependencies: { [core]: "2.x" } });
  symlinkSync(library, path.join(workspace, "node_modules/library"), "dir");
  assert.equal(conflict(), true, "hoisted transitive 2.x");
  rmSync(hoisted, { recursive: true });
  assert.equal(conflict(), false, "hoisted 2.x removed");
  writeManifest(path.join(library, "node_modules", core), legacy);
  assert.equal(conflict(), true, "2.x inside a linked workspace");
}

function verifyPackage(directory, name) {
  const manifest = JSON.parse(read(path.join(directory, "package.json")));
  assert.equal(manifest.name, name);
  for (const field of [
    "dependencies",
    "peerDependencies",
    "optionalDependencies",
    "devDependencies"
  ]) {
    for (const other of [core, background])
      assert.equal(manifest[field]?.[other], undefined);
  }
  const tracking = name === background;
  const module = tracking ? "NitroGeolocationBackground" : "NitroGeolocation";
  const library = tracking ? "nitrogeobackground" : "nitrogeolocation";
  const xml = read(
    path.join(directory, "android/src/main/AndroidManifest.xml")
  );
  for (const [tag, count] of [
    ["uses-permission", 5],
    ["service", 3],
    ["receiver", 4]
  ]) {
    assert.equal(xml.split(`<${tag}`).length - 1, tracking ? count : 0);
  }
  const expected = tracking
    ? ["NitroBackgroundLocation"]
    : ["NitroGeolocation", "NitroGeolocationCompat"];
  const swift = read(
    path.join(directory, "nitrogen/generated/ios", `${module}Autolinking.swift`)
  );
  const android = read(
    path.join(directory, "nitrogen/generated/android", `${library}OnLoad.cpp`)
  );
  for (const object of [
    "NitroGeolocation",
    "NitroGeolocationCompat",
    "NitroBackgroundLocation"
  ]) {
    assert.equal(
      swift.split(`func create${object}(`).length - 1,
      Number(expected.includes(object))
    );
    assert.equal(
      android.split(`"${object}"`).length - 1,
      Number(expected.includes(object))
    );
  }
  assert.equal(manifest.exports["./background"], undefined);
  assert.ok(
    !read(path.join(directory, manifest.exports["."].browser)).includes(
      "react-native-nitro-modules"
    )
  );
}

try {
  const archives = new Map([
    [core, pack(core)],
    [background, pack("background")]
  ]);
  for (const names of [[core], [background], [core, background]]) {
    const app = mkdtempSync(path.join(scratch, "consumer-"));
    prepareConsumer(app, names, archives);
    run(
      "npm",
      [
        "install",
        "--ignore-scripts",
        "--offline",
        "--legacy-peer-deps",
        "--no-audit",
        "--no-fund",
        ...names.map((name) => archives.get(name))
      ],
      app
    );
    const modules = path.join(app, "node_modules");
    for (const dep of [
      "react",
      "@types/react",
      "react-native",
      "react-native-nitro-modules",
      "expo"
    ]) {
      const dest = path.join(modules, dep);
      mkdirSync(path.dirname(dest), { recursive: true });
      symlinkSync(path.resolve(source, "node_modules", dep), dest, "dir");
    }
    for (const name of names) verifyPackage(path.join(modules, name), name);
    verifyDoctor(app, names);
    run(
      process.execPath,
      [path.join(root, "examples/web-e2e/check-packed.mjs")],
      app
    );
    const contract = [
      names.includes(core) ? coreContract : "",
      names.includes(background) ? trackingContract : "",
      names.length === 2
        ? `
        const provider: import("react-native-nitro-geolocation").LocationProviderStatus =
          {} as import("@react-native-nitro-geolocation/background").LocationProviderStatus;
      `
        : ""
    ].join("\n");
    writeFileSync(path.join(app, "consumer.ts"), contract);
    run(
      path.join(source, "node_modules/.bin/tsc"),
      [
        "--noEmit",
        "--skipLibCheck",
        "--strict",
        "--target",
        "es2022",
        "--module",
        "esnext",
        "--moduleResolution",
        "bundler",
        "--jsx",
        "react-jsx",
        "permission.ts",
        "consumer.ts"
      ],
      app
    );

    const require = createRequire(path.join(app, "package.json"));
    const config = require(path.join(app, "react-native.config.js"));
    assert.equal(
      config.dependencies["react-native-nitro-modules"].platforms.ios,
      null
    );
    verifyExpo(app, names);
    if (names.length > 1) verifyExpo(app, [...names].reverse());
    console.log("Verified packed install", names.join(" + "));
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
