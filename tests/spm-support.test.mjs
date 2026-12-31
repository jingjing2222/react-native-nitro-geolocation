import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const packageDir = path.join(root, "packages/react-native-nitro-geolocation");
const { withNitroGeolocationSwiftPM } = require(
  path.join(packageDir, "spm/config.cjs")
);
const { expectedChecksum } = require(
  path.join(packageDir, "spm/ensure-artifacts.cjs")
);

test("SwiftPM app config disables only Nitro's separate iOS autolink target", () => {
  const input = {
    dependencies: {
      existing: { platforms: { android: null } },
      "react-native-nitro-modules": { platforms: { android: {} } }
    },
    project: { ios: { sourceDir: "ios" } }
  };

  const output = withNitroGeolocationSwiftPM(input);

  assert.deepEqual(output.project, input.project);
  assert.deepEqual(output.dependencies.existing, input.dependencies.existing);
  assert.deepEqual(
    output.dependencies["react-native-nitro-modules"].platforms,
    { android: {}, ios: null }
  );
});

test("SwiftPM checksum parser rejects malformed and mismatched sidecars", () => {
  const checksum = "a".repeat(64);
  assert.equal(
    expectedChecksum(`${checksum}  artifact.zip\n`, "artifact.zip"),
    checksum
  );
  assert.throws(
    () => expectedChecksum("not-a-checksum artifact.zip", "artifact.zip"),
    /Invalid SHA-256/
  );
  assert.throws(
    () => expectedChecksum(`${checksum} other.zip`, "artifact.zip"),
    /different asset/
  );
});

test("the foreground SwiftPM installer refuses bundled 2.x releases", async () => {
  const checkout = await mkdtemp(path.join(os.tmpdir(), "spm-split-test-"));
  try {
    const manifest = JSON.parse(
      await readFile(path.join(packageDir, "package.json"), "utf8")
    );
    manifest.version = "2.1.1";
    await writeFile(
      path.join(checkout, "package.json"),
      JSON.stringify(manifest)
    );
    await cp(path.join(packageDir, "spm"), path.join(checkout, "spm"), {
      recursive: true
    });
    await cp(
      path.join(packageDir, "Package.swift"),
      path.join(checkout, "Package.swift")
    );
    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [path.join(checkout, "spm/ensure-artifacts.cjs")],
          {
            env: {
              ...process.env,
              NITRO_GEOLOCATION_SPM_ARTIFACTS_DIR: "",
              NITRO_GEOLOCATION_SPM_CACHE_DIR: path.join(checkout, "cache"),
              NITRO_GEOLOCATION_SPM_PREBUILT_URL_BASE: "file:///unused"
            },
            stdio: "pipe"
          }
        ),
      /2\.x releases include background tracking/
    );
  } finally {
    await rm(checkout, { recursive: true, force: true });
  }
});

test("SwiftPM artifact preparation creates a complete isolated package", async () => {
  const temporary = await mkdtemp(
    path.join(os.tmpdir(), "nitro-geo-spm-test-")
  );
  const artifacts = path.join(temporary, "artifacts");
  const cache = path.join(temporary, "cache");
  await mkdir(path.join(artifacts, "NitroModules.xcframework"), {
    recursive: true
  });
  await mkdir(path.join(artifacts, "NitroGeolocation.xcframework"), {
    recursive: true
  });

  try {
    execFileSync(
      process.execPath,
      [path.join(packageDir, "spm/ensure-artifacts.cjs")],
      {
        env: {
          ...process.env,
          NITRO_GEOLOCATION_SPM_ARTIFACTS_DIR: artifacts,
          NITRO_GEOLOCATION_SPM_CACHE_DIR: cache
        },
        stdio: "pipe"
      }
    );

    const packageJson = JSON.parse(
      await readFile(path.join(packageDir, "package.json"), "utf8")
    );
    const prepared = path.join(
      cache,
      packageJson.version,
      "NitroGeolocationSPM-v2"
    );
    const backgroundDir = path.join(root, "packages/background");
    await mkdir(path.join(artifacts, "NitroGeolocationBackground.xcframework"));
    execFileSync(
      process.execPath,
      [path.join(backgroundDir, "spm/ensure-artifacts.cjs")],
      {
        env: {
          ...process.env,
          NITRO_GEOLOCATION_BACKGROUND_SPM_ARTIFACTS_DIR: artifacts,
          NITRO_GEOLOCATION_SPM_CACHE_DIR: cache
        }
      }
    );
    const background = require(path.join(backgroundDir, "spm/artifacts.cjs"));
    const preparedBackground = background.preparedPackagePath({
      NITRO_GEOLOCATION_SPM_CACHE_DIR: cache
    });
    assert.ok(background.isPrepared(preparedBackground));
    assert.notEqual(preparedBackground, prepared);
    assert.equal(
      background.runtimePackagePath(preparedBackground),
      background.runtimePackagePath(prepared)
    );
    for (const directory of [prepared, preparedBackground]) {
      assert.equal(
        existsSync(
          path.join(directory, "prebuilds/spm/NitroModules.xcframework")
        ),
        false
      );
    }
    assert.equal(existsSync(path.join(prepared, "Package.swift")), true);
    assert.equal(
      existsSync(
        path.join(cache, "nitro-runtime-0.37.1/NitroModules.xcframework")
      ),
      true
    );
    assert.equal(
      existsSync(
        path.join(prepared, "prebuilds/spm/NitroGeolocation.xcframework")
      ),
      true
    );
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});

test("the shipped manifest links both binaries and forces ObjC registration", async () => {
  const manifest = await readFile(
    path.join(packageDir, "Package.swift"),
    "utf8"
  );
  assert.match(manifest, /NitroModulesRuntime/);
  assert.doesNotMatch(manifest, /NitroModules\.xcframework/);
  assert.match(manifest, /NitroGeolocation\.xcframework/);
  assert.match(manifest, /name: "NitroGeolocationSPM"/);
  assert.match(manifest, /\.unsafeFlags\(\["-ObjC"\]\)/);
});

test("the checked-in SwiftPM consumer pins the validated RN and Nitro versions", async () => {
  const exampleDir = path.join(root, "examples/v0.87.1");
  const manifest = JSON.parse(
    await readFile(path.join(exampleDir, "package.json"), "utf8")
  );
  const config = await readFile(
    path.join(exampleDir, "react-native.config.js"),
    "utf8"
  );

  assert.equal(manifest.dependencies["react-native"], "0.87.1");
  assert.equal(manifest.dependencies["react-native-nitro-modules"], "0.37.1");
  assert.equal(
    manifest.dependencies["react-native-nitro-geolocation"],
    "workspace:*"
  );
  assert.equal(
    manifest.scripts["spm:setup"],
    "react-native spm scaffold --deintegrate --yes"
  );
  assert.match(config, /withNitroGeolocationSwiftPM/);
  assert.match(config, /NITRO_GEOLOCATION_EXAMPLE_USE_COCOAPODS/);
});

test(
  "SwiftPM scaffold and build syncs share local artifacts without leaking environment",
  {
    skip: process.platform === "win32"
  },
  async () => {
    const script = await readFile(
      path.join(root, "scripts/test-spm-rn087.sh"),
      "utf8"
    );
    const consumer = script.slice(
      script.lastIndexOf("\n(\n"),
      script.lastIndexOf("\n)\n") + 2
    );
    const work = path.join(os.tmpdir(), "nitro spm env test");
    const output = execFileSync(
      "bash",
      [
        "-eu",
        "-c",
        `
    report() {
      "$SPM_TEST_NODE" -e 'console.log(JSON.stringify({
        command: process.argv[1],
        cache: process.env.NITRO_GEOLOCATION_SPM_CACHE_DIR,
        artifacts: process.env.NITRO_GEOLOCATION_SPM_ARTIFACTS_DIR,
        unrelated: process.env.SPM_TEST_UNRELATED
      }))' "$1"
    }
    bundle() { report scaffold; }
    xcodebuild() { report build; }
    ${consumer}
    report parent
  `
      ],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          APP_DIR: root,
          ROOT_DIR: root,
          WORK_DIR: work,
          SPM_TEST_NODE: process.execPath,
          SPM_TEST_UNRELATED: "preserved",
          NITRO_GEOLOCATION_SPM_CACHE_DIR: "original cache",
          NITRO_GEOLOCATION_SPM_ARTIFACTS_DIR: "original artifacts"
        }
      }
    );
    const observations = output
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.deepEqual(observations, [
      ...["scaffold", "build", "build", "build"].map((command) => ({
        command,
        cache: path.join(work, "spm-cache"),
        artifacts: path.join(root, "build/ios-spm-prebuilt/staging"),
        unrelated: "preserved"
      })),
      {
        command: "parent",
        cache: "original cache",
        artifacts: "original artifacts",
        unrelated: "preserved"
      }
    ]);
  }
);
