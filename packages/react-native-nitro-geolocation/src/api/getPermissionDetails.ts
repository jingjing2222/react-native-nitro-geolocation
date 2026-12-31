import { Platform } from "react-native";
import { NitroGeolocationHybridObject } from "../NitroGeolocationModule";
import type { PermissionDetails } from "../publicTypes";
import { buildPermissionDetails } from "./permissionDetails";

/**
 * Read detailed foreground/background permission scope and accuracy.
 * This function never requests permission or opens settings.
 */
export async function getPermissionDetails(): Promise<PermissionDetails> {
  const permission = await NitroGeolocationHybridObject.getPermissionSignals();

  return buildPermissionDetails({
    platform: Platform.OS === "ios" ? "ios" : "android",
    foreground: permission.foreground,
    background: permission.backgroundGranted ? "granted" : "denied",
    accuracy: permission.accuracyAuthorization ?? "unknown",
    canAskAgain: permission.canAskAgain
  });
}
