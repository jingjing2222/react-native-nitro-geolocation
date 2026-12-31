// The distributed packages never import each other. Keep the small set of shared
// sources in sync in the repository and include a private copy in each tarball.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const packages = path.resolve(import.meta.dirname, "../packages");
const core = path.join(packages, "react-native-nitro-geolocation");
const background = path.join(packages, "background");
const check = process.argv.includes("--check");
const java = "android/src/main/java/com/margelo/nitro/nitrogeolocation";
const shared = [
  "src/locationTypes.ts",
  "plugin/permissions.js",
  "scripts/doctor-core.mjs",
  "spm/runtime/Package.swift",
  "ios/CLLocation+GeolocationMetadata.swift",
  "ios/IOSLocationAccuracy.swift",
  "ios/IOSProviderStatus.swift",
  "ios/IOSProviderStatusWatcher.swift",
  ...[
    "AndroidGranularityMapping",
    "AndroidProviderStatusReader",
    "AndroidProviderStatusWatcher",
    "HostContext"
  ].map((name) => `${java}/${name}.kt`)
];

for (const file of shared) {
  const source = await readFile(path.join(core, file), "utf8");
  const dest = path.join(
    background,
    file.replace("nitrogeolocation", "nitrogeobackground")
  );
  const body = source.replaceAll(
    "com.margelo.nitro.nitrogeolocation",
    "com.margelo.nitro.nitrogeobackground"
  );
  if (check) {
    if ((await readFile(dest, "utf8")) !== body) {
      throw new Error(`Shared source differs in ${file}. Run yarn codegen.`);
    }
  } else {
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, body);
  }
}
