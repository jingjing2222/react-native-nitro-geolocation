#!/usr/bin/env bash
set -euo pipefail

device=("${ADB:-adb}")
if [[ -n "${ANDROID_SERIAL:-}" ]]; then device+=(-s "$ANDROID_SERIAL"); fi
if [[ "$("${device[@]}" shell getprop ro.kernel.qemu | tr -d '\r')" != 1 ]]; then
  echo "Home preparation requires an Android emulator" >&2
  exit 1
fi

# sys.boot_completed can precede the handoff from Settings and Google setup
# to the launcher. Wait for that handoff before driving background scenarios.
"${device[@]}" shell wm dismiss-keyguard
for _ in {1..60}; do
  home=$("${device[@]}" shell cmd package resolve-activity --brief -a android.intent.action.MAIN \
    -c android.intent.category.HOME | tr -d '\r' | tail -1)
  case "$home" in
    com.android.settings/*|com.google.android.googlesdksetup/*) ;;
    */*)
      # A stuck Pixel Launcher repeatedly steals focus even after tapping
      # Wait. Restart only this system launcher and leave app failures visible.
      if [[ "$home" == com.google.android.apps.nexuslauncher/* ]]; then
        "${device[@]}" shell am force-stop com.google.android.apps.nexuslauncher
      fi
      # am start -W also exits zero when ActivityTaskManager reports a timeout.
      for attempt in 1 2 3; do
        result=$("${device[@]}" shell am start -W -n "$home" \
          -a android.intent.action.MAIN -c android.intent.category.HOME | tr -d '\r')
        printf '%s\n' "$result"
        if grep -Fxq 'Status: ok' <<<"$result"; then exit 0; fi
        if ! grep -Fxq 'Status: timeout' <<<"$result" || [[ "$attempt" == 3 ]]; then
          echo "Android launcher failed to start: $home" >&2
          exit 1
        fi
      done
      ;;
  esac
  sleep 1
done
echo "Android launcher did not finish starting. HOME resolved to ${home:-<none>}." >&2
exit 1
