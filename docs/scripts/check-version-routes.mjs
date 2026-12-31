import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const build = path.join(root, "doc_build");
const { version } = JSON.parse(
  await readFile(
    path.join(root, "../packages/react-native-nitro-geolocation/package.json"),
    "utf8"
  )
);
const current = /^3\.\d+\.\d+$/.test(version) ? "v3" : "v2";
const redirects = await readFile(path.join(build, "_redirects"), "utf8");
if (redirects !== `/${current}/ / 301\n/${current}/* /:splat 301\n`) {
  throw new Error("The documentation archive must remain reachable");
}

let checked = 0;
for (const snapshot of ["v1", "v2", "v3"]) {
  const prefix = current === snapshot ? "" : `${snapshot}/`;
  const files = await readdir(path.join(root, "docs", snapshot), {
    recursive: true
  });
  for (const file of files.filter((file) => file.endsWith(".md"))) {
    const route = prefix + file.replace(/\.md$/, ".html");
    await access(path.join(build, route));
    checked++;
  }
  if (snapshot === "v1") continue;
  const migration = snapshot === "v2" ? "upgrade-from-v1" : "upgrade-from-v2";
  const home = await readFile(path.join(build, prefix, "index.html"), "utf8");
  const guide = await readFile(
    path.join(build, prefix, "guide/index.html"),
    "utf8"
  );
  for (const route of [
    "guide/quick-start",
    `guide/${migration}`,
    "background/overview"
  ]) {
    if (!home.includes(`href="./${route}.html"`)) {
      throw new Error(
        `${snapshot} home must keep ${route} on the selected version`
      );
    }
  }
  for (const route of [
    "guide/quick-start",
    `guide/${migration}`,
    "guide/community-migration",
    "guide/service-migration",
    "guide/expo-development-build",
    "background/overview",
    "guide/release-readiness",
    "guide/troubleshooting"
  ]) {
    if (!guide.includes(`href="/${prefix}${route}.html"`)) {
      throw new Error(`Missing ${snapshot} guide link to ${route}`);
    }
  }
  const api = await readFile(
    path.join(build, prefix, "guide/api.html"),
    "utf8"
  );
  if (
    !api.includes(
      'href="https://react-native-nitro-geolocation.pages.dev/v1/"'
    ) ||
    api.includes(">2.0 RC<")
  ) {
    throw new Error(`Invalid navigation on ${snapshot} API page`);
  }
  const overview = await readFile(
    path.join(build, prefix, "background/overview.html"),
    "utf8"
  );
  if (
    overview.includes("@react-native-nitro-geolocation/background") !==
    (snapshot === "v3")
  ) {
    throw new Error(`Incorrect background package on ${snapshot}`);
  }
}
console.log(`Verified ${checked} routes with ${current} at the site root.`);
