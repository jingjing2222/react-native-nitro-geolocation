#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$ROOT_DIR/scripts/native-release-target.sh"
EXAMPLE_ANDROID_DIR="$ROOT_DIR/examples/v0.81.1/android"
OUT_DIR_INPUT="${1:-$ROOT_DIR/build/prebuilt}"

VERSION="$(node -p "require('$PACKAGE_DIR/package.json').version")"
ASSET_NAME="${ASSET_PREFIX}-${VERSION}-android.aar"

mkdir -p "$OUT_DIR_INPUT"
OUT_DIR="$(cd "$OUT_DIR_INPUT" && pwd)"

(
  cd "$EXAMPLE_ANDROID_DIR"
  NITRO_GEOLOCATION_BACKGROUND_USE_PREBUILT=0 NITRO_GEOLOCATION_USE_PREBUILT=0 ./gradlew \
    ":${ANDROID_PROJECT}:assembleRelease" \
    "-P${SCHEME}_usePrebuilt=false" \
    -PreactNativeArchitectures=armeabi-v7a,x86,x86_64,arm64-v8a \
    --no-daemon \
    --console=plain
)

AAR_PATH="$(find "$PACKAGE_DIR/android/build/outputs/aar" -name "*release.aar" -print -quit)"
if [[ -z "$AAR_PATH" ]]; then
  echo "release AAR not found under $PACKAGE_DIR/android/build/outputs/aar" >&2
  exit 1
fi

python3 "$ROOT_DIR/scripts/verify-android-aar.py" "$AAR_PATH" "$ANDROID_LIBRARY"
cp "$AAR_PATH" "$OUT_DIR/$ASSET_NAME"
(
  cd "$OUT_DIR"
  shasum -a 256 "$ASSET_NAME" > "$ASSET_NAME.sha256"
)

echo "$OUT_DIR/$ASSET_NAME"
