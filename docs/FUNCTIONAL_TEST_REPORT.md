# FUNCTIONAL TEST REPORT — V5.1.0

All tests below were executed for real in this release cycle (not inherited claims).

## 1. Unit tests (Node, in-memory localStorage) — `scripts/test_loop2_storage.js`

**Result: 33/33 PASS.** Covers: fresh-profile purity, canonical subject mapping, legacy V5.0.0 diagnostic-contamination migration, new diagnostic write path, normal practice write path, streak logic, backup envelope, merge-import dedup, legacy/corrupt backup validation. Details in DATA_MIGRATION_TEST_REPORT.md.

## 2. End-to-end dashboard state tests (real browser, real UI) — `scripts/e2e_dashboard_states.sh`

**Result: 30/30 PASS** (final run after all fixes). Every state A-E triggered through actual user actions: onboarding wizard clicks → mini-diagnostic exam (30 real option clicks + submit modal) → practice view answers → real mock test → real Mistake-Notebook Remove clicks. Details in DASHBOARD_STATE_TEST_REPORT.md.

## 3. Exam engine regression

| Test | Result |
|---|---|
| Mini-diagnostic start → answer → submit → results screen | PASS (real UI) |
| Full mock start (test-centre card) → answer → submit → results | PASS (real UI) |
| Sectional timing config loads; timer counts down | PASS (19:57 → 19:53 observed) |
| Exam resume after interruption: position, answers, timer all restored | PASS (was broken in V5.0.0 — D-05/D-06) |
| Negative marking / official scoring untouched | PASS (code path unchanged; results computed) |
| Submit modal answered/marked/unanswered counts | PASS (modal rendered with real counts) |

## 4. Practice & revision flows

| Test | Result |
|---|---|
| Untimed practice: filter → select → check → solution card → next | PASS (6 questions driven via real UI) |
| Wrong answers auto-log to Mistakes Notebook | PASS (bank grew to 32 via real wrong answers) |
| Mistake removal via real Remove buttons | PASS (bank drained to 0, state transitions correct) |
| Smart/priority practice launch | PASS (button wired; pool built from real history) |
| SRS recordQuestionSRS on practice and exam paths | PASS (storage verified) |

## 5. Analytics & progress

| Test | Result |
|---|---|
| Activity heatmap renders from real day-log only | PASS (screenshot evidence) |
| Mastery rings show real canonical-keyed data | PASS (MAPPED assertion) |
| Stat tiles: accuracy/attempted/mocks-only/streak | PASS (E2E assertions) |
| Dashboard "next best action" per state | PASS (E2E assertions) |

## 6. Backup / restore / reset

| Test | Result |
|---|---|
| exportAllData: valid envelope, schema 5.1.0, half the size | PASS (unit) |
| importAllData replace mode | PASS (unit) |
| importAllData merge mode without duplicates | PASS (unit) |
| Corrupt JSON rejected with readable error | PASS (unit) |
| Legacy V5.0.0 backup format still imports | PASS (unit) |

## 7. Visual verification (VLM-assisted)

15 screenshots across states A-E, dark mode, 360 px, exam resume, onboarding and results were checked. Findings: all states render their headline, primary action and state card correctly; one real defect found (mock ordering "Mock 10" before "Mock 2") — fixed and re-verified. Dark mode renders (87% dark-pixel check). No blank or clipped screenshots (programmatic content check).

## 8. Android packaging

| Test | Result |
|---|---|
| Original APK zip integrity (`unzip -t`) | PASS |
| Rebuilt APK zipalign verification | PASS |
| apksigner verify (v2+v3) | PASS |
| aapt2 badging identity (package/version/SDKs) | PASS |
| Rebuilt APK asset diff vs tested bundle | IDENTICAL |
| Native shell byte-identity vs baseline | IDENTICAL (dex, manifest, arsc, icon) |
| Reconstructed project no-Gradle build → signed APK | PASS |
| Reconstructed dex class list vs original | MATCHES (MainActivity, MainActivity$1, JsBridge, AlarmReceiver, R) |

## 9. Not tested (disclosed)

- Physical-device installation/launch (no device or emulator available) — NOT TESTED
- Gradle/AGP build path in this environment (no Gradle distribution; the no-Gradle path is fully proven and documented) — NOT TESTED
- TalkBack / screen-reader audio — NOT TESTED (aria labels and announce() present at DOM level)
