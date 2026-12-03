# ANDROID COMPATIBILITY REPORT — V5.1.0

## Build identity (verified with aapt2 on the delivered APK)

| Property | Value |
|---|---|
| Package | `net.buddyapps.jkbankprep.v2` (unchanged from baseline) |
| versionName | 5.1.0 |
| versionCode | 64 |
| minSdk | 26 (Android 8.0) |
| targetSdk / compileSdk | 36 (Android 16) |
| Signing | v2 + v3 schemes, 1 signer, verify passes |
| Alignment | zipalign 4-byte, verification passes |
| Entry compression | all entries STORED (matches baseline; resources.arsc uncompressed as required for API 30+) |

## Compatibility analysis

- **Android 8.0 → 16 (API 26-36):** the shell is a plain `Activity` + `WebView` with no AndroidX, no Kotlin, no native libraries. APIs used (`NotificationChannel` guarded by SDK_INT>=26 checks, `PendingIntent.FLAG_IMMUTABLE` (API 23+), `JavascriptInterface` (API 17+)) are all available from API 26.
- **Android 16 (API 36) specifics:** targetSdk 36 requirements are satisfied — APK Signature Scheme v2+ (signed v2+v3), uncompressed aligned `resources.arsc`, no deprecated `getExternalStorageFilesDir` patterns, predictive-back not opted-in (classic back handling preserved: `onBackPressed` with WebView `canGoBack`).
- **Back navigation:** hardware/gesture back navigates the WebView history when possible, then exits — verified in the reconstructed source; identical behavior in the preserved original dex.
- **Process death / recreation:** `configChanges="orientation|keyboardHidden|screenSize"` avoids activity recreation on rotation; the web layer independently persists exam sessions (timer with wall-clock recovery, question index, answers) to localStorage, so an interrupted exam survives both navigation away and app restart (browser-verified: timer restored to true remaining time).
- **Notification reminders on Android 13+ (API 33):** dormant by design — no `POST_NOTIFICATIONS` permission declared. The web layer detects bridge availability and falls back to in-app reminder banners. Users on any version see no permission prompt, matching the in-app help text.
- **Android backup:** `allowBackup=false` — students use the in-app JSON export/import instead (verified in the data-migration report).

## What was actually tested

- APK signature verification (apksigner, v2+v3) — PASS
- zipalign verification — PASS
- Manifest identity and permissions dump — matches baseline exactly
- The complete web bundle (the app the WebView serves) exercised end-to-end in Chromium at 393×852 and 360×780, including service-worker install/activate cycles and storage persistence across reloads
- Reconstructed project compiles to a byte-valid, signed APK through the no-Gradle path (dex class list matches the original, including `MainActivity$1`)

## Not tested (disclosed — no physical device or emulator in this environment)

- Actual installation and cold launch on a physical Android 8-16 device
- TalkBack interaction, foldable form factors, Android Auto/work-profile scenarios
- In-place update behaviour over an original-key installation (expected to be rejected by design — different signing key; documented in INSTALLATION_GUIDE)

These items are marked **NOT TESTED** and must not be read as PASS. The strongest available proxies (signature verification, manifest dumps, byte-level content checks, full browser E2E of the served content) were all executed successfully.
