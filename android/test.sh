#!/usr/bin/env bash
# Tests the Android code on this computer with Robolectric. Run build.sh first.
# Also needs Maven. Runs on the same Android 14 classes that build.sh compiles against.
set -euo pipefail
cd "$(dirname "$0")"

OUT=build/test
mkdir -p "$OUT/com/android/tools"
mvn -q -f test/pom.xml dependency:build-classpath -Dmdep.outputFile="$PWD/$OUT/classpath.txt"

# Robolectric reads the app's own compiled resources and manifest.
cat > "$OUT/com/android/tools/test_config.properties" <<END
android_custom_package=in.dhritidipta.baranda
android_merged_manifest=$PWD/$OUT/AndroidManifest.xml
android_merged_assets=$PWD/build/assets
android_resource_apk=$PWD/build/unsigned.apk
END
sed 's#^\(\s*\)<application#\1<uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34" />\n&#' \
  AndroidManifest.xml > "$OUT/AndroidManifest.xml"

CLASSPATH=$OUT:build/classes:$(cat "$OUT/classpath.txt"):$(ls lib/android-all-*.jar)
javac -nowarn -proc:none -encoding UTF-8 -cp "$CLASSPATH" \
  -d "$OUT" $(find test -name '*.java')
java -Dpictures=build -Drobolectric.offline=true -Drobolectric.dependency.dir="$PWD/lib" \
  -Drobolectric.usePreinstrumentedJars=false -cp "$CLASSPATH" org.junit.runner.JUnitCore \
  in.dhritidipta.baranda.DueListTest in.dhritidipta.baranda.PhoneTest
