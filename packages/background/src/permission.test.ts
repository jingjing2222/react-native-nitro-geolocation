import { describe, expect, it } from "vitest";
import { permissionResult } from "./permission";
import type { BackgroundPermissionResult } from "./types";

describe("background permission guidance", () => {
  it.each([
    ["undetermined", "undetermined", true, false, "requestForeground"],
    ["denied", "denied", false, false, "requestForeground"],
    ["denied", "denied", false, true, "openSettings"],
    ["restricted", "restricted", false, true, "restricted"],
    ["granted", "denied", true, false, "requestBackground"],
    ["granted", "denied", false, false, "openSettings"],
    ["granted", "granted", false, true, "none"]
  ] as const)(
    "maps %s/%s to a single action",
    (foreground, background, inline, requested, action) => {
      const signals: BackgroundPermissionResult = {
        foreground,
        background,
        canRequestBackgroundInline: inline
      };
      expect(permissionResult(signals, requested)).toEqual({
        foreground,
        background,
        nextAction: action
      });
    }
  );
});
