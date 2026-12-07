// Package both hosts from the same native implementations and public API.
// The React Native package owns shared files. overrides/ owns NitroUI host adapters.
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const target = dirname(fileURLToPath(import.meta.url));
const source = join(target, "../../packages/react-native-nitro-geolocation");
const hostOnly = new Set([
  "HostContext.kt",
  "HostBackgroundTask.kt",
  "NitroGeolocationPackage.kt",
  "NitroBackgroundHeadlessTaskService.kt",
  "task.ts"
]);

function adaptSource(path, text) {
  if (path.endsWith(".nitro.ts")) {
    const name = basename(path, ".nitro.ts");
    return text
      .replace(
        'import type { HybridObject } from "react-native-nitro-modules";',
        `import { Android, Apple, type HybridObject } from "nitro-core";\nexport * from "#nitro/${name}";`
      )
      .replace(
        /export interface (\w+)\s+extends HybridObject<[^>]+> {/,
        `@Apple({ language: "swift", implementation: { className: "${name}" } })\n@Android({ language: "kotlin", implementation: { className: "${name}" } })\nexport declare class ${name} extends HybridObject {\n  public constructor();`
      );
  }
  return text
    .replace('from "react-native"', 'from "nitro-ui-core"')
    .replace('import { NitroModules } from "react-native-nitro-modules";\n', "")
    .replace(/import type { (Nitro\w+) } from /g, "import { $1 } from ")
    .replace(
      /NitroModules\.createHybridObject<(\w+)>\(\s*"\1"\s*\)/g,
      "new $1()"
    )
    .replace(
      'export { BACKGROUND_LOCATION_TASK_NAME, registerBackgroundTask } from "./task";',
      ""
    );
}

// Adapt the ABI differences between Nitro 0.x and Nitro 1 at the host boundary.
function adaptNative(path, text) {
  const name = basename(path).split(".")[0];
  if (path.endsWith("AndroidManifest.xml")) {
    return text
      .replace(
        / {4}<service\s+android:name="\.background.NitroBackgroundHeadlessTaskService"[\s\S]*?\/>\n\n/,
        ""
      )
      .replaceAll(
        'android:name=".background.',
        'android:name="com.margelo.nitro.nitrogeolocation.background.'
      );
  }
  if (path.endsWith(".swift")) {
    return text
      .replace(/class (Nitro\w+): Hybrid/g, "final class $1: Hybrid")
      .replaceAll("-> Promise<", "-> any Promise<")
      .replaceAll("return Promise.async", "return .async")
      .replace(/RuntimeError\.error\(\s*withMessage:\s*/g, "RuntimeError(")
      .replace(
        "override init() {\n        super.init()",
        "override init() throws {\n        try super.init()"
      );
  }
  if (path.endsWith("NitroGeoLog.kt")) {
    return text.replace(
      "com.margelo.nitro.nitrogeolocation.BuildConfig",
      "com.margelo.nitroui.runtime.BuildConfig"
    );
  }
  const spec = `Hybrid${name}Spec`;
  if (!text.includes(`: ${spec}()`)) return text;
  const companion = `companion object : ${spec}.Companion {\n        override fun constructor() = ${name}()`;
  const adapted = text.replace(`: ${spec}()`, `: ${name}Callbacks()`);
  return adapted.includes("companion object {")
    ? adapted.replace("companion object {", companion)
    : `${adapted.trimEnd().slice(0, -1)}    ${companion}\n    }\n}\n`;
}

for (const dir of ["src", "ios", "android/src/main"]) {
  const out = join(target, dir);
  rmSync(out, { recursive: true, force: true });
  for (const entry of readdirSync(join(source, dir), {
    recursive: true,
    withFileTypes: true
  })) {
    if (!entry.isFile() || hostOnly.has(entry.name)) continue;
    const path = join(entry.parentPath, entry.name);
    if (dir === "src" && /\.web\.|\.test\.|__tests__|\/web\//.test(path))
      continue;
    if (
      dir.startsWith("android") &&
      !path.endsWith(".kt") &&
      entry.name !== "AndroidManifest.xml"
    )
      continue;
    const dest = join(target, path.slice(source.length + 1));
    mkdirSync(dirname(dest), { recursive: true });
    if (dir === "src")
      writeFileSync(dest, adaptSource(path, readFileSync(path, "utf8")));
    else writeFileSync(dest, adaptNative(path, readFileSync(path, "utf8")));
  }
}
for (const dir of readdirSync(join(target, "overrides"))) {
  cpSync(join(target, "overrides", dir), join(target, dir), {
    recursive: true
  });
}
