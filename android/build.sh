#!/usr/bin/env bash
# Builds android/build/baranda.apk without Gradle or Android Studio. Run "npm run build" first.
# Needs Ubuntu 24.04 or later (WSL is fine):
#   sudo apt install openjdk-21-jdk-headless aapt apksigner zipalign dalvik-exchange android-framework-res
set -euo pipefail
cd "$(dirname "$0")"

VERSION_NAME=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' ../package.json)
IFS=. read -r major minor patch <<< "$VERSION_NAME"
VERSION_CODE=$((major * 10000 + minor * 100 + patch))
MIN_SDK=26
TARGET_SDK=34

# The Android 14 classes to compile against, as published on Maven Central.
ANDROID_JAR=lib/android-all-14-robolectric-10818077.jar
ANDROID_JAR_URL=https://repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/android-all-14-robolectric-10818077.jar
FRAMEWORK_RES=${FRAMEWORK_RES:-$(dpkg -L android-framework-res | grep '\.apk$' | head -1)}

mkdir -p lib signing
if [[ ! -f $ANDROID_JAR ]]; then
  curl -fL --retry 3 -o "$ANDROID_JAR.part" "$ANDROID_JAR_URL"
  mv "$ANDROID_JAR.part" "$ANDROID_JAR"
fi

rm -rf build
mkdir -p build/{assets,gen,classes}
cp ../dist/index.html build/assets/baranda.html

aapt2 compile --dir res -o build/res.zip
aapt2 link build/res.zip -o build/unsigned.apk -I "$FRAMEWORK_RES" \
  --manifest AndroidManifest.xml --java build/gen -A build/assets \
  --min-sdk-version $MIN_SDK --target-sdk-version $TARGET_SDK \
  --version-code $VERSION_CODE --version-name "$VERSION_NAME"

# Java 8 without lambdas: the dex tool in Ubuntu predates support for them.
javac --release 8 -Xlint:all,-options,-deprecation,-classfile -Werror -proc:none -encoding UTF-8 \
  -cp "$ANDROID_JAR" -d build/classes $(find java build/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=$MIN_SDK --output=build/classes.dex build/classes
(cd build && zip -q -X unsigned.apk classes.dex)
zipalign -f 4 build/unsigned.apk build/aligned.apk

if [[ ! -f signing/baranda.keystore ]]; then
  (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > signing/password.txt)
  keytool -genkeypair -keystore signing/baranda.keystore -alias baranda -keyalg RSA -keysize 3072 \
    -validity 12000 -dname 'CN=Baranda' -storepass:file signing/password.txt
fi
apksigner sign --ks signing/baranda.keystore --ks-pass file:signing/password.txt \
  --out build/baranda.apk build/aligned.apk
apksigner verify --min-sdk-version $MIN_SDK build/baranda.apk
echo "android/build/baranda.apk: version $VERSION_NAME, $(du -k build/baranda.apk | cut -f1) KB"
