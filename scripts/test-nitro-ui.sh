#!/usr/bin/env bash
set -euo pipefail

platform=${1:?platform}
cd "${NITRO_UI_APP:-$RUNNER_TEMP/GeoSmoke}"
if [[ $platform == ios ]]; then
  device=$(xcrun simctl list devices available -j | jq -er '[.devices[] | .[] | select(.name | startswith("iPhone"))][0].udid')
  xcrun simctl bootstatus "$device" -b
  apps=(.nitro/build/Build/Products/Debug-iphonesimulator/*.app)
  app_id=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "${apps[0]}/Info.plist")
  xcrun simctl install "$device" "${apps[0]}"
  xcrun simctl privacy "$device" revoke location "$app_id"
else
  device=${ANDROID_SERIAL:-$(adb get-serialno)}
  metadata=.nitro/android/apks/debug.json
  app_id=$(jq -er '.applicationId' "$metadata")
  adb -s "$device" install -r "$(jq -er '.elements[0].outputFile' "$metadata")"
  adb -s "$device" shell pm clear "$app_id"
fi
test_args=(--platform "$platform" --device "$device" --skip-build --test-timeout 60000)
bun run nitro-ui test "${test_args[@]}" 'permission\.harness'
if [[ $platform == ios ]]; then
  xcrun simctl privacy "$device" grant location-always "$app_id"
else
  for permission in ACCESS_COARSE_LOCATION ACCESS_FINE_LOCATION ACCESS_BACKGROUND_LOCATION POST_NOTIFICATIONS; do
    adb -s "$device" shell pm grant "$app_id" "android.permission.$permission"
  done
fi

# Move between two nearby fixes so each new native subscription receives updates.
feed_location() {
  while true; do
    for latitude in 37.4200 37.4202; do
      if [[ $platform == ios ]]; then
        xcrun simctl location "$device" set "$latitude,-122.08"
      else
        adb -s "$device" emu geo fix -122.08 "$latitude"
      fi
      sleep 1
    done
  done
}
feed_location >/dev/null &
feeder=$!
trap 'kill "$feeder" 2>/dev/null || true' EXIT
bun run nitro-ui test "${test_args[@]}" 'granted\.harness'
