# V6.0.0 — Personal Teacher Edition (Release Notes)

Upgraded from V5.1.0 → **V6.0.0** (versionCode 65, versionName 6.0.0), built
from the original app shell with all four upgrade phases implemented and
verified. Full details in `JK_BANK_V6_0_0_RELEASE_REPORT.pdf` (in the source
delivery zip).

## What's new
- **60-topic canonical syllabus** (`js/topic_map.js`): all 48 messy legacy
  labels map deterministically into one clean ladder (14 English + 22 Quant +
  20 Reasoning + 4 exam skills). Every legacy question classifies; 0 unmapped.
- **Lazy question bank** (`js/data_loader.js` + 23 chunks): first paint no
  longer waits for 1.4 MB of questions.
- **Versioned migration** (`js/migration.js`): additive only, bounded snapshot
  backup, legacy `jkb_` data never touched. Verified by a dedicated
  legacy-upgrade test (15/15).
- **Teacher engine** (`js/teacher.js`): admission test (1 Q per topic, 42
  topics), Today screen (new default home), 4-step mastery gates, topic-level
  weak detection (accuracy < 60% after 5+ attempts), honest readiness score
  with visible weights, streaks, error-type tagging ("Why did you miss
  this?"), adaptive difficulty.
- **710 new questions with provable keys**: computed by seeded templates,
  each carries `__check()` re-deriving the answer on device
  (Settings → Re-check generated answer keys: **710 verified, 0 failed**),
  including step-by-step solutions. Legacy 1,560 keys untouched
  (byte-identical round trip). Total bank: **2,270 questions**.
- **Vocabulary trainer** (`js/vocab_trainer.js` + 165 words with Hindi
  glosses; 6 words/day + 10-question quiz).
- **5-tab navigation** (Today / Practice / Tests / Progress / Study) + Hindi
  help toggle in Settings.

## Verification (all against the SHIPPED APK assets, 390x844 headless)
- Functional E2E: **36/36** (`evidence-v6/v6-e2e.log`)
- Legacy-upgrade test: **15/15** (`evidence-v6/v6-upgrade.log`)
- Answer-key proof: **710/710** verified on device
- Visual inspection: **6/6** screenshots pass

## Signing
New documented keystore (previous rebuild key was lost with a build sandbox).
Installing over any earlier build requires one uninstall; use the in-app
Backup & Restore (export before, import after). Keystore + password live in
`signing/` in the delivery package — **never push to GitHub**.

## Full sources
Everything (app + all 23 bank chunks + 3 generated banks + build/verify
tools + tests) is in `JK_BANK_V6_0_0_COMPLETE_SOURCE_PROJECT.zip`
(SHA-256 starts `cef420283ec9e295`). Small core modules are committed under
`v6-modules/`; large data files stay in the zip.

## APK
`JK_BANK_CLERK_PREPARATION_V6_0_0.apk` (5.2 MB, signed v2+v3)
SHA-256: `193bf6b7027c9968be80bd0639598a76983d4614e9ca1a1d57da18cecf9cf15e`
