"""Set up location permissions in the generated NitroUI consumer fixture."""
import plistlib
import xml.etree.ElementTree as ET
from pathlib import Path

manifest = Path("android/app/src/main/AndroidManifest.xml")
android = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", android)
tree = ET.parse(manifest)
name = f"{{{android}}}name"
declared = {item.get(name) for item in tree.findall("uses-permission")}
for permission in ("ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION",
                   "ACCESS_BACKGROUND_LOCATION", "POST_NOTIFICATIONS"):
    qualified = f"android.permission.{permission}"
    if qualified not in declared:
        tree.getroot().insert(0, ET.Element("uses-permission", {name: qualified}))
tree.write(manifest, encoding="utf-8")

plist = Path("ios/NitroUI/Info.plist")
info = plistlib.loads(plist.read_bytes())
info["NSLocationWhenInUseUsageDescription"] = "Test foreground location updates."
info["NSLocationAlwaysAndWhenInUseUsageDescription"] = "Test background location updates."
info["UIBackgroundModes"] = sorted(set(info.get("UIBackgroundModes", [])) | {"location"})
plist.write_bytes(plistlib.dumps(info))
