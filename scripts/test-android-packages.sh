#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
abi="${REACT_NATIVE_ARCHITECTURES:-x86_64}"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT

gradle=(
  ./examples/v0.81.1/android/gradlew -p examples/v0.81.1/android
  --no-daemon --console=plain -PnitroBootE2e=true "-PreactNativeArchitectures=$abi"
  :boot-consumer:assembleCoreOnly :boot-consumer:assembleDebug :boot-consumer:assembleCombined
)

verify_apps() {
  python3 scripts/verify-android-aar.py --consumers tests/android/boot-consumer/build "$abi"
}

# Compile the three apps from source and produce single-ABI release AARs.
"${gradle[@]}" "$@" \
  -PNitroGeolocation_usePrebuilt=false -PNitroGeolocationBackground_usePrebuilt=false \
  :react-native-nitro-geolocation:assembleRelease \
  :react-native-nitro-geolocation_background:assembleRelease
verify_apps

# Make the same AARs available through the normal checksum and download path.
prebuilt=()
for variant in core background; do
  NITRO_RELEASE_VARIANT="$variant"
  source scripts/native-release-target.sh
  version="$(node -p "require('$PACKAGE_DIR/package.json').version")"
  asset="$ASSET_PREFIX-$version-android.aar"
  archive="$(find "$PACKAGE_DIR/android/build/outputs/aar" -name '*-release.aar' -print -quit)"
  python3 scripts/verify-android-aar.py "$archive" "$ANDROID_LIBRARY"
  cp "$archive" "$work/$asset"
  (cd "$work" && shasum -a 256 "$asset" > "$asset.sha256")
  prebuilt+=(
    "-P${SCHEME}_usePrebuilt=true"
    "-P${SCHEME}_prebuiltCacheDir=$work/cache/$variant"
    "-P${SCHEME}_prebuiltUrlBase=file://$work"
  )
  rm -f "$PACKAGE_DIR/android/build/generated/prebuilt-jni/$abi/lib$ANDROID_LIBRARY.so"
done
"${gradle[@]}" "$@" "${prebuilt[@]}"
verify_apps

# A source fallback must not be mistaken for a successful prebuilt install.
for variant in core background; do
  NITRO_RELEASE_VARIANT="$variant"
  source scripts/native-release-target.sh
  version="$(node -p "require('$PACKAGE_DIR/package.json').version")"
  unzip -p "$work/$ASSET_PREFIX-$version-android.aar" "jni/$abi/lib$ANDROID_LIBRARY.so" | \
    cmp - "$PACKAGE_DIR/android/build/generated/prebuilt-jni/$abi/lib$ANDROID_LIBRARY.so"
done
