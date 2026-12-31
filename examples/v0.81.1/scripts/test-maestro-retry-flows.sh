#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TEST_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/nitro-maestro-retry.XXXXXX")"

cleanup() {
  rm -rf "$TEST_ROOT"
}
trap cleanup EXIT

mkdir -p "$TEST_ROOT/bin" "$TEST_ROOT/flows"
: >"$TEST_ROOT/flows/smoke.yaml"

cat >"$TEST_ROOT/bin/maestro" <<'MAESTRO'
#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f "$FAKE_MAESTRO_STATE" ]]; then
  : >"$FAKE_MAESTRO_STATE"
  echo "Maestro Android driver did not start up in time" >&2
  exit 1
fi
MAESTRO

cat >"$TEST_ROOT/bin/adb" <<'ADB'
#!/usr/bin/env bash
set -euo pipefail
printf '%s\n' "$*" >>"$FAKE_ADB_LOG"

case "$*" in
  "shell cmd location is-location-enabled") echo true ;;
  "-s emulator-5554 shell getprop ro.kernel.qemu") echo 1 ;;
  "-s emulator-5554 shell wm size") echo "Physical size: 1080x2400" ;;
  "-s emulator-5554 exec-out uiautomator dump /dev/tty")
    # The first swipe is lost. Once expanded, the next action is already visible.
    echo '<hierarchy><node text="Background tracking active" bounds="[10,20][30,40]"/>'
    if [[ "$(grep -c 'shell input swipe' "$FAKE_ADB_LOG" || true)" -ge 2 ]]; then
      echo '<node text="Mark E2E checkpoint" bounds="[10,60][30,80]"/>'
      echo '<node text="Pause E2E action" bounds="[30,60][50,80]"/>'
      echo '<node text="Stop E2E tracking" bounds="[50,60][70,80]"/>'
    fi
    echo '</hierarchy>' ;;
  "-s emulator-5554 shell cmd package resolve-activity "*)
    if [[ "${FAKE_HOME_RESULT:-}" == fallback ]]; then
      echo "com.android.settings/.FallbackHome"
    else
      echo "com.google.android.apps.nexuslauncher/.NexusLauncherActivity"
    fi ;;
  "-s emulator-5554 shell am start -W "*)
    if [[ "$(grep -c 'shell am start -W' "$FAKE_ADB_LOG")" == 1 ]]; then
      echo "Status: timeout"
    else
      echo "Status: ${FAKE_HOME_RESULT:-ok}"
    fi ;;
esac
ADB

cat >"$TEST_ROOT/bin/sleep" <<'SLEEP'
#!/usr/bin/env bash
exit 0
SLEEP

cat >"$TEST_ROOT/bin/node" <<'NODE'
#!/usr/bin/env bash
set -euo pipefail

case "$FAKE_NODE_SCENARIO" in
  parser-error)
    echo "heading.yaml"
    echo "Synthetic Maestro suite parser failure" >&2
    exit 23
    ;;
  empty)
    exit 0
    ;;
  *)
    echo "Unknown fake Node scenario: $FAKE_NODE_SCENARIO" >&2
    exit 2
    ;;
esac
NODE

cat >"$TEST_ROOT/bin/maestro-recorder" <<'MAESTRO_RECORDER'
#!/usr/bin/env bash
set -euo pipefail
printf '%s\n' "$*" >>"$FAKE_MAESTRO_LOG"
MAESTRO_RECORDER

chmod +x \
  "$TEST_ROOT/bin/maestro" \
  "$TEST_ROOT/bin/adb" \
  "$TEST_ROOT/bin/sleep" \
  "$TEST_ROOT/bin/node" \
  "$TEST_ROOT/bin/maestro-recorder"

run_case() {
  local case_name="$1"
  local serial="$2"
  shift 2
  local case_dir="$TEST_ROOT/$case_name"
  local output_path="$case_dir/output.log"
  local adb_log_path="$case_dir/adb.log"
  local maestro_state_path="$case_dir/maestro.state"

  mkdir -p "$case_dir"

  if [[ -n "$serial" ]]; then
    ANDROID_SERIAL="$serial" \
      PATH="$TEST_ROOT/bin:$PATH" \
      ADB="$TEST_ROOT/bin/adb" \
      FAKE_ADB_LOG="$adb_log_path" \
      FAKE_MAESTRO_STATE="$maestro_state_path" \
      MAESTRO_INFRA_RETRIES=1 \
      MAESTRO_RETRY_RUN_DIR="$case_dir/retry-logs" \
      "$SCRIPT_DIR/maestro-retry-flows.sh" \
      --platform android \
      --flow-dir "$TEST_ROOT/flows" \
      --attempts 1 \
      --maestro "$TEST_ROOT/bin/maestro" \
      --suite-name "retry self-test" "$@" \
      -- smoke.yaml >"$output_path"
  else
    (
      unset ANDROID_SERIAL
      PATH="$TEST_ROOT/bin:$PATH" \
        ADB="$TEST_ROOT/bin/adb" \
        FAKE_ADB_LOG="$adb_log_path" \
        FAKE_MAESTRO_STATE="$maestro_state_path" \
        MAESTRO_INFRA_RETRIES=1 \
        MAESTRO_RETRY_RUN_DIR="$case_dir/retry-logs" \
        "$SCRIPT_DIR/maestro-retry-flows.sh" \
        --platform android \
        --flow-dir "$TEST_ROOT/flows" \
        --attempts 1 \
        --maestro "$TEST_ROOT/bin/maestro" \
        --suite-name "retry self-test" "$@" \
        -- smoke.yaml >"$output_path"
    )
  fi

  grep -Fq "driver recovery 1/1" "$output_path"
  grep -Fq "All Maestro retry self-test flows passed after attempt 1/1." "$output_path"
  if [[ -n "$serial" ]]; then
    grep -Fxq -- "-s $serial reconnect" "$adb_log_path"
    grep -Fxq -- "-s $serial wait-for-device" "$adb_log_path"
    if grep -Eq '(kill|start)-server' "$adb_log_path"; then
      echo "A targeted retry restarted the shared adb server" >&2
      exit 1
    fi
  else
    grep -Fxq "kill-server" "$adb_log_path"
    grep -Fxq "start-server" "$adb_log_path"
    grep -Fxq "wait-for-device" "$adb_log_path"
  fi
}

prepare_home() {
  PATH="$TEST_ROOT/bin:$PATH" ANDROID_SERIAL=emulator-5554 \
    ADB="$TEST_ROOT/bin/adb" FAKE_ADB_LOG="$1" \
    FAKE_HOME_RESULT="$2" bash "$SCRIPT_DIR/prepare-android-emulator-home.sh"
}

prepare_home "$TEST_ROOT/ready.log" ok >/dev/null
[[ "$(grep -c 'shell am start -W' "$TEST_ROOT/ready.log")" == 2 ]]
[[ "$(grep -c 'shell am force-stop' "$TEST_ROOT/ready.log")" == 1 ]]
if prepare_home "$TEST_ROOT/timeout.log" timeout >/dev/null 2>&1; then
  echo "A launcher timeout was accepted as a completed start" >&2
  exit 1
fi
[[ "$(grep -c 'shell am start -W' "$TEST_ROOT/timeout.log")" == 3 ]]
if prepare_home "$TEST_ROOT/fallback.log" fallback >"$TEST_ROOT/fallback.out" 2>&1; then
  echo "Settings fallback was accepted as the emulator launcher" >&2
  exit 1
fi
grep -Fq 'com.android.settings/.FallbackHome' "$TEST_ROOT/fallback.out"
if grep -Fq 'shell am start' "$TEST_ROOT/fallback.log"; then
  echo "The test runner tried to start the Settings fallback" >&2
  exit 1
fi

run_case without-serial ""
run_case with-serial "emulator-5554"
run_case fresh "emulator-5554" --stop-android-app nitrogeolocation.example

NODE="$(command -v node)" PATH="$TEST_ROOT/bin:$PATH" ANDROID_SERIAL=emulator-5554 \
  ADB="$TEST_ROOT/bin/adb" FAKE_ADB_LOG="$TEST_ROOT/notification.log" \
  MAESTRO="$TEST_ROOT/bin/maestro-recorder" FAKE_MAESTRO_LOG="$TEST_ROOT/notification-flows.log" \
  NOTIFICATION_ACTION_OUTPUT_DIR="$TEST_ROOT/notification" \
  "$SCRIPT_DIR/test-notification-actions-android.sh" >/dev/null
grep 'shell input' "$TEST_ROOT/notification.log" >"$TEST_ROOT/gestures.log"
diff -u - "$TEST_ROOT/gestures.log" <<'EXPECTED'
-s emulator-5554 shell input swipe 20 30 20 2160 500
-s emulator-5554 shell input swipe 20 30 20 2160 500
-s emulator-5554 shell input tap 20 70
-s emulator-5554 shell input tap 40 70
-s emulator-5554 shell input tap 60 70
EXPECTED

if grep -Fq 'force-stop' "$TEST_ROOT"/{without-serial,with-serial}/adb.log; then
  echo "A stateful flow must leave the running app alone" >&2
  exit 1
fi
diff -u - "$TEST_ROOT/fresh/adb.log" <<'EXPECTED'
-s emulator-5554 shell am force-stop nitrogeolocation.example
-s emulator-5554 reconnect
-s emulator-5554 wait-for-device
-s emulator-5554 shell am force-stop nitrogeolocation.example
EXPECTED

run_flow_discovery_failure_case() {
  local platform="$1"
  local scenario="$2"
  local expected_error="$3"
  local case_dir="$TEST_ROOT/$platform-$scenario"
  local output_path="$case_dir/output.log"
  local adb_log_path="$case_dir/adb.log"
  local maestro_log_path="$case_dir/maestro.log"
  local test_script="$SCRIPT_DIR/test-e2e-$platform.sh"
  local command_status

  mkdir -p "$case_dir"

  if (
    unset ANDROID_SERIAL
    PATH="$TEST_ROOT/bin:$PATH" \
      ADB="$TEST_ROOT/bin/adb" \
      NODE="$TEST_ROOT/bin/node" \
      MAESTRO="$TEST_ROOT/bin/maestro-recorder" \
      FAKE_ADB_LOG="$adb_log_path" \
      FAKE_NODE_SCENARIO="$scenario" \
      FAKE_MAESTRO_LOG="$maestro_log_path" \
      "$test_script"
  ) >"$output_path" 2>&1; then
    command_status=0
  else
    command_status=$?
  fi

  if [[ "$command_status" -eq 0 ]]; then
    echo "$platform E2E unexpectedly accepted $scenario flow discovery." >&2
    return 1
  fi

  grep -Fq "$expected_error" "$output_path"

  if [[ -e "$maestro_log_path" ]]; then
    echo "$platform E2E invoked Maestro after $scenario flow discovery." >&2
    return 1
  fi
}

run_flow_discovery_failure_case \
  android \
  parser-error \
  "Failed to discover android Maestro flows."
run_flow_discovery_failure_case \
  android \
  empty \
  "No android Maestro flows were discovered."
run_flow_discovery_failure_case \
  ios \
  parser-error \
  "Failed to discover ios Maestro flows."
run_flow_discovery_failure_case \
  ios \
  empty \
  "No ios Maestro flows were discovered."

echo "Maestro retry recovery self-test passed."
