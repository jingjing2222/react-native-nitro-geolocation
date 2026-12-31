import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

// Build from a temporary npm install so browser resolution cannot use source aliases.
const root = process.cwd();
const { dependencies } = JSON.parse(
  await readFile(path.join(root, "package.json"), "utf8")
);
const core = "react-native-nitro-geolocation";
const background = "@react-native-nitro-geolocation/background";
const entry = path.join(root, "browser.mjs");
const exports = [];
if (dependencies[core]) {
  exports.push(
    `export * as foreground from "${core}";`,
    `export { default as compat } from "${core}/compat";`
  );
}
if (dependencies[background])
  exports.push(`export * as tracking from "${background}";`);
assert.ok(exports.length);
await writeFile(entry, exports.join("\n"));
await build({
  root,
  configFile: false,
  logLevel: "error",
  plugins: [
    {
      name: "reject-native-imports",
      enforce: "pre",
      resolveId(id) {
        if (/^(react-native|react-native-nitro-modules)(\/|$)/.test(id)) {
          throw new Error(`Native import in browser build: ${id}`);
        }
      }
    }
  ],
  build: {
    lib: { entry, formats: ["es"], fileName: () => "consumer.mjs" }
  }
});

const api = await import(
  pathToFileURL(path.join(root, "dist/consumer.mjs")).href
);
if (dependencies[core]) {
  assert.deepEqual(api.foreground.getActiveWatches(), []);
  assert.equal(api.foreground.startBackgroundLocation, undefined);
  assert.equal(typeof api.compat.watchPosition, "function");
}
if (dependencies[background]) {
  assert.equal(api.tracking.watchPosition, undefined);
  await assert.rejects(
    api.tracking.checkBackgroundPermission(),
    /not available in the browser/
  );
}
