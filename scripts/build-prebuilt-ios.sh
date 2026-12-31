#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
source "$ROOT_DIR/scripts/native-release-target.sh"
EXAMPLE_DIR="$ROOT_DIR/examples/v0.81.1"
IOS_DIR="$EXAMPLE_DIR/ios"
OUT_DIR_INPUT="${1:-$ROOT_DIR/build/prebuilt}"
BUILD_DIR="$ROOT_DIR/build/ios-prebuilt-$SCHEME"

VERSION="$(node -p "require('$PACKAGE_DIR/package.json').version")"
ASSET_NAME="${ASSET_PREFIX}-${VERSION}-ios.xcframework.zip"
WORKSPACE="$IOS_DIR/NitroGeolocationExample.xcworkspace"

mkdir -p "$OUT_DIR_INPUT" "$BUILD_DIR"
OUT_DIR="$(cd "$OUT_DIR_INPUT" && pwd)"

(
  if [[ -f "$EXAMPLE_DIR/Gemfile" ]]; then
    cd "$EXAMPLE_DIR"
    USE_FRAMEWORKS=static \
      NITRO_GEOLOCATION_BACKGROUND_USE_PREBUILT=0 NITRO_GEOLOCATION_USE_PREBUILT=0 \
      bundle exec pod install --project-directory=ios
  else
    cd "$IOS_DIR"
    USE_FRAMEWORKS=static \
      NITRO_GEOLOCATION_BACKGROUND_USE_PREBUILT=0 NITRO_GEOLOCATION_USE_PREBUILT=0 \
      pod install
  fi
)

rm -rf "$BUILD_DIR/${SCHEME}.xcframework" \
  "$BUILD_DIR/ios.xcarchive" \
  "$BUILD_DIR/ios-simulator.xcarchive"

# This package's native surface is linked through Nitro's generated registry;
# consumers do not import its Swift module. Nitro Modules exposes C++20 headers,
# while Swift's textual-interface verifier currently reparses imported C++ as
# C++17. Avoid shipping an invalid interface and validate the linkable static
# framework slices instead.
xcodebuild archive -quiet \
  -workspace "$WORKSPACE" \
  -scheme "$SCHEME" \
  -configuration Release \
  -destination "generic/platform=iOS" \
  -archivePath "$BUILD_DIR/ios.xcarchive" \
  SKIP_INSTALL=NO \
  BUILD_LIBRARY_FOR_DISTRIBUTION=NO

xcodebuild archive -quiet \
  -workspace "$WORKSPACE" \
  -scheme "$SCHEME" \
  -configuration Release \
  -destination "generic/platform=iOS Simulator" \
  -archivePath "$BUILD_DIR/ios-simulator.xcarchive" \
  SKIP_INSTALL=NO \
  BUILD_LIBRARY_FOR_DISTRIBUTION=NO

rm -rf \
  "$BUILD_DIR/ios.xcarchive/Products/Library/Frameworks/${SCHEME}.framework/Modules/${SCHEME}.swiftmodule" \
  "$BUILD_DIR/ios-simulator.xcarchive/Products/Library/Frameworks/${SCHEME}.framework/Modules/${SCHEME}.swiftmodule"

xcodebuild -create-xcframework \
  -framework "$BUILD_DIR/ios.xcarchive/Products/Library/Frameworks/${SCHEME}.framework" \
  -framework "$BUILD_DIR/ios-simulator.xcarchive/Products/Library/Frameworks/${SCHEME}.framework" \
  -output "$BUILD_DIR/${SCHEME}.xcframework"

"$ROOT_DIR/scripts/verify-native-separation.sh" "$BUILD_DIR/${SCHEME}.xcframework"

while IFS= read -r framework; do
  cp "$PACKAGE_DIR/ios/PrivacyInfo.xcprivacy" "$framework/PrivacyInfo.xcprivacy"
done < <(find "$BUILD_DIR/${SCHEME}.xcframework" -type d -name '*.framework')

rm -f "$OUT_DIR/$ASSET_NAME" "$OUT_DIR/$ASSET_NAME.sha256"
(
  cd "$BUILD_DIR"
  /usr/bin/ditto -c -k --sequesterRsrc --keepParent "${SCHEME}.xcframework" "$OUT_DIR/$ASSET_NAME"
)
(
  cd "$OUT_DIR"
  shasum -a 256 "$ASSET_NAME" > "$ASSET_NAME.sha256"
)

echo "$OUT_DIR/$ASSET_NAME"
