import { useEffect, useMemo, useState } from "react";
import type {
  ActiveWatch,
  GeolocationResponse,
  LocationRequestOptions
} from "../publicTypes";
import type { LocationError } from "../utils/errors";
import type { UseWatchPositionOptions, UseWatchPositionResult } from "./types";
import { onWatchEnd } from "./watchLifecycle";

type WatchApi = {
  watchPosition(
    success: (position: GeolocationResponse) => void,
    error: (error: LocationError) => void,
    options: LocationRequestOptions
  ): string;
  unwatch(token: string): void;
  getActiveWatches(): ActiveWatch[];
};

function useRequestOptions({
  accuracy,
  timeout,
  maximumAge,
  interval,
  fastestInterval,
  distanceFilter,
  granularity,
  waitForAccurateLocation,
  maxUpdateAge,
  maxUpdateDelay,
  maxUpdates,
  useSignificantChanges,
  activityType,
  pausesLocationUpdatesAutomatically,
  showsBackgroundLocationIndicator
}: LocationRequestOptions): LocationRequestOptions {
  const android = accuracy?.android;
  const ios = accuracy?.ios;
  return useMemo(
    () => ({
      accuracy: android || ios ? { android, ios } : undefined,
      timeout,
      maximumAge,
      interval,
      fastestInterval,
      distanceFilter,
      granularity,
      waitForAccurateLocation,
      maxUpdateAge,
      maxUpdateDelay,
      maxUpdates,
      useSignificantChanges,
      activityType,
      pausesLocationUpdatesAutomatically,
      showsBackgroundLocationIndicator
    }),
    [
      android,
      ios,
      timeout,
      maximumAge,
      interval,
      fastestInterval,
      distanceFilter,
      granularity,
      waitForAccurateLocation,
      maxUpdateAge,
      maxUpdateDelay,
      maxUpdates,
      useSignificantChanges,
      activityType,
      pausesLocationUpdatesAutomatically,
      showsBackgroundLocationIndicator
    ]
  );
}

export function usePositionSubscription(
  api: WatchApi,
  options: UseWatchPositionOptions = {}
): UseWatchPositionResult {
  const [position, setPosition] = useState<GeolocationResponse | null>(null);
  const [isWatching, setIsWatching] = useState(false);
  const [error, setError] = useState<LocationError | null>(null);
  const request = useRequestOptions(options);
  const enabled = options.enabled ?? false;

  useEffect(() => {
    if (!enabled) {
      setIsWatching(false);
      return;
    }
    setIsWatching(true);
    setError(null);
    let active = true;
    let delivered = 0;
    const finish = () => {
      active = false;
      setIsWatching(false);
    };
    // A callback may run before watchPosition returns its token. Wait for
    // registration to finish, then distinguish a stopped watch from a transient error.
    const checkRegistration = () => {
      void Promise.resolve().then(() => {
        if (
          active &&
          !api.getActiveWatches().some((watch) => watch.token === token)
        ) {
          unsubscribe();
          finish();
        }
      });
    };
    const token = api.watchPosition(
      (next) => {
        if (!active) return;
        setPosition(next);
        setError(null);
        delivered += 1;
        if (
          request.maxUpdates !== undefined &&
          delivered === Math.trunc(request.maxUpdates)
        ) {
          checkRegistration();
        }
      },
      (failure) => {
        if (!active) return;
        setError(failure);
        checkRegistration();
      },
      request
    );
    const unsubscribe = onWatchEnd(token, finish);
    return () => {
      unsubscribe();
      if (!active) return;
      active = false;
      api.unwatch(token);
    };
  }, [api, enabled, request]);

  return { position, error, isWatching };
}
