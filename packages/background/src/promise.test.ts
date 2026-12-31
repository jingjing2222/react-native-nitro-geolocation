import { expect, it, vi } from "vitest";
import { configureBackgroundLocation, startBackgroundLocation } from "./index";

const native = vi.hoisted(() => ({
  configureBackgroundLocation: vi.fn(),
  startBackgroundLocation: vi.fn()
}));
vi.mock("react-native-nitro-modules", () => ({
  NitroModules: { createHybridObject: () => native }
}));
vi.mock("react-native", () => ({ AppRegistry: {} }));

it.each([configureBackgroundLocation, startBackgroundLocation])(
  "rejects validation failures through the returned promise for %s",
  async (run) => {
    const action = { id: "pause", title: "Pause" };
    const options = {
      android: {
        foregroundService: {
          notificationTitle: "Trip",
          notificationText: "In progress",
          actions: [action, action]
        }
      }
    };
    await expect(run(options)).rejects.toThrow("unique");
    await expect(
      run(options).catch((error) => error.message)
    ).resolves.toContain("unique");
    expect(native.configureBackgroundLocation).not.toHaveBeenCalled();
    expect(native.startBackgroundLocation).not.toHaveBeenCalled();
  }
);
