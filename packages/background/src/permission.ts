import type {
  BackgroundPermissionAction,
  BackgroundPermissionResult
} from "./publicTypes";
import type { BackgroundPermissionResult as NativePermission } from "./types";

function nextAction(
  permission: NativePermission,
  requested: boolean
): BackgroundPermissionAction {
  if (
    permission.foreground === "restricted" ||
    permission.background === "restricted"
  ) {
    return "restricted";
  }
  if (permission.foreground !== "granted") {
    if (
      permission.foreground === "denied" &&
      (permission.canAskAgain === false ||
        (requested && !permission.canAskAgain))
    ) {
      return "openSettings";
    }
    return "requestForeground";
  }
  if (permission.background === "granted") return "none";
  return permission.canRequestBackgroundInline && !requested
    ? "requestBackground"
    : "openSettings";
}

export function permissionResult(
  permission: NativePermission,
  requested = false
): BackgroundPermissionResult {
  const {
    canRequestBackgroundInline: _inline,
    needsSettingsRedirect: _redirect,
    ...signals
  } = permission;
  return { ...signals, nextAction: nextAction(permission, requested) };
}
