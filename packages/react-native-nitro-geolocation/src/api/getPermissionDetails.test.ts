import { expect, it, vi } from "vitest";
import { getPermissionDetails } from "./getPermissionDetails";

const create = vi.hoisted(() =>
  vi.fn((name: string) => {
    if (name !== "NitroGeolocation") throw new Error(name);
    return {
      getPermissionSignals: async () => ({
        foreground: "granted",
        backgroundGranted: true,
        accuracyAuthorization: "reduced",
        canAskAgain: false
      })
    };
  })
);

vi.mock("react-native-nitro-modules", () => ({
  NitroModules: { createHybridObject: create }
}));
vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));

it("reads scope from the core object without loading background tracking", async () => {
  await expect(getPermissionDetails()).resolves.toEqual({
    status: "granted",
    scope: "background",
    accuracy: "reduced",
    canAskAgain: false,
    settingsGuidance: "none"
  });
  expect(create.mock.calls).toEqual([["NitroGeolocation"]]);
});
