#!/usr/bin/env bash
# Source after setting ROOT_DIR. Native releases have independent tags and assets.
case "${NITRO_RELEASE_VARIANT:-core}" in
  core)
    PACKAGE_DIR="$ROOT_DIR/packages/react-native-nitro-geolocation"
    ASSET_PREFIX=react-native-nitro-geolocation
    ANDROID_PROJECT=react-native-nitro-geolocation
    SCHEME=NitroGeolocation
    ANDROID_LIBRARY=nitrogeolocation
    ;;
  background)
    PACKAGE_DIR="$ROOT_DIR/packages/background"
    ASSET_PREFIX=react-native-nitro-geolocation-background
    ANDROID_PROJECT=react-native-nitro-geolocation_background
    SCHEME=NitroGeolocationBackground
    ANDROID_LIBRARY=nitrogeobackground
    ;;
  *)
    echo "Unknown release variant: $NITRO_RELEASE_VARIANT" >&2
    exit 1
    ;;
esac
