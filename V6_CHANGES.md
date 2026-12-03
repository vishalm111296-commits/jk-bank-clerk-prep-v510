# V6.0.0 — Personal Teacher Edition (Changelog)

Upgraded from V5.1.0 → V6.0.0 (versionCode 65). Full details in the release
report shipped with the source zip (`JK_BANK_V6_0_0_RELEASE_REPORT.docx`).

## What's new
- **60-topic canonical syllabus** (`js/topic_map.js`): all 48 messy legacy labels
  now map deterministically to one clean ladder (14 English + 22 Quant + 20
  Reasoning + 4 exam skills). Every legacy question classifies; 0 unmapped.
- **Lazy question bank** (`js/data_loader.js` + 23 chunks): first paint no longer
  waits for 1.4 MB of questions.
- **Versioned migration** (`js/migration.js`): additive only, snapshot backup,
  legacy `jkb_` data never touched.
- **Teacher engine** (`js/teacher.js`): admission test (1 Q/topic), Today screen,
  4-step mastery gates, topic-level weak detection (accuracy < 60% after 5+),
  honest readiness score, streaks, error-type tagging, adaptive difficulty.
- **710 new questions with provable keys**: computed by seeded templates, each
  carries `__check()` re-deriving the answer on device
  (Settings → Re-check generated answer keys: 710 verified, 0 failed).
  Legacy 1,560 keys untouched (byte-identical round trip).
- **Vocabulary trainer** (`js/vocab_trainer.js` + 174 words with Hindi glosses).
- **Step-by-step solutions** for all generated questions.

## Verification (against the shipped APK assets)
- Functional E2E: **34/34** (`evidence/v6-e2e.log`)
- Legacy-upgrade test: **16/16** (`evidence/v6-upgrade.log`)
- Build data validation: all 2,270 questions (5 options, key in A–E, unique ids)
- Visual checks: 3/3

## Not in this repo (size limits)
Large data files (`gen_bank_*.js`, `banks/*.js` chunks, zip, APK) live in
`JK_BANK_V6_0_0_COMPLETE_SOURCE_PROJECT.zip` — restore with
`tools/complete-repo-from-zip.sh`.
