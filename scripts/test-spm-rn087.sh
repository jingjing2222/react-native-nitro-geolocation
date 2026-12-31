#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$ROOT_DIR/scripts/native-release-target.sh"
EXAMPLE_DIR="$ROOT_DIR/examples/v0.87.1"
OUT_DIR_INPUT="${1:-$ROOT_DIR/build/prebuilt}"
WORK_DIR="${RUNNER_TEMP:-$ROOT_DIR/build}/nitro-geolocation-rn087-spm"
APP_DIR="$WORK_DIR/NitroGeolocationSPMExample"
PACK_DIR="$WORK_DIR/package"

rm -rf "$WORK_DIR"
mkdir -p "$PACK_DIR" "$OUT_DIR_INPUT"
OUT_DIR="$(cd "$OUT_DIR_INPUT" && pwd)"

rsync -a \
  --exclude node_modules \
  --exclude Pods \
  --exclude build \
  "$EXAMPLE_DIR/" "$APP_DIR/"

pack() {
  local filename
  filename="$(npm pack "$1" --pack-destination "$PACK_DIR" --silent)"
  printf '%s/%s\n' "$PACK_DIR" "$filename"
}

archives=("$(pack "$PACKAGE_DIR")")
if [[ "${NITRO_SPM_BOTH:-0}" == "1" ]]; then
  if [[ "$SCHEME" != "NitroGeolocation" ]]; then
    echo "The combined consumer expects core as its primary package." >&2
    exit 1
  fi
  archives+=("$(pack "$ROOT_DIR/packages/background")")
fi

(
  cd "$APP_DIR"
  node "$ROOT_DIR/scripts/prepare-spm-consumer.mjs" "${NITRO_RELEASE_VARIANT:-core}" "${archives[@]}"
  npm install
  npm run typecheck
  bundle install
  NITRO_GEOLOCATION_EXAMPLE_USE_COCOAPODS=1 \
    USE_FRAMEWORKS=static \
    NITRO_GEOLOCATION_BACKGROUND_USE_PREBUILT=0 NITRO_GEOLOCATION_USE_PREBUILT=0 \
    bundle exec pod install --project-directory=ios
)

variant="${NITRO_RELEASE_VARIANT:-core}"
if [[ "${NITRO_SPM_BOTH:-0}" == "1" ]]; then variant=both; fi
# Reproduce the foreground-only source install from issue #231 before
# SwiftPM removes the CocoaPods workspace. The fixture has no motion purpose string.
if [[ "$variant" == "core" ]]; then
  NITRO_GEOLOCATION_EXAMPLE_USE_COCOAPODS=1 xcodebuild build -quiet \
    -workspace "$APP_DIR/ios/NitroGeolocationSPMExample.xcworkspace" \
    -scheme NitroGeolocationSPMExample \
    -configuration Release \
    -destination "generic/platform=iOS" \
    -derivedDataPath "$WORK_DIR/DerivedData-pods" \
    CODE_SIGNING_ALLOWED=NO
  python3 "$ROOT_DIR/scripts/verify-ios-app.py" \
    "$WORK_DIR/DerivedData-pods/Build/Products/Release-iphoneos/NitroGeolocationSPMExample.app" core
fi

scripts/build-spm-prebuilt-ios.sh "$APP_DIR" "$OUT_DIR"
if [[ "${NITRO_SPM_BOTH:-0}" == "1" ]]; then
  NITRO_RELEASE_VARIANT=background scripts/build-spm-prebuilt-ios.sh "$APP_DIR" "$OUT_DIR"
fi

(
  cd "$APP_DIR"
  export NITRO_GEOLOCATION_SPM_CACHE_DIR="$WORK_DIR/spm-cache"
  export NITRO_GEOLOCATION_SPM_ARTIFACTS_DIR="$ROOT_DIR/build/ios-spm-prebuilt/staging"
  export NITRO_GEOLOCATION_BACKGROUND_SPM_ARTIFACTS_DIR="$ROOT_DIR/build/ios-spm-prebuilt-background/staging"
  bundle exec npx react-native spm scaffold --deintegrate --yes

  xcodebuild build -quiet \
    -project ios/NitroGeolocationSPMExample.xcodeproj \
    -scheme NitroGeolocationSPMExample \
    -configuration Debug \
    -destination "generic/platform=iOS Simulator" \
    -derivedDataPath "$WORK_DIR/DerivedData-debug" \
    CODE_SIGNING_ALLOWED=NO

  xcodebuild build -quiet \
    -project ios/NitroGeolocationSPMExample.xcodeproj \
    -scheme NitroGeolocationSPMExample \
    -configuration Release \
    -destination "generic/platform=iOS Simulator" \
    -derivedDataPath "$WORK_DIR/DerivedData-release" \
    CODE_SIGNING_ALLOWED=NO

  xcodebuild build -quiet \
    -project ios/NitroGeolocationSPMExample.xcodeproj \
    -scheme NitroGeolocationSPMExample \
    -configuration Release \
    -destination "generic/platform=iOS" \
    -derivedDataPath "$WORK_DIR/DerivedData-device" \
    CODE_SIGNING_ALLOWED=NO
)

for destination in Release-iphonesimulator Release-iphoneos; do
  derived=DerivedData-release
  if [[ "$destination" == Release-iphoneos ]]; then derived=DerivedData-device; fi
  python3 "$ROOT_DIR/scripts/verify-ios-app.py" \
    "$WORK_DIR/$derived/Build/Products/$destination/NitroGeolocationSPMExample.app" "$variant"
done

echo "RN 0.87 SwiftPM consumer build passed."
