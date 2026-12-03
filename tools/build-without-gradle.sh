#!/bin/bash
# No-Gradle reproducible build for the reconstructed J&K Bank Clerk Prep
# Android project. Compiles the real Java sources, links resources, packages
# the 63 web assets, aligns and signs an installable APK — using only
# build-tools + a platform android.jar + a Java runtime.
#
# Usage:  bash tools/build-without-gradle.sh [keystore] [password-file]
#         (defaults: uses download/signing/ rebuild key; a debug keystore is
#          generated if none exists)
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BT=${BT:-/home/z/my-project/android-tools/extracted/android-14}
PLATFORM=${PLATFORM:-/home/z/my-project/android-tools/platform/android-36/android.jar}
ECJ=${ECJ:-/home/z/my-project/android-tools/ecj.jar}
D8=$BT/d8
BUILD=$ROOT/build-nogradle
KEYSTORE=${1:-/home/z/my-project/download/signing/jkprep_v510_rebuild.keystore}
PASSFILE=${2:-/home/z/my-project/download/signing/KEYSTORE_PASSWORD.txt}

[ -f "$PLATFORM" ] || { echo "android.jar not found at $PLATFORM (download platform-36)"; exit 1; }
rm -rf "$BUILD"; mkdir -p "$BUILD/compiled-res" "$BUILD/classes" "$BUILD/gen" "$BUILD/apk"

echo '== [1/6] aapt2 compile resources =='
$BT/aapt2 compile --dir "$ROOT/app/src/main/res" -o "$BUILD/res.zip"

echo '== [2/6] aapt2 link (manifest + resources + assets -> base apk + R.java) =='
# AGP 8 builds use `namespace` in build.gradle and must NOT carry package= in
# the manifest; raw aapt2 requires it. Patch a temporary copy for this path.
MANIFEST="$BUILD/AndroidManifest.xml"
sed 's#<manifest xmlns:android="http://schemas.android.com/apk/res/android">#<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="net.buddyapps.jkbankprep.v2">#' \
  "$ROOT/app/src/main/AndroidManifest.xml" > "$MANIFEST"
$BT/aapt2 link -o "$BUILD/apk/base.apk" \
  -I "$PLATFORM" \
  --manifest "$MANIFEST" \
  --min-sdk-version 26 --target-sdk-version 36 \
  --version-code 64 --version-name 5.1.0 \
  -A "$ROOT/app/src/main/assets" \
  --java "$BUILD/gen" \
  "$BUILD/res.zip"

echo '== [3/6] compile Java (ecj; javac-free environments supported) =='
java -jar "$ECJ" -source 1.8 -target 1.8 -nowarn \
  -cp "$PLATFORM" \
  -d "$BUILD/classes" \
  "$BUILD/gen/net/buddyapps/jkbankprep/v2/R.java" \
  "$ROOT"/app/src/main/java/com/buddyapps/jkbankprep/*.java

echo '== [4/6] d8 -> classes.dex =='
$D8 --release --min-api 26 --lib "$PLATFORM" \
  --output "$BUILD/apk" \
  $(find "$BUILD/classes" -name '*.class')

echo '== [5/6] package final APK (all entries STORED like the original) =='
cp "$BUILD/apk/base.apk" "$BUILD/unsigned.apk"
cd "$BUILD/apk"
zip -q -X -j "$BUILD/unsigned.apk" classes.dex

echo '== [6/6] zipalign + sign =='
if [ ! -f "$KEYSTORE" ]; then
  mkdir -p "$(dirname "$KEYSTORE")")
  PW=$(head -c 18 /dev/urandom | base64 | tr -d '/+=')
  echo "$PW" > "$PASSFILE"
  keytool -genkeypair -keystore "$KEYSTORE" -alias jkprep-v510 -keyalg RSA -keysize 2048 \
    -validity 10950 -storepass "$PW" -keypass "$PW" \
    -dname "CN=JK Bank Prep Engineering (V5.1.0 rebuild), OU=Engineering, O=Independent Educational Platform, C=IN" 2>/dev/null
fi
PW=$(cat "$PASSFILE")
$BT/zipalign -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
$BT/zipalign -c -p 4 "$BUILD/aligned.apk" && echo 'zipalign: OK'
java -jar $BT/lib/apksigner.jar sign \
  --ks "$KEYSTORE" --ks-key-alias jkprep-v510 \
  --ks-pass "pass:$PW" --key-pass "pass:$PW" \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true \
  --out "$ROOT/build-nogradle/JKBankClerkPrep-v5.1.0-nogradle.apk" \
  "$BUILD/aligned.apk"
unset PW

echo '== verification =='
java -jar $BT/lib/apksigner.jar verify --print-certs "$ROOT/build-nogradle/JKBankClerkPrep-v5.1.0-nogradle.apk" | head -4
$BT/aapt2 dump badging "$ROOT/build-nogradle/JKBankClerkPrep-v5.1.0-nogradle.apk" | head -3
echo "OUTPUT: $ROOT/build-nogradle/JKBankClerkPrep-v5.1.0-nogradle.apk"
echo 'NO-GRADLE BUILD COMPLETE'
