import { createBackgroundSubscription } from "./subscription";
import type {
  BackgroundEventEnvelope,
  BackgroundSubscription,
  LocationLifecycleEvent
} from "./types";

export interface UnifiedBackgroundEventNative {
  addBackgroundEventListener(
    listener: (event: BackgroundEventEnvelope) => void
  ): string;
  removeBackgroundEventListener(token: string): void;
}

export function createLocationLifecycleSubscription(
  native: UnifiedBackgroundEventNative,
  listener: (event: LocationLifecycleEvent) => void
): BackgroundSubscription {
  return createBackgroundSubscription<BackgroundEventEnvelope>(
    (event) => {
      if (event.type === "lifecycle" && event.lifecycle) {
        listener(event.lifecycle);
      }
    },
    (callback) => native.addBackgroundEventListener(callback),
    (token) => native.removeBackgroundEventListener(token)
  );
}
