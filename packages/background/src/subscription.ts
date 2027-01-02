import type { BackgroundSubscription } from "./types";

export function createBackgroundSubscription<T>(
  listener: (value: T) => void,
  add: (callback: (value: T) => void) => string,
  detach: (token: string) => void
): BackgroundSubscription {
  let current: typeof listener | undefined = listener;
  const token = add((value) => {
    current?.(value);
  });

  return {
    remove() {
      if (!current) return;
      // Nitro may have queued a JS callback before the native listener detaches.
      current = undefined;
      detach(token);
    }
  };
}
