import { describe, expect, it, vi } from "vitest";
import {
  type BackgroundLocationStatus,
  diagnoseBackgroundLocation
} from "./index";

const native = vi.hoisted(() => ({
  getBackgroundLocationStatus: vi.fn<() => Promise<BackgroundLocationStatus>>()
}));
vi.mock("react-native-nitro-modules", () => ({
  NitroModules: { createHybridObject: () => native }
}));
vi.mock("react-native", () => ({ AppRegistry: {} }));

const running: BackgroundLocationStatus = {
  state: "running",
  isRunning: true,
  isConfigured: true,
  foregroundPermission: "granted",
  backgroundPermission: "granted",
  locationServicesEnabled: true,
  storedLocationCount: 0,
  storedEventCount: 0,
  geofenceCount: 0
};

describe("diagnoseBackgroundLocation", () => {
  it.each([
    ["before the first fix", {}],
    ["without persistence", { lastLocationAt: undefined, storedEventCount: 1 }],
    ["after sync clears the queue", { lastEventAt: 42 }]
  ])(
    "does not infer a delivery failure from empty storage %s",
    async (_, fields) => {
      const status = { ...running, ...fields };
      native.getBackgroundLocationStatus.mockResolvedValueOnce(status);
      await expect(diagnoseBackgroundLocation()).resolves.toEqual({
        healthy: true,
        status,
        issues: []
      });
    }
  );

  it("still reports native, permission and service failures with an empty queue", async () => {
    const status: BackgroundLocationStatus = {
      ...running,
      lastError: { code: "internalError", message: "Provider failed" },
      backgroundPermission: "denied",
      locationServicesEnabled: false,
      android: { isForegroundServiceRunning: false }
    };
    native.getBackgroundLocationStatus.mockResolvedValueOnce(status);
    await expect(diagnoseBackgroundLocation()).resolves.toEqual({
      healthy: false,
      status,
      issues: [
        expect.stringContaining("Provider failed"),
        expect.stringContaining("Background location permission"),
        expect.stringContaining("location services"),
        expect.stringContaining("foreground service")
      ]
    });
  });
});
