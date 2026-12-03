# J&K Bank Clerk Preparation — V5.1.0 (Guided Study Edition)

Offline-first WebView/PWA hybrid Android application for the **J&K Bank Banking Associate (Clerk) examination**. Zero Android permissions, zero network access, zero data collection — everything runs on the device.

> Package `net.buddyapps.jkbankprep.v2` · versionName **5.1.0** · versionCode **64** · minSdk 26 · targetSdk 36

## Release artifacts

| Artifact | Notes |
|---|---|
| `JK_BANK_CLERK_PREPARATION_V5_1_0.apk` | Signed (v2+v3, rebuild key), zipaligned, 30/30 E2E + 33/33 unit tests. Delivered alongside this repository (binaries cannot be committed through the API path used to populate this repo). |
| `JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip` | **Complete** source — every file of the 63-file asset bundle, incl. binaries and the 1.44 MB question bank. Delivered alongside this repository. |

**APK SHA-256**: `c8f27cf0cb009cf2901352c31cb980dbd57bccccdb8228e76f0d07b4aa96621d`

The APK is signed with the documented **V5.1.0 rebuild key** (the original V5.0.0 signing key was never supplied). It installs cleanly on any device without the app. If an older build signed by a different key is installed, uninstall it first — see `docs/INSTALLATION_GUIDE.md`.

## What is in this repository

- `app/src/main/assets/js/` — **all five engine modules, verified byte-exact against the release** (git blob SHA match):
  - `storage.js` — the persistence layer with **both P0 fixes** (diagnostic/study separation, canonical subject IDs, one-time legacy migration)
  - `exam_engine.js` (official 30E/30Q/40R scoring), `daily_study_engine.js`, `speed_drill_engine.js`, `study_material_engine.js`
  - `test_data.js` is a **documented placeholder** (see below)
- `app/src/main/assets/manifest.json`, `sw.js` — PWA manifest + service worker (V5.1.0, 62-file runtime cache list)
- `app/src/main/assets/icons/icon.svg` — vector icon source
- `app/src/main/java/com/buddyapps/jkbankprep/` — the native shell (reconstructed from dex evidence; the delivered APK keeps the original `classes.dex` byte-for-byte)
- `tools/build-without-gradle.sh` — **verified** no-Gradle build path (aapt2 + ecj + d8 + zipalign + apksigner)
- `tools/complete-repo-from-zip.sh` — **one command** restores every not-committed file from the release ZIP
- `gradle/`, `*.gradle`, `gradle.properties`, `proguard-rules.pro` — standard Gradle project files
- `tests/` — 33-assertion Node unit suite + browser E2E drivers + the 30-assertion dashboard state script
- `docs/` — the full V5.1.0 release documentation set

## Not in this repository (and the one-command restore)

The repository was populated through a file-transfer path with a hard size limit, so the **largest content files and binaries are not committed**. They are all inside the release ZIP, byte-identical, with SHA-256 per file in `docs/MANIFEST.sha256`:

| Path | Size | Why not committed |
|---|---|---|
| `app/src/main/assets/js/app.js` | 247 KB | app controller (dashboard state machine, exam UI, all views) — too large for the transfer path |
| `app/src/main/assets/js/test_data.js` | 1.44 MB | question bank (1,530 questions) — too large; a warning placeholder is committed instead |
| `app/src/main/assets/index.html` | 102 KB | app shell | 
| `app/src/main/assets/css/styles.css` | 80 KB | V5.1.0 design system |
| `app/src/main/assets/data/**` (49 files) | ~2.3 MB | content library: 42 study chapters, textbook, lessons, curriculum, formula book, plans, YouTube resources |
| `app/src/main/assets/icons/icon-192.png`, `icon-512.png` | 8/92 KB | binary PNGs |
| `app/src/main/res/mipmap/ic_launcher.png` | 6 KB | binary PNG |

**Restore them all with one command** (needs the release ZIP, delivered with the APK):

```bash
bash tools/complete-repo-from-zip.sh /path/to/JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip
sha256sum -c docs/MANIFEST.sha256   # verifies every file byte-for-byte
```

## Build

Two paths, both documented in `docs/BUILD_FROM_SOURCE.md`:

```bash
# A. Standard Gradle (Android Studio / CI) — requires the ZIP-restore step first
./gradlew assembleRelease

# B. No-Gradle (the path that produced this release in a constrained environment)
bash tools/build-without-gradle.sh [keystore] [password-file]
```

## Run the web app directly

After the ZIP-restore step above:

```bash
cd app/src/main/assets
python3 -m http.server 8080
# open http://localhost:8080/index.html
```

## V5.1.0 — what changed (summary)

- **P0 #1 fixed**: diagnostic submissions no longer count as normal study — a diagnostic-only student sees state B ("Diagnostic complete"), not "active learner" (write-time separation + read-time state machine + one-time idempotent legacy migration).
- **P0 #2 fixed**: one canonical subject-ID system; mastery stats, rings and library rows read real attempts (legacy data safely migrated, history preserved).
- **Dashboard redesigned** into a guided study control centre with five verified student states (A new → B post-diagnostic → C active → D mock phase → E revision), one dominant action per state, honest empty states — every number on screen comes from real stored data.
- Exam interruption recovery (position + answers + wall-clock timer survive restarts), honest streaks, mistake bank with spaced revision, calm revision copy.

Full defect register (15 defects, all P0/P1 closed) and decision records live in `docs/`.

## Verification evidence

- Dashboard E2E through the real student UI: **30/30 PASS** (five states, dark mode, 360 px — `docs/DASHBOARD_STATE_TEST_REPORT.md`)
- Storage/migration unit suite: **33/33 PASS** (`tests/`)
- `apksigner verify`: PASS (v2+v3) · `aapt2` identity: 5.1.0 / versionCode 64 · APK assets byte-identical to source
- Engine modules in this repo: **git blob SHAs verified identical** to the release archive (`docs/MANIFEST.sha256`)
- Honest final score: **87/100** (`docs/TEN_LOOP_EXECUTION_SUMMARY.md`; gap to 90+ explained in `docs/KNOWN_LIMITATIONS.md`)

## Documentation index

| Doc | Contents |
|---|---|
| `docs/FINAL_RELEASE_AUDIT_REPORT.md` | Full release audit |
| `docs/DEFECT_REGISTER.md` | 15 defects, evidence and closure |
| `docs/DASHBOARD_DESIGN_DECISIONS.md` | Three dashboard concepts, decision record |
| `docs/DASHBOARD_STATE_TEST_REPORT.md` | Five-state E2E evidence |
| `docs/DATA_MIGRATION_TEST_REPORT.md` | Legacy storage migration tests |
| `docs/FUNCTIONAL_TEST_REPORT.md` | Functional matrix |
| `docs/ANDROID_SECURITY_REPORT.md` | Security audit (no findings above Info) |
| `docs/ANDROID_COMPATIBILITY_REPORT.md` | Device/API compatibility |
| `docs/INSTALLATION_GUIDE.md` | How to install the APK (incl. backup-restore for upgraders) |
| `docs/BUILD_FROM_SOURCE.md` | Both build paths |
| `docs/KNOWN_LIMITATIONS.md` | Honest limitations (e.g. no physical-device test) |
| `docs/TEN_LOOP_EXECUTION_SUMMARY.md` | Execution log, loop by loop |
| `docs/SCORE_HISTORY.csv` | Scorecard history |
| `docs/MANIFEST.sha256` | SHA-256 of every file in the release archive |
