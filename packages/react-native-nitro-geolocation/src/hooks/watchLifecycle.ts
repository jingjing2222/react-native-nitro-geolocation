// Hooks subscribe only for their own token. Imperative watches need no registry entry.
const observers = new Map<string, () => void>();

export function onWatchEnd(token: string, callback: () => void) {
  observers.set(token, callback);
  return () => {
    if (observers.get(token) === callback) observers.delete(token);
  };
}

export function notifyWatchEnd(token: string) {
  const callback = observers.get(token);
  observers.delete(token);
  callback?.();
}

export function notifyAllWatchesEnded() {
  const callbacks = Array.from(observers.values());
  observers.clear();
  for (const callback of callbacks) callback();
}
