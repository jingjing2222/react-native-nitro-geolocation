import {
  configureBackgroundLocation,
  getBackgroundConfiguration,
  getBackgroundLocationStatus,
  getStoredBackgroundEvents,
  getStoredBackgroundLocations,
  startBackgroundLocation,
  stopBackgroundLocation
} from "@react-native-nitro-geolocation/background";
import { Platform } from "react-native";
import {
  getActiveWatches,
  unwatch,
  watchPosition
} from "react-native-nitro-geolocation";
import { backgroundE2EOptions } from "./backgroundE2EOptions";

const wait = (durationMs: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, durationMs));

const waitForStoppedStatus = async () => {
  const deadline = Date.now() + 5_000;
  let status = await getBackgroundLocationStatus();
  while (
    (status.isRunning || status.android?.isForegroundServiceRunning === true) &&
    Date.now() < deadline
  ) {
    await wait(250);
    status = await getBackgroundLocationStatus();
  }
  return status;
};

function assertWatchActive(token: string) {
  if (
    !getActiveWatches().some(
      (watch) => watch.token === token && watch.kind === "position"
    )
  ) {
    throw new Error("Background tracking removed a foreground watch");
  }
}

export async function assertIndependentTracking() {
  let token = watchPosition(() => {});
  let started = false;
  try {
    assertWatchActive(token);
    await configureBackgroundLocation(backgroundE2EOptions);
    await startBackgroundLocation(backgroundE2EOptions);
    started = true;
    const first = await getBackgroundLocationStatus();
    if (!first.isRunning || first.state !== "running") {
      throw new Error(`Initial tracking did not start: state=${first.state}`);
    }
    const replacementOptions = {
      ...backgroundE2EOptions,
      trackingMode: "continuous",
      activityRecognition: {
        ...backgroundE2EOptions.activityRecognition,
        enabled: false
      }
    } as const;
    await startBackgroundLocation(replacementOptions);
    const [replacement, replacementConfig] = await Promise.all([
      getBackgroundLocationStatus(),
      getBackgroundConfiguration()
    ]);
    if (
      !replacement.isRunning ||
      replacement.state !== "running" ||
      replacementConfig?.trackingMode !== "continuous" ||
      (Platform.OS === "android" &&
        replacement.android?.isForegroundServiceRunning !== true)
    ) {
      throw new Error(
        `Replacement not active: state=${replacement.state}, running=${String(replacement.isRunning)}, mode=${String(replacementConfig?.trackingMode)}, foregroundService=${String(replacement.android?.isForegroundServiceRunning)}`
      );
    }
    assertWatchActive(token);
    unwatch(token);
    if (!(await getBackgroundLocationStatus()).isRunning) {
      throw new Error(
        "Removing a foreground watch stopped background tracking"
      );
    }
    token = watchPosition(() => {});
    await stopBackgroundLocation();
    started = false;
    const stopped = await waitForStoppedStatus();
    if (
      stopped.isRunning ||
      stopped.android?.isForegroundServiceRunning === true
    ) {
      throw new Error(
        `Tracking still active: running=${String(stopped.isRunning)}, foregroundService=${String(stopped.android?.isForegroundServiceRunning)}`
      );
    }
    assertWatchActive(token);
  } finally {
    unwatch(token);
    if (started) await stopBackgroundLocation();
  }
}

export async function readRecoveryQueues() {
  const options = { includeDelivered: true, includeSynced: true };
  const [locations, events, latest, recent, zeroLocations, zeroEvents] =
    await Promise.all([
      getStoredBackgroundLocations({ ...options, limit: 10 }),
      getStoredBackgroundEvents({ includeDelivered: true, limit: 10 }),
      getStoredBackgroundLocations({ ...options, limit: 10, order: "desc" }),
      getStoredBackgroundEvents({
        includeDelivered: true,
        limit: 10,
        order: "desc"
      }),
      getStoredBackgroundLocations({ ...options, limit: 0 }),
      getStoredBackgroundEvents({ includeDelivered: true, limit: 0 })
    ]);
  if (zeroLocations.length || zeroEvents.length) {
    throw new Error("A zero query limit returned stored rows");
  }
  const ordered = (rows: { createdAt: number }[]) =>
    rows.every((row, i) => i === 0 || rows[i - 1].createdAt <= row.createdAt);
  if (
    !ordered(locations) ||
    !ordered(events) ||
    !ordered(latest.reverse()) ||
    !ordered(recent.reverse())
  ) {
    throw new Error("Background queue ordering did not match the request");
  }
  return { locations, events };
}
