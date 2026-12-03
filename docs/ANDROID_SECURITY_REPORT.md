# ANDROID SECURITY REPORT — V5.1.0

## Scope
Native shell of `JK_BANK_CLERK_PREPARATION_V5_1_0.apk` (delivered build) plus the reconstructed source project. The delivered APK preserves the original native shell byte-for-byte (`classes.dex`, `AndroidManifest.xml`, `resources.arsc`, `res/` verified identical to the uploaded baseline) with only the web assets updated.

## 1. Manifest posture (verified via aapt2)

| Item | Value | Assessment |
|---|---|---|
| Permissions | **None declared** | Best-case privacy posture; no runtime permission prompts, nothing to abuse |
| `allowBackup` | **false** | Student data (localStorage WebView data) is excluded from Android cloud backups — private by design; users must use the in-app JSON backup/restore |
| Exported components | `MainActivity` only (launcher) | Standard |
| Receivers/services/providers | None registered | The `AlarmReceiver` class exists in code but is unregistered — reminder alarms can only be scheduled via explicit PendingIntents while the app runs |
| targetSdk | 36 (Android 16) | Current |
| minSdk | 26 | Reasonable (Android 8.0+, covering virtually all active devices) |

## 2. WebView configuration (verified from dex strings + reconstruction)

| Setting | Value | Assessment |
|---|---|---|
| JavaScript | enabled | Required by the PWA |
| DOM storage | enabled | Required (all progress is localStorage) |
| `setAllowUniversalAccessFromFileURLs` | true | **Accepted risk, mitigated:** the WebView loads only `file:///android_asset/index.html`; every external `http/https/mailto/tel` link is intercepted in `shouldOverrideUrlLoading` and handed to `ACTION_VIEW` (the browser), so remote content is never loaded *inside* this WebView. Recommendation for future hardening: disable this flag and test the PWA (it appears unneeded for pure asset loading). |
| File access (`setAllowFileAccess`) | default (true for file:// loads) | Loads only from `android_asset`; no arbitrary filesystem paths are reachable |
| SSL error handling | `SslErrorHandler.cancel()` | **Secure** — certificate errors are never bypassed |
| JavaScript bridge | `addJavascriptInterface(new JsBridge(), "AppNative")` | Only `@JavascriptInterface`-annotated methods are exposed (API 26+ enforces this): `openExternal`, `setReminder`, `cancelReminder`, `requestNotificationPermission`, `areNotificationsEnabled`. None accept file paths or executable content; `openExternal` wraps the same scheme check as the WebViewClient. Target API 26+ means the old addJavascriptInterface reflection exploit is not applicable. |
| Mixed content / cleartext | No `usesCleartextTraffic`; all content is local | N/A — fully offline app |

## 3. Data & privacy

- All student data stays in WebView localStorage on-device; the app declares no INTERNET permission at the native layer and posts nothing anywhere.
- The PWA's diagnostics ring buffer (`js/app.js` B-15) is explicitly local-only and opt-out by design.
- Service worker (hosted-PWA deployments only) caches first and falls back to cache on network failure; no telemetry endpoints exist in the bundle.
- No secrets, API keys, tokens or personal data exist in the source project or APK (verified by inspection; the signing keystore is delivered separately, outside the source ZIP).

## 4. Signing

- Delivered APK: **v2 + v3 signed**, `apksigner verify` passes, one signer.
- New rebuild key (`download/signing/`): RSA-2048, self-signed, 30-year validity, DN `CN=JK Bank Prep Engineering (V5.1.0 rebuild)…`.
- The original V5.0.0/V5.1.0 key (`SHA-256 1214f4ec…`) was **not available** to this rebuild. The new APK therefore **cannot in-place update an installation signed with the original key** — users must uninstall the old app first (data loss warning: use the in-app backup/restore JSON first) or keep both installed side by side. This is documented in the INSTALLATION_GUIDE.
- Keystore + password are delivered **outside the source ZIP** as separate files; keep them private to retain the ability to update this install base in the future.

## 5. Signing-block / packaging integrity

- Original APK zip integrity: `unzip -t` no errors; 67 entries, all STORED (uncompressed), `zipalign -c 4` passes on the rebuild.
- Delivered APK SHA-256 recorded in `JK_BANK_CLERK_PREPARATION_V5_1_0.apk.sha256`.
- APK contents verified against the tested web bundle: `diff -r` shows zero differences; native shell byte-identical to the baseline.

## 6. Findings summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| S-1 | Info | `setAllowUniversalAccessFromFileURLs(true)` is broader than needed | Documented; recommend disabling in a future release after regression test |
| S-2 | Info | Notification bridge is dormant (no POST_NOTIFICATIONS permission) | By design; enabling requires manifest + runtime permission changes (documented in JsBridge.java) |
| S-3 | Info | New signing key ≠ original key | Disclosed; installation implications documented |
| S-4 | Pass | No permissions, no exported receivers, allowBackup=false, SSL errors cancelled, no cleartext | Verified |

No high-severity security findings.
