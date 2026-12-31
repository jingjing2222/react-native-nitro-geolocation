#!/usr/bin/env bash
set -euo pipefail

# Never use the developer's running emulator or a connected phone for this test.
v2="${1:?Pass the 2.x and 3.x Release APKs from examples/v0.81.1}"
v3="${2:?Pass the 3.x Release APK}"
case "$(uname -m)" in
  arm64|aarch64) abi=arm64-v8a ;;
  *) abi=x86_64 ;;
esac

# Installing an unrelated APK can succeed while Maestro keeps opening the
# original app. Verify the application ID and native package layout up front.
check_apk() {
  local apk=$1 expected=$2 layout=v2 libs
  libs=$(unzip -Z1 "$apk" "lib/$abi/libnitrogeo*.so")
  if grep -Fxq "lib/$abi/libnitrogeobackground.so" <<< "$libs"; then layout=v3; fi
  if [[ "$layout" != "$expected" ]] ||
     [[ "$(apkanalyzer manifest application-id "$apk")" != nitrogeolocation.example ]] ||
     ! grep -Fxq "lib/$abi/libnitrogeolocation.so" <<< "$libs"; then
    echo "Expected a $expected build of the v0.81.1 example for $abi: $apk" >&2
    exit 1
  fi
}
check_apk "$v2" v2
check_apk "$v3" v3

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

avdmanager create avd --name "$name" --device pixel_6 \
  --package "system-images;android-34;google_apis;$abi" --path "$work/device.avd" <<< no
emulator -avd "$name" -port "$port" -no-window -no-snapshot -gpu swiftshader_indirect \
  -noaudio -no-boot-anim -camera-back none >"$work/emulator.log" 2>&1 &
pid=$!
target() { adb -s "$ANDROID_SERIAL" "$@"; }
check_test_emulator() {
  kill -0 "$pid" 2>/dev/null &&
    target emu avd name | tr -d '\r' | grep -Fxq "$name"
}
for _ in {1..120}; do
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  if [[ "$(target shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; then break; fi
  sleep 2
done
if ! check_test_emulator ||
   [[ "$(target shell getprop sys.boot_completed | tr -d '\r')" != "1" ]]; then
  tail -60 "$work/emulator.log" >&2
  exit 1
fi

target shell wm dismiss-keyguard
# During first boot, HOME can still point to Settings or Google's setup app.
# Only restart the launcher on this disposable Google APIs image.
home=""
for _ in {1..60}; do
  home=$(target shell cmd package resolve-activity --brief -a android.intent.action.MAIN \
    -c android.intent.category.HOME | tr -d '\r' | tail -1)
  if [[ "$home" == *launcher*/* ]]; then break; fi
  sleep 1
done
if [[ "$home" != *launcher*/* ]]; then
  echo "Android launcher did not finish starting" >&2
  exit 1
fi
check_test_emulator
target shell am start -W -S -n "$home" -a android.intent.action.MAIN -c android.intent.category.HOME
target shell cmd location set-location-enabled true
# Run just the snapshot commands as root on this temporary userdebug image.
# Restarting adbd would also disconnect the test driver.
[[ "$(target shell getprop ro.build.type | tr -d '\r')" == userdebug ]]
[[ "$(target shell su 0 id -u | tr -d '\r')" == 0 ]]
target shell su 0 sqlite3 -version
data=/data/user/0/nitrogeolocation.example
flow=background-long-run-android
for step in v2 v3 rollback; do
  apk="$v2"
  if [[ "$step" == v3 ]]; then apk="$v3"; fi
  check_test_emulator
  echo "Installing $apk on $ANDROID_SERIAL"
  target install -r "$apk"
  "${MAESTRO:-maestro}" test --platform android --device "$ANDROID_SERIAL" "$flows/$flow.yaml"
  check_test_emulator
  mkdir "$work/$step"
  # A plain copy of the database file can omit committed rows in the WAL.
  target shell "su 0 sqlite3 -readonly $data/databases/nitro_background_location.db '.backup /data/local/tmp/$step.db'"
  target exec-out su 0 cat "/data/local/tmp/$step.db" > "$work/$step/snapshot.db"
  target exec-out su 0 cat "$data/shared_prefs/nitro_background_location.xml" > "$work/$step/config.xml"
  flow=background-long-run-android-recovery
done
python3 "$(dirname "${BASH_SOURCE[0]}")/background_upgrade.py" "$work"
echo "Android background migration and rollback passed"
