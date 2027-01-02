import { beforeEach, expect, it, vi } from "vitest";
import {
  onActivityChange,
  onBackgroundError,
  onBackgroundEvent,
  onBackgroundLocation,
  onGeofence,
  onHttpSync,
  onLocationLifecycleChange
} from "./index";

const { events, locations, errors } = vi.hoisted(() => {
  const channel = () => ({
    add: vi.fn((_callback: (value: unknown) => void) => "token"),
    remove: vi.fn<(token: string) => void>()
  });
  return { events: channel(), locations: channel(), errors: channel() };
});

vi.mock("react-native-nitro-modules", () => ({
  NitroModules: {
    createHybridObject: () => ({
      addBackgroundEventListener: events.add,
      removeBackgroundEventListener: events.remove,
      addBackgroundLocationListener: locations.add,
      removeBackgroundLocationListener: locations.remove,
      addBackgroundErrorListener: errors.add,
      removeBackgroundErrorListener: errors.remove
    })
  }
}));
vi.mock("react-native", () => ({ AppRegistry: {} }));

beforeEach(() => {
  vi.clearAllMocks();
});

const location = { id: "fix" };
const event = { type: "location", location };
const error = { code: 1, message: "Permission denied" };
const geofence = { identifier: "office" };
const activity = { type: "walking" };
const result = { success: true };
const lifecycle = { state: "paused" };

for (const [subscribe, channel, payload, expected] of [
  [onBackgroundEvent, events, event, event],
  [onBackgroundLocation, locations, location, location],
  [onBackgroundError, errors, error, error],
  [onGeofence, events, { type: "geofence", geofence }, geofence],
  [onActivityChange, events, { type: "activity", activity }, activity],
  [onHttpSync, events, { type: "httpSync", result }, result],
  [
    onLocationLifecycleChange,
    events,
    { type: "lifecycle", lifecycle },
    lifecycle
  ]
] as const) {
  it(`${subscribe.name} skips callbacks queued before removal and detaches once`, async () => {
    const listener = vi.fn();
    const subscription = subscribe(listener);
    const dispatch = channel.add.mock.calls[0][0];
    dispatch(payload);
    expect(listener.mock.calls[0][0]).toBe(expected);

    // Nitro can already have scheduled this callback on the JS thread.
    const queued = Promise.resolve().then(() => dispatch(payload));
    subscription.remove();
    subscription.remove();
    await queued;

    expect(listener).toHaveBeenCalledTimes(1);
    expect(channel.remove).toHaveBeenCalledExactlyOnceWith("token");
  });
}

it("removes only the selected registration even during native cleanup", () => {
  const listener = vi.fn();
  events.add.mockReturnValueOnce("first").mockReturnValueOnce("second");
  const first = onBackgroundEvent(listener);
  const second = onBackgroundEvent(listener);
  const [[dispatchFirst], [dispatchSecond]] = events.add.mock.calls;
  events.remove.mockImplementationOnce(() => dispatchFirst(event));

  first.remove();
  expect(listener).not.toHaveBeenCalled();
  dispatchSecond(event);

  expect(listener).toHaveBeenCalledExactlyOnceWith(event);
  expect(events.remove).toHaveBeenCalledExactlyOnceWith("first");
  second.remove();
  expect(events.remove).toHaveBeenLastCalledWith("second");
});
