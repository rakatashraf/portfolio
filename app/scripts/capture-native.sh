#!/usr/bin/env bash
set -euo pipefail
mkdir -p project-previews
adb shell settings put global airplane_mode_on 1
adb shell svc wifi disable
adb shell svc data disable
adb shell wm size 1080x2340
adb shell wm density 420
# Capture only original native layouts/activities, never production records.
capture(){
  local name="$1" expected="$2"
  adb shell uiautomator dump /sdcard/portfolio-preview.xml >/dev/null
  adb pull /sdcard/portfolio-preview.xml "/tmp/$name.xml" >/dev/null
  grep -qi "$expected" "/tmp/$name.xml"
  adb exec-out screencap -p > "project-previews/$name.png"
  test -s "project-previews/$name.png"
}
if [ -f /tmp/hall-preview/app/build/outputs/apk/debug/app-debug.apk ]; then
  adb install /tmp/hall-preview/app/build/outputs/apk/debug/app-debug.apk
  adb shell am start -W -n com.example.hallmate.preview/com.example.hallmate.PreviewActivity
  sleep 2
  capture hallmate-resident "Manage Meals"
  adb shell am force-stop com.example.hallmate.preview
  adb shell am start -W -n com.example.hallmate.preview/com.example.hallmate.PreviewActivity --ez admin true
  sleep 2
  capture hallmate-admin "View Residential Students"
fi
if [ -f /tmp/luxe/android/app/build/outputs/apk/debug/app-debug.apk ]; then
  adb install /tmp/luxe/android/app/build/outputs/apk/debug/app-debug.apk
  adb shell am start -W -n com.parlour.management/.MainActivity --es portfolio_preview login
  sleep 2
  capture luxe-login "Sign In"
  adb shell am force-stop com.parlour.management
  adb shell am start -W -n com.parlour.management/.MainActivity --es portfolio_preview register
  sleep 2
  capture luxe-register "Create Customer Account"
fi
