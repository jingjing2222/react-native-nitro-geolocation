import { NitroGeolocationHybridCompatObject } from "../NitroGeolocationCompatModule";

/** Stop the subscriptions on the same instance that created the watch IDs. */
export function stopObserving(): void {
  NitroGeolocationHybridCompatObject.stopObserving();
}
