#!/usr/bin/env python3
"""Exercise an in-place 2.x -> 3.x -> 2.x upgrade on an isolated iPhone simulator."""

import argparse
import json
import os
from pathlib import Path
import plistlib
import subprocess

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


def snapshot(device):
    data = Path(simctl("get_app_container", device, BUNDLE_ID, "data"))
    preferences = data / "Library/Preferences" / f"{BUNDLE_ID}.plist"
    with preferences.open("rb") as f:
        prefs = plistlib.load(f)
    records = {}
    for key, identity in [("locations", "id"), ("events", "id"), ("geofences", "identifier")]:
        rows = prefs[f"nitro.background.{key}"]
        records[key] = {row[identity]: row for row in rows}
        if not rows or len(records[key]) != len(rows):
            raise AssertionError(f"Missing or duplicate {key} in the persisted queue")
    if not any(not row["synced"] for row in records["locations"].values()):
        raise AssertionError("The test needs at least one unsynced location")
    if not any(row["deliveredToJS"] for row in records["events"].values()):
        raise AssertionError("The test needs an acknowledged event")
    if not prefs.get("nitro.background.options"):
        raise AssertionError("Tracking options were lost")
    print("Recovered", {key: len(rows) for key, rows in records.items()}, flush=True)
    return records


def verify(previous, current):
    for key, rows in previous.items():
        for identifier, row in rows.items():
            recovered = current[key][identifier]
            # The drain flow can acknowledge another event, but cannot undo delivery.
            expected = dict(row)
            if key == "events" and recovered["deliveredToJS"]:
                expected["deliveredToJS"] = True
            if recovered != expected:
                raise AssertionError(f"Stored {key} payload changed for {identifier}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("v2", type=Path, help="2.x Release simulator .app")
    parser.add_argument("v3", type=Path, help="3.x Release simulator .app")
    args = parser.parse_args()
    binaries = []
    for app in (args.v2, args.v3):
        with (app / "Info.plist").open("rb") as f:
            info = plistlib.load(f)
        if info["CFBundleIdentifier"] != BUNDLE_ID or info["DTPlatformName"] != "iphonesimulator":
            parser.error("Use simulator builds of the v0.81.1 example")
        binaries.append(app / info["CFBundleExecutable"])
    if binaries[0].read_bytes() == binaries[1].read_bytes():
        parser.error("Provide different native builds")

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
