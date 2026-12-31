// Configure a throwaway copy of the RN 0.87 example from packed archives.
import { readFileSync, writeFileSync } from "node:fs";

const [variant, primary, extra] = process.argv.slice(2);
const core = "react-native-nitro-geolocation";
const background = "@react-native-nitro-geolocation/background";
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
if (
  !primary ||
  !["core", "background"].includes(variant) ||
  (variant === "background" && extra) ||
  manifest.dependencies[core] !== "workspace:*"
) {
  throw new Error(
    "Expected a fresh RN 0.87 example and one archive per selected package"
  );
}

if (variant === "background") {
  delete manifest.dependencies[core];
  manifest.dependencies[background] = `file:${primary}`;
  writeFileSync(
    "react-native.config.js",
    `const { withNitroGeolocationBackgroundSwiftPM } = require("${background}/spm");
module.exports = process.env.NITRO_GEOLOCATION_EXAMPLE_USE_COCOAPODS === "1"
  ? {}
  : withNitroGeolocationBackgroundSwiftPM({});
`
  );
  writeFileSync(
    "permission.ts",
    `import { checkBackgroundPermission } from "${background}";
export async function checkPermission() {
  return (await checkBackgroundPermission()).foreground;
}
`
  );
} else {
  manifest.dependencies[core] = `file:${primary}`;
  if (extra) {
    manifest.dependencies[background] = `file:${extra}`;
    writeFileSync(
      "permission.ts",
      `import { checkPermission as checkForeground } from "${core}";
import { checkBackgroundPermission } from "${background}";
export async function checkPermission() {
  const [foreground, tracking] = await Promise.all([checkForeground(), checkBackgroundPermission()]);
  return [foreground, tracking.foreground].join(" / ");
}
`
    );
  }
}
writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
