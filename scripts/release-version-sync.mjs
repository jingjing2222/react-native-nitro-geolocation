const versionPattern =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-rc\.(0|[1-9]\d*))?$/;

export const releaseTargets = [
  {
    directory: "react-native-nitro-geolocation",
    name: "react-native-nitro-geolocation",
    pod: "NitroGeolocation",
    major: 3
  },
  {
    directory: "background",
    name: "@react-native-nitro-geolocation/background",
    pod: "NitroGeolocationBackground",
    major: 1
  }
];

// The feature branch carries the preceding versions until Changesets consumes
// the two major changesets. Pin the forthcoming versions in its preview docs.
export function documentationVersion(target, version) {
  const match = versionPattern.exec(version);
  if (!match || ![target.major - 1, target.major].includes(Number(match[1]))) {
    throw new Error(`Unsupported ${target.name} version ${version}`);
  }
  return Number(match[1]) === target.major ? version : `${target.major}.0.0`;
}

export function syncVersionedDocumentation(text, target, version) {
  const pin = documentationVersion(target, version);
  // Only rewrite pins for this package. Preserve changelog references, Nitro
  // versions and the other package's independently released version.
  return text.replace(
    new RegExp(
      `${target.name}@${target.major}\\.\\d+\\.\\d+(?:-rc\\.\\d+)?(?![\\w.+-])`,
      "g"
    ),
    `${target.name}@${pin}`
  );
}

export function syncPodfileLockVersion(text, target, version) {
  documentationVersion(target, version);
  const pattern = new RegExp(`^  - ${target.pod} \\(([^)]+)\\):$`, "gm");
  const matches = [...text.matchAll(pattern)];
  if (matches.length !== 1 || !versionPattern.test(matches[0][1])) {
    throw new Error(`Expected exactly one versioned ${target.pod} pod entry`);
  }
  return text.replace(pattern, `  - ${target.pod} (${version}):`);
}
