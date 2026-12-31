import {
  existsSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const MINIMUM_REACT_NATIVE = { major: 0, minor: 75 };

function check(code, status, message, remediation) {
  return { code, status, message, ...(remediation ? { remediation } : {}) };
}

function readText(file) {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
}

function declaredDependency(packageJson, name) {
  for (const section of [
    "dependencies",
    "devDependencies",
    "peerDependencies",
    "optionalDependencies"
  ]) {
    const version = packageJson[section]?.[name];
    if (typeof version === "string") return version;
  }
  return undefined;
}

function reactNativeVersionStatus(version) {
  const parsed = parseReactNativeVersion(version);
  if (!parsed) return "unknown";
  const { major, minor } = parsed;
  if (
    major > MINIMUM_REACT_NATIVE.major ||
    (major === MINIMUM_REACT_NATIVE.major &&
      minor >= MINIMUM_REACT_NATIVE.minor)
  ) {
    return "supported";
  }
  return "unsupported";
}

function parseReactNativeVersion(version) {
  const match = version?.match(/(?:^|[^\d])(\d+)\.(\d+)(?:\.\d+)?/);
  if (!match) return undefined;
  return { major: Number(match[1]), minor: Number(match[2]) };
}

function findFiles(directory, fileName, depth = 0, maxDepth = 6) {
  if (depth > maxDepth || !existsSync(directory)) return [];

  const results = [];
  for (const entry of readdirSync(directory)) {
    if (["build", "Pods", ".git"].includes(entry)) continue;
    const candidate = path.join(directory, entry);
    let metadata;
    try {
      metadata = statSync(candidate);
    } catch {
      continue;
    }
    if (metadata.isFile() && entry === fileName) results.push(candidate);
    if (metadata.isDirectory()) {
      results.push(...findFiles(candidate, fileName, depth + 1, maxDepth));
    }
  }
  return results;
}

function activeAndroidPermission(manifest, name) {
  const withoutComments = manifest.replace(/<!--[\s\S]*?-->/g, "");
  const tags =
    withoutComments.match(/<uses-permission(?:-sdk-\d+)?\b[^>]*>/gi) ?? [];
  return tags.some((tag) => {
    const declaresName = new RegExp(
      `\\bandroid:name\\s*=\\s*["']${name.replaceAll(".", "\\.")}["']`,
      "i"
    ).test(tag);
    const removesNode = /\btools:node\s*=\s*["'](?:remove|removeAll)["']/i.test(
      tag
    );
    const limitsSdk = /\bandroid:maxSdkVersion\s*=/i.test(tag);
    return declaresName && !removesNode && !limitsSdk;
  });
}

function inspectAndroid(project, checks, reactNativeVersion) {
  const android = path.join(project, "android");
  if (!existsSync(android)) {
    checks.push(
      check(
        "android-project",
        "warning",
        "No generated android directory was found.",
        "Run the native prebuild first, then rerun the doctor to verify Android configuration."
      )
    );
    return;
  }

  const properties = readText(path.join(android, "gradle.properties")) ?? "";
  function effectiveBooleanProperty(name) {
    const values = [
      ...properties.matchAll(
        new RegExp(
          `^\\s*${name.replace(".", "\\.")}\\s*=\\s*(true|false)\\s*$`,
          "gim"
        )
      )
    ];
    const environment = process.env[`ORG_GRADLE_PROJECT_${name}`];
    const value = environment ?? values.at(-1)?.[1];
    return value?.toLowerCase() === "true";
  }
  const architectureEnabled =
    effectiveBooleanProperty("newArchEnabled") ||
    effectiveBooleanProperty("react.newArchEnabled");
  checks.push(
    architectureEnabled
      ? check(
          "android-new-architecture",
          "pass",
          "Android enables React Native's New Architecture."
        )
      : check(
          "android-new-architecture",
          "error",
          `Android does not explicitly enable React Native's New Architecture${reactNativeVersion ? ` for React Native ${reactNativeVersion.major}.${reactNativeVersion.minor}` : ""}.`,
          "Set newArchEnabled=true or react.newArchEnabled=true in android/gradle.properties (or the matching ORG_GRADLE_PROJECT_ environment variable) and rebuild the app."
        )
  );

  const sourceManifest = path.join(android, "app/src/main/AndroidManifest.xml");
  const manifest = readText(sourceManifest) ?? "";
  for (const permission of ["COARSE", "FINE"]) {
    const name = `android.permission.ACCESS_${permission}_LOCATION`;
    const code = `android-permission-${permission.toLowerCase()}`;
    checks.push(
      activeAndroidPermission(manifest, name)
        ? check(code, "pass", `${name} is active in the main app manifest.`)
        : check(
            code,
            "error",
            `${name} is missing from the app manifest.`,
            `Add <uses-permission android:name="${name}" /> to android/app/src/main/AndroidManifest.xml.`
          )
    );
  }
}

function parsePbxObjects(contents) {
  const lines = contents.split(/\r?\n/);
  const objects = new Map();
  for (let index = 0; index < lines.length; index += 1) {
    const inline = lines[index].match(
      /^\s*([A-F0-9]{24})(?: \/\*.*\*\/)? = \{(.*)\};\s*$/
    );
    if (inline) {
      objects.set(inline[1], inline[2]);
      continue;
    }
    const start = lines[index].match(
      /^(\s+)([A-F0-9]{24})(?: \/\*.*\*\/)? = \{\s*$/
    );
    if (!start) continue;
    const [, indentation, identifier] = start;
    const body = [];
    for (index += 1; index < lines.length; index += 1) {
      if (lines[index] === `${indentation}};`) break;
      body.push(lines[index]);
    }
    objects.set(identifier, body.join("\n"));
  }
  return objects;
}

function buildSetting(block, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = [
    ...block.matchAll(new RegExp(`\\b${escapedName}\\s*=\\s*([^;{}]*);`, "g"))
  ];
  const value = matches.at(-1)?.[1].trim();
  if (value === undefined) return undefined;
  if (value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  return value;
}

function resolvedBuildSetting(settings, name, resolving = new Set()) {
  if (resolving.has(name)) return undefined;
  const raw = settings.get(name);
  if (raw === undefined) return undefined;
  resolving.add(name);
  let unresolved = false;
  const value = raw.replace(
    /\$\(([^)]+)\)|\$\{([^}]+)\}/g,
    (_, first, second) => {
      const variable = String(first ?? second).split(":", 1)[0];
      const replacement = resolvedBuildSetting(settings, variable, resolving);
      if (replacement === undefined) {
        unresolved = true;
        return "";
      }
      return replacement;
    }
  );
  resolving.delete(name);
  return unresolved ? undefined : value;
}

function configurationList(objects, listId) {
  const list = listId ? objects.get(listId) : undefined;
  const ids = list?.match(/[A-F0-9]{24}/g) ?? [];
  return ids.flatMap((identifier) => {
    const block = objects.get(identifier);
    if (!block?.includes("isa = XCBuildConfiguration;")) return [];
    return [{ block, name: buildSetting(block, "name") }];
  });
}

function readXcconfig(file, visiting = new Set()) {
  if (visiting.has(file)) return [];
  visiting.add(file);
  const contents = readText(file);
  if (!contents) {
    visiting.delete(file);
    return [];
  }
  const settings = [];
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.replace(/\/\/.*$/, "").trim();
    const include = line.match(/^#include\??\s+["<](.*)[">]$/);
    if (include) {
      settings.push(
        ...readXcconfig(path.resolve(path.dirname(file), include[1]), visiting)
      );
      continue;
    }
    const setting = line.match(/^([A-Za-z0-9_.]+)\s*(\?=|=)\s*(.*?)\s*$/);
    if (setting) {
      settings.push({
        name: setting[1],
        operator: setting[2],
        value: setting[3]
      });
    }
  }
  visiting.delete(file);
  return settings;
}

function pbxAssignments(block) {
  return [...block.matchAll(/\b([A-Za-z0-9_.]+)\s*=\s*([^;{}]*);/g)].map(
    (match) => ({ name: match[1], operator: "=", value: match[2].trim() })
  );
}

function applyAssignments(settings, assignments) {
  for (const assignment of assignments) {
    if (assignment.operator === "?=" && settings.has(assignment.name)) continue;
    const inherited = settings.get(assignment.name) ?? "";
    let value = assignment.value.trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    value = value.replace(/\$\(inherited\)|\$\{inherited\}/g, inherited);
    settings.set(assignment.name, value);
  }
}

function effectiveBuildSettings(layers, builtIns) {
  const settings = new Map(Object.entries(builtIns));
  for (const assignments of layers) applyAssignments(settings, assignments);
  return settings;
}

function objectRelativePath(objects, identifier, visiting = new Set()) {
  if (visiting.has(identifier)) return undefined;
  visiting.add(identifier);
  const block = objects.get(identifier);
  if (!block) return undefined;
  const isGroup = block.includes("isa = PBXGroup;");
  const ownPath =
    buildSetting(block, "path") ?? (isGroup ? "" : buildSetting(block, "name"));
  if (ownPath === undefined) return undefined;
  const sourceTree = buildSetting(block, "sourceTree");
  if (sourceTree === "SOURCE_ROOT" || path.isAbsolute(ownPath)) return ownPath;
  const parent = [...objects.entries()].find(
    ([, candidate]) =>
      candidate.includes("isa = PBXGroup;") &&
      new RegExp(`(?:\\(|,)\\s*${identifier}(?:\\s|,|\\))`).test(candidate)
  )?.[0];
  if (!parent) return ownPath;
  const parentPath = objectRelativePath(objects, parent, visiting) ?? "";
  return parentPath ? path.join(parentPath, ownPath) : ownPath;
}

function xcconfigSettings(pbxproj, objects, configuration) {
  const reference = configuration.match(
    /baseConfigurationReference = ([A-F0-9]{24})/
  )?.[1];
  const configuredPath = reference
    ? objectRelativePath(objects, reference)
    : undefined;
  if (!configuredPath) return [];
  return readXcconfig(
    path.resolve(path.dirname(path.dirname(pbxproj)), configuredPath)
  );
}

function applicationBuildConfigurations(pbxproj) {
  const contents = readText(pbxproj);
  if (!contents) return [];
  const objects = parsePbxObjects(contents);
  const configurations = [];
  const project = [...objects.values()].find((block) =>
    block.includes("isa = PBXProject;")
  );
  const projectListId = project?.match(
    /buildConfigurationList = ([A-F0-9]{24})/
  )?.[1];
  const projectConfigurations = configurationList(objects, projectListId);

  for (const target of objects.values()) {
    if (
      !target.includes("isa = PBXNativeTarget;") ||
      !target.includes('productType = "com.apple.product-type.application";')
    ) {
      continue;
    }
    const listId = target.match(/buildConfigurationList = ([A-F0-9]{24})/)?.[1];
    const targetName = buildSetting(target, "name") ?? "App";
    const projectDirectory = path.dirname(path.dirname(pbxproj));
    for (const configuration of configurationList(objects, listId)) {
      const projectConfiguration = projectConfigurations.find(
        (candidate) => candidate.name === configuration.name
      );
      const builtIns = {
        SRCROOT: projectDirectory,
        PROJECT_DIR: projectDirectory,
        TARGET_NAME: targetName,
        PRODUCT_NAME: targetName,
        EXECUTABLE_NAME: targetName
      };
      configurations.push({
        settings: effectiveBuildSettings(
          [
            projectConfiguration
              ? xcconfigSettings(pbxproj, objects, projectConfiguration.block)
              : [],
            projectConfiguration
              ? pbxAssignments(projectConfiguration.block)
              : [],
            xcconfigSettings(pbxproj, objects, configuration.block),
            pbxAssignments(configuration.block)
          ],
          builtIns
        )
      });
    }
  }
  return configurations;
}

function resolveInfoPlist(pbxproj, setting) {
  let relative = setting
    .replace(/^\$\((?:SRCROOT|PROJECT_DIR)\)\/?/, "")
    .replace(/^\$\{(?:SRCROOT|PROJECT_DIR)\}\/?/, "");
  if (relative.includes("$(") || relative.includes("${")) return undefined;
  if (path.isAbsolute(relative)) return relative;
  relative = relative.replace(/^\.\//, "");
  return path.resolve(path.dirname(path.dirname(pbxproj)), relative);
}

function nonEmptyUsageDescription(contents, key) {
  if (!contents) return false;
  const withoutComments = contents.replace(/<!--[\s\S]*?-->/g, "");
  const match = withoutComments.match(
    new RegExp(
      `<key>\\s*${key}\\s*</key>\\s*<string>([\\s\\S]*?)</string>`,
      "i"
    )
  );
  return Boolean(match?.[1].trim());
}

function inspectApplicationPlists(
  ios,
  key = "NSLocationWhenInUseUsageDescription"
) {
  const pbxprojects = findFiles(ios, "project.pbxproj", 0, 3);
  const results = [];
  for (const pbxproj of pbxprojects) {
    for (const configuration of applicationBuildConfigurations(pbxproj)) {
      const generatesInfoPlist =
        resolvedBuildSetting(
          configuration.settings,
          "GENERATE_INFOPLIST_FILE"
        )?.toUpperCase() === "YES";
      const generatedDescription = resolvedBuildSetting(
        configuration.settings,
        `INFOPLIST_KEY_${key}`
      );
      if (
        generatesInfoPlist &&
        generatedDescription?.trim() &&
        (key !== "UIBackgroundModes" ||
          /\blocation\b/.test(generatedDescription))
      ) {
        results.push(true);
        continue;
      }
      const setting = resolvedBuildSetting(
        configuration.settings,
        "INFOPLIST_FILE"
      );
      const infoPlist = setting
        ? resolveInfoPlist(pbxproj, setting)
        : undefined;
      const contents = infoPlist ? readText(infoPlist) : undefined;
      if (key === "UIBackgroundModes") {
        const modes = contents
          ?.replace(/<!--[\s\S]*?-->/g, "")
          .match(
            /<key>\s*UIBackgroundModes\s*<\/key>\s*<array>([\s\S]*?)<\/array>/
          );
        results.push(/<string>\s*location\s*<\/string>/.test(modes?.[1] ?? ""));
      } else {
        results.push(nonEmptyUsageDescription(contents, key));
      }
    }
  }
  return results;
}

function inspectIos(project, checks) {
  const ios = path.join(project, "ios");
  if (!existsSync(ios)) {
    checks.push(
      check(
        "ios-project",
        "warning",
        "No generated ios directory was found.",
        "Run the native prebuild first, then rerun the doctor to verify iOS configuration."
      )
    );
    return;
  }

  const applicationResults = inspectApplicationPlists(ios);
  const hasResolvedApplication = applicationResults.length > 0;
  const hasDescription =
    hasResolvedApplication && applicationResults.every((result) => result);
  checks.push(
    hasDescription
      ? check(
          "ios-when-in-use-description",
          "pass",
          "NSLocationWhenInUseUsageDescription is configured."
        )
      : check(
          "ios-when-in-use-description",
          "error",
          hasResolvedApplication
            ? "A non-empty NSLocationWhenInUseUsageDescription is missing from an app target build configuration."
            : "Could not resolve an application target Info.plist or generated usage-description setting.",
          "Set a user-facing NSLocationWhenInUseUsageDescription for every app target build configuration."
        )
  );
}

// Follow the app's dependency graph so a hoisted 2.x copy or a linked
// workspace is visible without scanning unrelated apps in the monorepo.
function hasBundledTracking(project) {
  const visited = new Set();
  const core = "react-native-nitro-geolocation";

  // Preserve detection of nested and pnpm copies under the app itself,
  // including packages missing a dependency declaration.
  function nested(modules) {
    if (!existsSync(modules)) return false;
    const real = realpathSync(modules);
    if (visited.has(real)) return false;
    visited.add(real);
    const direct = path.join(real, core);
    if (existsSync(path.join(direct, "package.json")) && visit(direct))
      return true;
    return readdirSync(real, { withFileTypes: true }).some((entry) => {
      if (!entry.isDirectory() || entry.name === ".bin") return false;
      const directory = path.join(real, entry.name);
      if (entry.name.startsWith("@") || entry.name === ".pnpm") {
        return readdirSync(directory).some((name) =>
          nested(path.join(directory, name, "node_modules"))
        );
      }
      return nested(path.join(directory, "node_modules"));
    });
  }

  function visit(directory, root = false) {
    const real = realpathSync(directory);
    if (visited.has(real)) return false;
    visited.add(real);
    const file = path.join(real, "package.json");
    let manifest;
    try {
      manifest = JSON.parse(readText(file));
    } catch {
      return false;
    }
    if (
      manifest?.name === core &&
      (manifest.exports?.["./background"] ||
        (/^2\./.test(manifest.version) && !manifest.exports))
    )
      return true;

    // Resolve package directories even if their exports hide package.json.
    const search = createRequire(file).resolve.paths(core);
    const dependencies = {
      ...manifest?.dependencies,
      ...manifest?.optionalDependencies,
      ...manifest?.peerDependencies,
      ...(root && manifest?.devDependencies)
    };
    return Object.keys(dependencies).some((name) => {
      const modules = search.find((base) =>
        existsSync(path.join(base, name, "package.json"))
      );
      return modules && visit(path.join(modules, name));
    });
  }

  return visit(project, true) || nested(path.join(project, "node_modules"));
}

function inspectTracking(project, checks) {
  if (hasBundledTracking(project)) {
    checks.push(
      check(
        "background-duplicate-registration",
        "error",
        "Another installed package registers NitroBackgroundLocation.",
        "Remove v2, including transitive copies, or upgrade it to v3 and rebuild."
      )
    );
  }
  const android = path.join(project, "android");
  if (existsSync(android)) {
    const manifest =
      readText(path.join(android, "app/src/main/AndroidManifest.xml")) ?? "";
    if (
      !activeAndroidPermission(
        manifest,
        "android.permission.ACCESS_BACKGROUND_LOCATION"
      )
    ) {
      checks.push(
        check(
          "android-background-permission",
          "error",
          "The app does not declare ACCESS_BACKGROUND_LOCATION.",
          "Add the background location permission to the app manifest."
        )
      );
    }
  }
  const ios = path.join(project, "ios");
  if (!existsSync(ios)) return;
  for (const key of [
    "NSLocationAlwaysAndWhenInUseUsageDescription",
    "NSMotionUsageDescription",
    "UIBackgroundModes"
  ]) {
    const results = inspectApplicationPlists(ios, key);
    if (!results.length || !results.every(Boolean)) {
      checks.push(
        check(
          `ios-${key}`,
          "error",
          `Check ${key} in the app target.`,
          key === "UIBackgroundModes"
            ? "Enable the location background mode."
            : "Add a usage description for every configuration."
        )
      );
    }
  }
}

export function inspectProject(projectPath, { tracking = false } = {}) {
  const project = path.resolve(projectPath);
  const checks = [];
  const packageJsonPath = path.join(project, "package.json");
  let packageJson;

  try {
    packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
    checks.push(
      check("project-package", "pass", "Project package.json is readable.")
    );
  } catch {
    checks.push(
      check(
        "project-package",
        "error",
        `Could not read a valid package.json at ${packageJsonPath}.`,
        "Pass --project with the React Native app root and fix any package.json syntax errors."
      )
    );
    return createReport(project, checks);
  }

  const declaredReactNative = declaredDependency(packageJson, "react-native");
  const reactNative = resolveReactNativeVersion(project, declaredReactNative);
  const versionStatus = reactNativeVersionStatus(reactNative);
  if (versionStatus === "supported") {
    checks.push(
      check(
        "react-native-version",
        "pass",
        `React Native ${reactNative} satisfies the 0.75+ requirement.`
      )
    );
  } else if (versionStatus === "unsupported") {
    checks.push(
      check(
        "react-native-version",
        "error",
        `React Native ${reactNative} is below the supported 0.75+ range.`,
        "Upgrade React Native to 0.75 or newer before installing Nitro Geolocation."
      )
    );
  } else {
    checks.push(
      check(
        "react-native-version",
        "warning",
        declaredReactNative
          ? `Could not determine the React Native version from ${declaredReactNative}.`
          : "react-native is not declared in package.json.",
        "Declare a concrete React Native 0.75+ version and rerun the doctor."
      )
    );
  }

  const nitro = declaredDependency(packageJson, "react-native-nitro-modules");
  checks.push(
    nitro
      ? check(
          "nitro-modules-dependency",
          "pass",
          `react-native-nitro-modules ${nitro} is declared.`
        )
      : check(
          "nitro-modules-dependency",
          "error",
          "react-native-nitro-modules is not declared.",
          "Install react-native-nitro-modules in your app."
        )
  );

  inspectAndroid(project, checks, parseReactNativeVersion(reactNative));
  inspectIos(project, checks);
  if (tracking) inspectTracking(project, checks);
  return createReport(project, checks);
}

function resolveReactNativeVersion(project, declaredVersion) {
  let directory = project;
  for (let depth = 0; depth < 6; depth += 1) {
    const installedPackage = readText(
      path.join(directory, "node_modules/react-native/package.json")
    );
    if (installedPackage) {
      try {
        const version = JSON.parse(installedPackage).version;
        if (typeof version === "string") return version;
      } catch {
        return declaredVersion;
      }
    }
    const parent = path.dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  return declaredVersion;
}

function createReport(project, checks) {
  const summary = { pass: 0, warning: 0, error: 0 };
  for (const item of checks) summary[item.status] += 1;
  return { ok: summary.error === 0, project, summary, checks };
}

export function formatReport(report) {
  const marker = { pass: "PASS", warning: "WARN", error: "FAIL" };
  const lines = [`Nitro Geolocation doctor: ${report.project}`, ""];
  for (const item of report.checks) {
    lines.push(`[${marker[item.status]}] ${item.message}`);
    if (item.remediation) lines.push(`       ${item.remediation}`);
  }
  lines.push(
    "",
    `${report.summary.pass} passed, ${report.summary.warning} warnings, ${report.summary.error} errors`
  );
  return `${lines.join("\n")}\n`;
}
