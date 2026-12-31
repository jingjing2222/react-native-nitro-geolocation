import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  documentationVersion,
  releaseTargets,
  syncPodfileLockVersion,
  syncVersionedDocumentation
} from "../scripts/release-version-sync.mjs";

const [core, background] = releaseTargets;
const manifest = async (relativePath) =>
  JSON.parse(await readFile(new URL(relativePath, import.meta.url), "utf8"));

test("the example keeps the independent workspace links during versioning", async () => {
  const example = await manifest("../examples/v0.81.1/package.json");
  for (const name of [
    core.name,
    background.name,
    "@react-native-nitro-geolocation/rozenite-plugin"
  ]) {
    assert.equal(example.dependencies[name], "workspace:*");
  }
});

test("preview documentation targets the first release of each package", () => {
  assert.equal(documentationVersion(core, "2.1.1"), "3.0.0");
  assert.equal(documentationVersion(background, "0.0.0"), "1.0.0");
  assert.equal(documentationVersion(core, "3.0.0-rc.2"), "3.0.0-rc.2");
  assert.throws(() => documentationVersion(core, "4.0.0"), /Unsupported/);
  assert.throws(
    () => documentationVersion(background, "1.0.0-rc.01"),
    /Unsupported/
  );
});

test("package-specific pins change without rewriting other versions or archives", () => {
  const input = [
    `yarn add ${core.name}@3.0.0 ${background.name}@1.0.0`,
    `npm install ${core.name}@2.1.1`,
    `npx expo install react-native-nitro-modules@0.37.1 ${core.name}@3.0.0`,
    "Version 3.0.0 links to /v2/guide/"
  ].join("\n");
  const updated = syncVersionedDocumentation(input, core, "3.0.1");
  assert.equal(
    updated,
    input.replaceAll(`${core.name}@3.0.0`, `${core.name}@3.0.1`)
  );
  const rc = syncVersionedDocumentation(updated, background, "1.1.0-rc.1");
  assert.equal(rc, updated.replace("@1.0.0", "@1.1.0-rc.1"));
  const final = syncVersionedDocumentation(rc, background, "1.1.0");
  assert.equal(final, updated.replace("@1.0.0", "@1.1.0"));
  assert.equal(syncVersionedDocumentation(final, core, "3.0.1"), final);
});

test("Podfile.lock requires one exact entry per native module", () => {
  const input =
    "PODS:\n  - NitroGeolocation (2.1.1):\n  - NitroGeolocationBackground (0.0.0):\n  - NitroModules (0.35.10):\n";
  const first = syncPodfileLockVersion(input, core, "3.0.0");
  assert.equal(first, input.replace("2.1.1", "3.0.0"));
  assert.equal(
    syncPodfileLockVersion(first, background, "1.0.0"),
    first.replace("Background (0.0.0)", "Background (1.0.0)")
  );
  assert.throws(
    () => syncPodfileLockVersion("PODS:\n", core, "3.0.0"),
    /exactly one/
  );
  assert.throws(
    () => syncPodfileLockVersion(input + input, background, "1.0.0"),
    /exactly one/
  );
});
