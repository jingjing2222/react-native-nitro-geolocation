#!/usr/bin/env python3
"""Exercise an in-place 2.x -> 3.x -> 2.x upgrade on an isolated iPhone simulator."""

import argparse
import json
import os
from pathlib import Path
import plistlib
import subprocess
import sys
import time

from background_upgrade import index_records, verify

BUNDLE_ID = "nitrogeolocation.example"
FLOWS = Path(__file__).resolve().parents[1] / "examples/v0.81.1/.maestro"


def simctl(*args):
    return subprocess.check_output(["xcrun", "simctl", *args], text=True).strip()


def new_device():
    available = json.loads(simctl("list", "devices", "available", "-j"))["devices"]
    for runtime, devices in available.items():
        for device in devices:
            if ".iOS-" in runtime and device["name"].startswith("iPhone"):
                return simctl("create", "Nitro migration", device["deviceTypeIdentifier"], runtime)
    raise RuntimeError("Install an iPhone simulator runtime to run the migration test")


def read_drain(preferences, timeout=15):
    # The UI has confirmed the geofence acknowledgement. The preferences
    # daemon can still be writing it to disk after the app has terminated.
    started = time.monotonic()
    while True:
        try:
            with preferences.open("rb") as f:
                prefs = plistlib.load(f)
        except FileNotFoundError:
            prefs = {}
        events = prefs.get("nitro.background.events", [])
        elapsed = time.monotonic() - started
        if any(row["type"] == "geofence" and row["deliveredToJS"] for row in events):
            print(f"Geofence acknowledgement on disk after {elapsed:.2f}s", flush=True)
            return prefs
        if elapsed >= timeout:
            raise AssertionError("The acknowledged geofence event did not reach disk")
        time.sleep(0.25)


def snapshot(device):
    data = Path(simctl("get_app_container", device, BUNDLE_ID, "data"))
    prefs = read_drain(data / "Library/Preferences" / f"{BUNDLE_ID}.plist")
    if not prefs.get("nitro.background.options"):
        raise AssertionError("Tracking options were lost")
    return index_records({
        key: prefs[f"nitro.background.{key}"] for key in ("locations", "events", "geofences")
    })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("v2", type=Path, help="2.x Release simulator .app")
    parser.add_argument("v3", type=Path, help="3.x Release simulator .app")
    args = parser.parse_args()
    for app, variant in [(args.v2, "v2"), (args.v3, "both")]:
        with (app / "Info.plist").open("rb") as f:
            info = plistlib.load(f)
        if info["CFBundleIdentifier"] != BUNDLE_ID or info["DTPlatformName"] != "iphonesimulator":
            parser.error("Use simulator builds of the v0.81.1 example")
        subprocess.run([
            sys.executable, str(Path(__file__).with_name("verify-ios-app.py")), str(app), variant,
        ], check=True)

    device = new_device()
    try:
        simctl("bootstatus", device, "-b")
        previous = None
        for label, app in [("v2", args.v2), ("v3", args.v3), ("rollback", args.v2)]:
            print(f"Installing {label} on {device}", flush=True)
            # Installing in place preserves the application container and its UserDefaults.
            simctl("install", device, app)
            flow = "background-long-run-ios" if previous is None else "background-long-run-ios-recovery"
            subprocess.run([
                os.environ.get("MAESTRO", "maestro"), "test", "--platform", "ios", "--device", device,
                str(FLOWS / f"{flow}.yaml"),
            ], check=True)
            simctl("terminate", device, BUNDLE_ID)
            current = snapshot(device)
            if previous is not None:
                verify(previous, current)
            previous = current
    finally:
        simctl("delete", device)
    print("iOS background migration and rollback passed")


if __name__ == "__main__":
    main()
