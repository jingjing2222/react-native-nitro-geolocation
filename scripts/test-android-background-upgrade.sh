#!/usr/bin/env bash
set -euo pipefail

# Never use the developer's running emulator or a connected phone for this test.
v2="${1:?Pass the 2.x and 3.x Release APKs from examples/v0.81.1}"
v3="${2:?Pass the 3.x Release APK}"
if [[ ! -s "$v2" || ! -s "$v3" ]] || cmp -s "$v2" "$v3"; then
  echo "Provide two distinct APKs" >&2
  exit 1
fi

flows="$(cd "$(dirname "${BASH_SOURCE[0]}")/../examples/v0.81.1/.maestro" && pwd)"
work="$(mktemp -d)"
export ANDROID_AVD_HOME="$work/avd"
mkdir -p "$ANDROID_AVD_HOME"
name="nitro-upgrade-$$"
port="${ANDROID_EMULATOR_PORT:-5588}"
export ANDROID_SERIAL="emulator-$port"
pid=""
cleanup() {
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" || true
    wait "$pid" || true
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT

if adb devices | awk '{ print $1 }' | grep -Fxq "$ANDROID_SERIAL"; then
  echo "$ANDROID_SERIAL is already running. Choose a free ANDROID_EMULATOR_PORT." >&2
  exit 1
fi

case "$(uname -m)" in
  arm64|aarch64) abi=arm64-v8a ;;
  *) abi=x86_64 ;;
esac
avdmanager create avd --name "$name" --device pixel_6 \
  --package "system-images;android-34;google_apis;$abi" --path "$work/device.avd" <<< no
emulator -avd "$name" -port "$port" -no-window -no-snapshot -gpu swiftshader_indirect \
  -noaudio -no-boot-anim -camera-back none >"$work/emulator.log" 2>&1 &
pid=$!
target() { adb -s "$ANDROID_SERIAL" "$@"; }
for _ in {1..120}; do
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  if [[ "$(target shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; then break; fi
  sleep 2
done
if ! kill -0 "$pid" 2>/dev/null ||
   ! target emu avd name | tr -d '\r' | grep -Fxq "$name" ||
   [[ "$(target shell getprop sys.boot_completed | tr -d '\r')" != "1" ]]; then
  tail -60 "$work/emulator.log" >&2
  exit 1
fi

target shell input keyevent 82
target shell cmd location set-location-enabled true
flow=background-long-run-android
for apk in "$v2" "$v3" "$v2"; do
  echo "Installing $apk on $ANDROID_SERIAL"
  target install -r "$apk"
  "${MAESTRO:-maestro}" test --platform android --device "$ANDROID_SERIAL" "$flows/$flow.yaml"
  flow=background-long-run-android-recovery
done
echo "Android background migration and rollback passed"
