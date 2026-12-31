import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import {
  documentationVersion,
  releaseTargets,
  syncVersionedDocumentation
} from "../../scripts/release-version-sync.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const docs = path.join(root, "docs/docs");
const markdown = async (version) =>
  (await readdir(path.join(docs, version), { recursive: true }))
    .filter((file) => file.endsWith(".md"))
    .sort();
const files = await markdown("v3");
for (const file of await markdown("v2")) {
  if (!files.includes(file)) throw new Error(`Missing v3 route for ${file}`);
}
const sources = [
  ...files.map((file) => path.join(docs, "v3", file)),
  path.join(root, "README.md"),
  ...releaseTargets.map(({ directory }) =>
    path.join(root, "packages", directory, "README.md")
  )
];
for (const target of releaseTargets) {
  const { version } = JSON.parse(
    await readFile(
      path.join(root, "packages", target.directory, "package.json"),
      "utf8"
    )
  );
  const pin = documentationVersion(target, version);
  for (const file of sources) {
    const current = await readFile(file, "utf8");
    if (syncVersionedDocumentation(current, target, version) !== current) {
      throw new Error(`Stale ${target.name} pin in ${file}`);
    }
    for (const line of current.split("\n")) {
      if (!/^(?:yarn add|npm install|npx expo install) /.test(line)) continue;
      for (const token of line.split(/\s+/)) {
        if (
          (token === target.name || token.startsWith(`${target.name}@`)) &&
          token !== `${target.name}@${pin}`
        ) {
          throw new Error(`Expected ${target.name}@${pin} in ${file}`);
        }
      }
    }
    if (
      /from ["']react-native-nitro-geolocation\/background["']/.test(current) &&
      !file.endsWith("upgrade-from-v2.md")
    ) {
      throw new Error(`Found a removed background import in ${file}`);
    }
  }
}
console.log(
  `Checked ${files.length} current pages and package installation pins.`
);
