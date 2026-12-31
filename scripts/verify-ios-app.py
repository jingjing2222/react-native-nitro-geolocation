"""Check registration and motion dependencies in the final Release application."""

from pathlib import Path
import plistlib
import subprocess
import sys


def bundle_executable(bundle):
    with (bundle / "Info.plist").open("rb") as info:
        return bundle / plistlib.load(info)["CFBundleExecutable"]


def verify(app, variant):
    expected = {
        "core": {"NitroGeolocationAutolinking", "NitroGeolocationCompat"},
        "background": {"NitroGeolocationBackgroundAutolinking", "NitroBackgroundLocation"},
    }
    expected["both"] = expected["core"] | expected["background"]
    # In 2.x a single registration class provided all three objects.
    expected["v2"] = expected["core"] | {"NitroBackgroundLocation"}
    if variant not in expected:
        raise ValueError(f"Unrecognized consumer variant: {variant}")

    if variant == "core":
        with (app / "Info.plist").open("rb") as info:
            if "NSMotionUsageDescription" in plistlib.load(info):
                raise ValueError("The foreground-only fixture must omit NSMotionUsageDescription")

    # Both linkers must retain the Objective-C +load registrations in
    # stripped device builds as well as in simulator builds.
    binaries = [bundle_executable(app)]
    frameworks = app / "Frameworks"
    for framework in frameworks.glob("*.framework"):
        binaries.append(bundle_executable(framework))
    binaries.extend(frameworks.glob("*.dylib"))
    names = set()
    for binary in binaries:
        strings = subprocess.check_output(["xcrun", "strings", "-a", binary])
        lines = set(strings.splitlines())
        names.update(name for name in expected["both"] if name.encode() in lines)
        if variant == "core":
            imports = subprocess.check_output(["xcrun", "nm", "-u", binary])
            links = subprocess.check_output(["xcrun", "otool", "-L", binary])
            if b"CMMotionActivityManager" in imports or b"CoreMotion.framework/" in links:
                raise ValueError(f"Unexpected motion dependency in {binary}")
    if names != expected[variant]:
        raise ValueError(f"Expected registrations {expected[variant]} but found {names}")
    print(f"Verified {variant} registrations across {len(binaries)} iOS binaries")


if __name__ == "__main__":
    verify(Path(sys.argv[1]), sys.argv[2])
