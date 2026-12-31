import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  releaseTargets,
  syncPodfileLockVersion,
  syncVersionedDocumentation
} from "./release-version-sync.mjs";

const root = path.resolve(import.meta.dirname, "..");
const docs = path.join(root, "docs/docs/v3");
const lock = path.join(root, "examples/v0.81.1/ios/Podfile.lock");
let lockContents = await readFile(lock, "utf8");
const files = [
  path.join(root, "README.md"),
  ...(await readdir(docs, { recursive: true }))
    .filter((file) => file.endsWith(".md"))
    .map((file) => path.join(docs, file))
];
const releases = [];
for (const target of releaseTargets) {
  const dir = path.join(root, "packages", target.directory);
  const { version } = JSON.parse(
    await readFile(path.join(dir, "package.json"), "utf8")
  );
  lockContents = syncPodfileLockVersion(lockContents, target, version);
  releases.push({ target, version });
  files.push(path.join(dir, "README.md"));
}

for (const file of files) {
  const current = await readFile(file, "utf8");
  let updated = current;
  for (const { target, version } of releases) {
    updated = syncVersionedDocumentation(updated, target, version);
  }
  if (current !== updated) await writeFile(file, updated);
}
if (lockContents !== (await readFile(lock, "utf8"))) {
  await writeFile(lock, lockContents);
}

for (const { target, version } of releases) {
  console.log(`Synchronized ${target.name}@${version}`);
}
