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
      "${device[@]}" shell am start -W -n "$home" -a android.intent.action.MAIN -c android.intent.category.HOME
      exit 0
      ;;
  esac
  sleep 1
done
echo "Android launcher did not finish starting" >&2
exit 1
