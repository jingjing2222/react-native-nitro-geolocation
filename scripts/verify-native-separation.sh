#!/usr/bin/env bash
set -euo pipefail

# Check CocoaPods static libraries or every slice of a release XCFramework.
products="${1:?Pass Release-iphonesimulator or the module XCFramework}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

verify_library() {
  local scheme="$1" binary="$2" symbols="$work/symbols"
  xcrun nm "$binary" > "$symbols"
  xcrun otool -l "$binary" >> "$symbols"
  grep -q "${scheme}Autolinking" "$symbols" || {
    echo "No $scheme registration in $binary" >&2
    exit 1
  }
  case "$scheme" in
    NitroGeolocation)
      grep -q 'HybridNitroGeolocationSpec' "$symbols"
      grep -q 'HybridNitroGeolocationCompatSpec' "$symbols"
      if grep -Eq 'CMMotionActivityManager|CoreMotion|NitroBackgroundLocation|NitroGeolocationBackgroundAutolinking' "$symbols"; then
        echo "Found a background or motion dependency in $binary" >&2
        exit 1
      fi
      ;;
    NitroGeolocationBackground)
      grep -q 'HybridNitroBackgroundLocationSpec' "$symbols"
      grep -q 'CMMotionActivityManager' "$symbols"
      if grep -Eq 'HybridNitroGeolocation(Compat)?Spec|NitroGeolocationAutolinking' "$symbols"; then
        echo "Found the foreground module in $binary" >&2
        exit 1
      fi
      ;;
    *)
      echo "Unknown module $scheme" >&2
      exit 1
      ;;
  esac
  echo "Verified native dependencies in $binary"
}

if [[ "$products" == *.xcframework ]]; then
  scheme="$(basename "$products" .xcframework)"
  binaries=("$products"/*/"$scheme.framework/$scheme")
  if [[ "${#binaries[@]}" -lt 2 ]]; then
    echo "Expected device and simulator slices in $products" >&2
    exit 1
  fi
  for binary in "${binaries[@]}"; do verify_library "$scheme" "$binary"; done
else
  for scheme in NitroGeolocation NitroGeolocationBackground; do
    verify_library "$scheme" "$products/$scheme/lib$scheme.a"
  done
fi
