#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FLOW_DIR="$SCRIPT_DIR/../.maestro"
ADB_BIN="${ADB:-adb}"
MAESTRO_BIN="${MAESTRO:-maestro}"
NODE_BIN="${NODE:-node}"
OUTPUT_DIR="${NOTIFICATION_ACTION_OUTPUT_DIR:-$(mktemp -d /tmp/nitro-notification-actions.XXXXXX)}"
mkdir -p "$OUTPUT_DIR"

adb_device() {
  if [[ -n "${ANDROID_SERIAL:-}" ]]; then
    "$ADB_BIN" -s "$ANDROID_SERIAL" "$@"
  else
    "$ADB_BIN" "$@"
  fi
}

run_flow() {
  local flow="$1"
  local device_args=()
  if [[ -n "${ANDROID_SERIAL:-}" ]]; then
    device_args+=(--udid "$ANDROID_SERIAL")
  fi
  "$MAESTRO_BIN" "${device_args[@]}" test --format JUNIT \
    --output "$OUTPUT_DIR/$flow.xml" \
    --test-output-dir "$OUTPUT_DIR/$flow" "$FLOW_DIR/$flow.yaml"
}

ui_center() {
  "$NODE_BIN" "$SCRIPT_DIR/android-ui-text-center.mjs" "$1" 2>/dev/null
}

tap_notification_action() {
  local attempt xml title coordinates x y
  for attempt in {1..10}; do
    adb_device shell cmd statusbar expand-notifications
    # The card can stay expanded after an action. Read both labels from the
    # same fresh hierarchy and only swipe when the button isn't visible yet.
    if xml="$(adb_device exec-out uiautomator dump /dev/tty)" &&
      [[ "$xml" == *"</hierarchy>"* ]] &&
      title="$(ui_center "Background tracking active" <<<"$xml")"; then
      if coordinates="$(ui_center "$1" <<<"$xml")"; then
        read -r x y <<<"$coordinates"
        echo "Tapping '$1' on attempt $attempt/10"
        adb_device shell input tap "$x" "$y"
        return
      fi
      read -r x y <<<"$title"
      adb_device shell input swipe "$x" "$y" "$x" "$SWIPE_END_Y" 500
    fi
    sleep 1
  done
  echo "Timed out waiting for notification UI label: $1" >&2
  return 1
}

cleanup() {
  adb_device shell cmd statusbar collapse >/dev/null 2>&1 || true
}
trap cleanup EXIT

SCREEN_HEIGHT="$(adb_device shell wm size | tr -d '\r' | sed -n 's/.*: [0-9]*x\([0-9]*\)/\1/p' | tail -1)"
if [[ ! "$SCREEN_HEIGHT" =~ ^[0-9]+$ ]]; then
  echo "Cannot determine Android screen height." >&2
  exit 1
fi
SWIPE_END_Y=$((SCREEN_HEIGHT * 9 / 10))

adb_device shell cmd statusbar collapse
run_flow notification-actions-android
tap_notification_action "Mark E2E checkpoint"
tap_notification_action "Pause E2E action"
adb_device shell cmd statusbar collapse
run_flow notification-actions-android-verify
tap_notification_action "Stop E2E tracking"
adb_device shell cmd statusbar collapse
run_flow notification-actions-android-stopped
echo "Notification action UI, live/stored delivery, and native Stop passed. Artifacts: $OUTPUT_DIR"
