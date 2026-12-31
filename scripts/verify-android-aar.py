"""Check native ownership in release AARs and in three minimal Android apps."""

import io
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile


ANDROID_NAME = "{http://schemas.android.com/apk/res/android}name"
BACKGROUND = "com.margelo.nitro.nitrogeolocation.background."
COMPONENTS = {
    ("service", "NitroBackgroundLocationService"),
    ("service", "NitroBackgroundHeadlessTaskService"),
    ("service", "NitroBootRestoreJobService"),
    ("receiver", "NitroLocationUpdateReceiver"),
    ("receiver", "NitroGeofenceReceiver"),
    ("receiver", "NitroActivityRecognitionReceiver"),
    ("receiver", "NitroBootReceiver"),
}
PERMISSIONS = {
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_LOCATION",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.ACTIVITY_RECOGNITION",
    "android.permission.WAKE_LOCK",
}


def verify_manifest(manifest, tracking, app=False):
    entries = manifest.findall("application/service") + manifest.findall("application/receiver")
    components = {
        (node.tag, node.get(ANDROID_NAME)) for node in entries
        if not app or node.get(ANDROID_NAME, "").startswith(BACKGROUND)
    }
    expected = {(kind, BACKGROUND + name) for kind, name in COMPONENTS} if tracking else set()
    if components != expected:
        raise ValueError(f"Unexpected changes to background components: {components ^ expected}")
    permissions = {node.get(ANDROID_NAME) for node in manifest.findall("uses-permission")}
    if app:
        # Ignore unrelated permissions from the host runtime and test activity.
        permissions &= PERMISSIONS | {"android.permission.ACCESS_BACKGROUND_LOCATION"}
    expected = PERMISSIONS if tracking else set()
    if permissions != expected:
        raise ValueError(f"Unexpected changes to background permissions: {permissions ^ expected}")
    return components


def verify_aar(path, library):
    if library not in ("nitrogeolocation", "nitrogeobackground"):
        raise ValueError(f"Unknown JNI library {library}")
    tracking = library == "nitrogeobackground"
    with ZipFile(path) as archive:
        manifest = ET.fromstring(archive.read("AndroidManifest.xml"))
        binaries = [name for name in archive.namelist() if name.endswith(".so")]
        with ZipFile(io.BytesIO(archive.read("classes.jar"))) as jar:
            classes = set(jar.namelist())

    if manifest.get("package") != f"com.margelo.nitro.{library}":
        raise ValueError("Incorrect Android namespace")
    if not binaries or any(not name.endswith(f"/lib{library}.so") for name in binaries):
        raise ValueError(f"Unexpected native libraries in {path}: {binaries}")

    names = {name.rsplit("/", 1)[-1] for name in classes}
    for module in ["NitroGeolocation", "NitroGeolocationCompat", "NitroBackgroundLocation"]:
        if (f"{module}.class" in names) != (tracking == (module == "NitroBackgroundLocation")):
            raise ValueError(f"Incorrect module ownership for {module} in {path}")

    components = verify_manifest(manifest, tracking)
    for _, name in components:
        if name.replace(".", "/") + ".class" not in classes:
            raise ValueError(f"Component {name} absent from classes.jar")
    print(f"Verified {library} with {len(binaries)} ABI(s) and {len(components)} background components")


def verify_consumers(build, abi):
    for variant, core, tracking in [
        ("coreOnly", True, False),
        ("debug", False, True),
        ("combined", True, True),
    ]:
        manifests = build / "intermediates/merged_manifests" / variant
        manifest, = manifests.glob("*/AndroidManifest.xml")
        components = verify_manifest(ET.parse(manifest).getroot(), tracking, app=True)
        apk, = (build / "outputs/apk" / variant).glob("*.apk")
        expected = ["libNitroModules.so"]
        if core:
            expected.append("libnitrogeolocation.so")
        if tracking:
            expected.append("libnitrogeobackground.so")
        with ZipFile(apk) as archive:
            natives = [entry for entry in archive.namelist() if entry.startswith(f"lib/{abi}/")]
            names = [Path(entry).name for entry in natives if "nitro" in entry.lower()]
            if sorted(names) != sorted(expected):
                raise ValueError(f"Expected {expected} in {apk}, found {names}")
        print(f"Verified {variant} APK with {len(components)} background components and {names}")


if __name__ == "__main__":
    if sys.argv[1] == "--consumers":
        verify_consumers(Path(sys.argv[2]), sys.argv[3])
    else:
        verify_aar(*sys.argv[1:])
