#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXAMPLE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_DIR="$(cd "$EXAMPLE_DIR/../.." && pwd)"
FLOW_DIR="$EXAMPLE_DIR/.maestro"

ADB_BIN="${ADB:-adb}"
MAESTRO_BIN="${MAESTRO:-maestro}"
NODE_BIN="${NODE:-node}"
# The iOS simulator connects directly to host port 4173. Keep the Android
# WebView's localhost URL and forward it to a separate server on the same Mac.
WEB_DEVICE_PORT=4173
WEB_E2E_PORT="${WEB_E2E_PORT:-4174}"
WEB_SERVER_PID=""
METRO_REVERSE_ACTIVE=false
WEB_REVERSE_ACTIVE=false

run_web_flow() {
  local suite_name="$1"
  local flow="$2"
  local retry_args=(
    --platform android
    --flow-dir "$FLOW_DIR"
    --maestro "$MAESTRO_BIN"
    --suite-name "$suite_name"
  )

  if [[ -n "${ANDROID_SERIAL:-}" ]]; then
    retry_args+=(--maestro-arg --udid --maestro-arg "$ANDROID_SERIAL")
  fi

  "$SCRIPT_DIR/maestro-retry-flows.sh" "${retry_args[@]}" -- "$flow"
}

cleanup() {
  if [[ -n "$WEB_SERVER_PID" ]]; then
    kill "$WEB_SERVER_PID" >/dev/null 2>&1 || true
    wait "$WEB_SERVER_PID" >/dev/null 2>&1 || true
  fi
  if [[ "$METRO_REVERSE_ACTIVE" == true ]]; then
    "$ADB_BIN" reverse --remove tcp:8081 >/dev/null 2>&1 || true
  fi
  if [[ "$WEB_REVERSE_ACTIVE" == true ]]; then
    "$ADB_BIN" shell cmd location set-location-enabled true >/dev/null 2>&1 || true
    "$ADB_BIN" reverse --remove "tcp:$WEB_DEVICE_PORT" >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if curl -fsS "http://127.0.0.1:$WEB_E2E_PORT" >/dev/null 2>&1; then
  echo "Port $WEB_E2E_PORT is already in use. Stop the existing web E2E server before running this script." >&2
  exit 1
fi

(cd "$REPO_DIR" && exec "$NODE_BIN" "$SCRIPT_DIR/run-owned-process.mjs" \
  yarn workspace react-native-nitro-geolocation-web-e2e start \
  --port "$WEB_E2E_PORT" --strictPort) &
WEB_SERVER_PID="$!"

for _ in {1..60}; do
  if ! kill -0 "$WEB_SERVER_PID" >/dev/null 2>&1; then
    wait "$WEB_SERVER_PID"
    exit 1
  fi
  if curl -fsS "http://127.0.0.1:$WEB_E2E_PORT" | grep -q "Nitro Geolocation Web E2E"; then
    break
  fi
  sleep 1
done

if ! kill -0 "$WEB_SERVER_PID" >/dev/null 2>&1; then
  wait "$WEB_SERVER_PID"
  exit 1
fi

if ! curl -fsS "http://127.0.0.1:$WEB_E2E_PORT" | grep -q "Nitro Geolocation Web E2E"; then
  echo "Timed out waiting for web E2E server on port $WEB_E2E_PORT" >&2
  exit 1
fi

"$ADB_BIN" reverse tcp:8081 tcp:8081 >/dev/null
METRO_REVERSE_ACTIVE=true
"$ADB_BIN" reverse "tcp:$WEB_DEVICE_PORT" "tcp:$WEB_E2E_PORT" >/dev/null
WEB_REVERSE_ACTIVE=true

"$ADB_BIN" shell cmd location set-location-enabled true >/dev/null
run_web_flow "android web location-enabled" web-e2e.yaml
run_web_flow "android web permission-denied" web-e2e-denied.yaml

"$ADB_BIN" shell cmd location set-location-enabled false >/dev/null
run_web_flow "android web location-disabled" web-e2e-unavailable.yaml
