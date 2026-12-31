import { readFile, writeFile } from "node:fs/promises";

const { version } = JSON.parse(
  await readFile(
    new URL(
      "../../packages/react-native-nitro-geolocation/package.json",
      import.meta.url
    ),
    "utf8"
  )
);
// Only the default version lacks a physical prefix in Rspress. Never redirect
// an archived version to a page with a different API.
const current = /^3\.\d+\.\d+$/.test(version) ? "v3" : "v2";
await writeFile(
  new URL("../doc_build/_redirects", import.meta.url),
  `/${current}/ / 301\n/${current}/* /:splat 301\n`
);
