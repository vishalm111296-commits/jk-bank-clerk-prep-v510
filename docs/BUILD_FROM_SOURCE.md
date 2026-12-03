# BUILD FROM SOURCE — J&K Bank Clerk Preparation V5.1.0

The source ZIP contains a complete, buildable Android project:

```
JKBankClerkPrep/
├── settings.gradle / build.gradle / gradle.properties
├── gradle/wrapper/gradle-wrapper.properties   (Gradle 8.7)
├── app/
│   ├── build.gradle                            (AGP 8.5.2, app com.android.application)
│   ├── proguard-rules.pro                      (keeps the JS bridge surface)
│   └── src/main/
│       ├── AndroidManifest.xml                 (reconstructed, permission-free)
│       ├── java/com/buddyapps/jkbankprep/      (MainActivity, JsBridge, AlarmReceiver — reconstructed)
│       ├── res/  (mipmap icon, strings)
│       └── assets/                             (the 63-file PWA bundle = the app itself)
├── tools/build-without-gradle.sh               (verified build path used for this release)
└── docs/, tests/
```

## Path A — Standard Gradle build (any normal machine)

Prerequisites: JDK 17+, Android Studio or Android SDK with platform 36.

```bash
unzip JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip
cd JKBankClerkPrep
# generate the Gradle wrapper (wrapper jar is intentionally not shipped):
gradle wrapper --gradle-version 8.7
./gradlew assembleRelease
# sign with your keystore (or configure signingConfigs in app/build.gradle):
zipalign -p 4 app/build/outputs/apk/release/app-release-unsigned.apk app-release-aligned.apk
apksigner sign --ks your.keystore --out my-v5.1.0.apk app-release-aligned.apk
```

> Gradle status: **NOT TESTED in the release environment** (no Gradle distribution was available). The project follows standard AGP 8 conventions; if anything fails, use Path B which is fully verified.

## Path B — No-Gradle build (verified — this produced a signed APK in the release environment)

Prerequisites: JRE 11+ (no JDK needed), Android build-tools 34+, platform `android-36` android.jar, and the Eclipse batch compiler jar (ecj). The script auto-detects them or honours `BT`/`PLATFORM`/`ECJ` env vars.

```bash
cd JKBankClerkPrep
bash tools/build-without-gradle.sh [keystore] [password-file]
# → build-nogradle/JKBankClerkPrep-v5.1.0-nogradle.apk (zipaligned + v2/v3 signed)
```

Tool downloads used in the release environment:

- build-tools 34: `https://dl.google.com/android/repository/build-tools_r34-linux.zip`
- platform 36: `https://dl.google.com/android/repository/platform-36_r02.zip`
- ecj 3.36.0: `https://repo1.maven.org/maven2/org/eclipse/jdt/ecj/3.36.0/ecj-3.36.0.jar`

## Path C — Asset-update rebuild (what the delivered APK used)

The **delivered** APK preserves the original native shell byte-for-byte and swaps only the web assets, then re-signs. Script: `scripts/build_apk.sh` in the release workspace (Python zipfile rebuild → zipalign → apksigner). This is the safest path when you only changed content under `assets/`.

## Signing notes

- The release APK is signed with the rebuild key in `download/signing/` (`jkprep_v510_rebuild.keystore` + password file), kept **outside** the source ZIP. Keep both files private — future updates to this install base must be signed with the same key.
- The original V5.0.0-era key was not available; see ANDROID_SECURITY_REPORT.md for the certificate details of both keys.

## Tests included

- `tests/test_loop2_storage.js` — Node unit suite for the storage layer/migration (33 assertions; run `node tests/test_loop2_storage.js`)
- `tests/e2e/` — browser E2E drivers for the five dashboard states (agent-browser/Playwright-style eval; see DASHBOARD_STATE_TEST_REPORT.md)

## Content updates (no rebuild needed for PWA users)

The app content is plain JS/JSON under `app/src/main/assets/`. Content edits only require re-packaging (Path B/C) — no native code changes unless the bridge surface changes.
