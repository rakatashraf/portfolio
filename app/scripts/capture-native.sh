#!/usr/bin/env bash
set -euo pipefail
mkdir -p project-previews
adb shell settings put global hide_error_dialogs 1
adb shell settings put global show_first_crash_dialog 0
adb shell am force-stop com.google.android.apps.nexuslauncher || true
adb shell am force-stop com.android.launcher3 || true
adb shell settings put global airplane_mode_on 1
adb shell svc wifi disable
adb shell svc data disable
adb shell wm size 1080x2340
adb shell wm density 420
adb shell input keyevent 82 || true
adb shell wm dismiss-keyguard || true
# Capture only original native layouts/activities, never production records.
capture(){
  local name="$1" expected="$2"
  for attempt in 1 2 3 4; do
    adb shell uiautomator dump /sdcard/portfolio-preview.xml >/dev/null || true
    adb pull /sdcard/portfolio-preview.xml "project-previews/$name.xml" >/dev/null || true
    if grep -qi "$expected" "project-previews/$name.xml" && ! grep -qi "isn.t responding\|Close app" "project-previews/$name.xml"; then
      adb exec-out screencap -p > "project-previews/$name.png"
      test -s "project-previews/$name.png"
      return
    fi
    adb shell input keyevent 4 || true
    sleep 3
  done
  adb exec-out screencap -p > "project-previews/$name.png"
  echo "Screen text differs; inspect screenshot manually: $name"
}
if [ -f /tmp/hall-preview/app/build/outputs/apk/debug/app-debug.apk ]; then
  adb install /tmp/hall-preview/app/build/outputs/apk/debug/app-debug.apk
  adb shell am start -W -n com.example.hallmate.preview/com.example.hallmate.PreviewActivity
  sleep 5
  capture hallmate-resident "Manage Meals"
  adb shell am force-stop com.example.hallmate.preview
  adb shell am start -W -n com.example.hallmate.preview/com.example.hallmate.PreviewActivity --ez admin true
  sleep 5
  capture hallmate-admin "View Residential Students"
fi
if [ -f /tmp/luxe/android/app/build/outputs/apk/debug/app-debug.apk ]; then
  adb install /tmp/luxe/android/app/build/outputs/apk/debug/app-debug.apk
  adb shell am start -W -n com.parlour.management/.MainActivity --es portfolio_preview login
  sleep 5
  capture luxe-login "Sign In"
  adb shell am force-stop com.parlour.management
  adb shell am start -W -n com.parlour.management/.MainActivity --es portfolio_preview register
  sleep 5
  capture luxe-register "Create Customer Account"
fi
