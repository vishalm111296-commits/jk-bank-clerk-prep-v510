# DATA MIGRATION TEST REPORT — V5.1.0

## Migration design

`StorageManager.getProfile()` runs a **one-time, idempotent** migration (stamped into `profile.migration.v = '5.1.0'`) on first read after update. It:

1. **Normalizes `subjectStats` keys** to canonical IDs (`english` / `quantitative` / `reasoning`), merging duplicate keys by summing attempted/correct (the same question is never counted twice).
2. **Separates diagnostic attempts from normal-study totals** using exam history as evidence: for every `mini_diagnostic`/`diagnostic` record, the number of recorded responses is subtracted from `totalAttempted`, `totalCorrect` from the record's `totalCorrect`, and per-section attempted/correct from the matching canonical `subjectStats` bucket (floored at 0). The separated values are preserved as `profile.diagnosticStats` (with per-section breakdown) — no data destroyed.
3. **Removes legacy `mini_diagnostic` mistakes** from the Mistake Bank (unambiguous bank — never used for practice). `diagnostic`-bank mistakes are deliberately left in place because untimed practice draws from that bank and those entries cannot be distinguished retroactively.
4. **Recomputes the streak** from the genuine activity log, excluding diagnostic-only days (a day whose `questions_answered`/`exam_finished` events coincide with a diagnostic completion date counts only if the profile also carries non-diagnostic attempts).
5. Stamps `profile.migration` and persists exactly once.

Fresh installs write the migration stamp immediately; repeated reads never re-run it.

## Unit test results (Node, in-memory localStorage): 33/33 PASS

| Suite | Coverage | Result |
|---|---|---|
| T1 Fresh profile | pure read, no streak fabrication, migration stamped once | 4/4 |
| T2 canonicalSubject | all bank section names, short aliases, unknown, null | 6/6 |
| T3 Legacy diagnostic contamination | V5.0.0-shaped data (30 diag attempts, 18 correct, full-name subject keys, legacy activity) → totals separated 30→0 / 18→0, diagnosticStats preserved, subjectStats normalized+zeroed, streak 0, idempotent on re-read | 9/9 |
| T4 New diagnostic path | writes diagnosticStats only; no `questions_answered` activity | 5/5 |
| T5 Normal practice path | totals, canonical subjectStats, activity, streak advancement intact | 4/4 |
| T6 Backup export | schema 5.1.0, no duplicate top-level payload | 2/2 |
| T7 Merge import | id-deduplicated merge (no duplicate history) | 1/1 |
| T8 Legacy/corrupt backups | old spread-format backup still validates; corrupt JSON rejected | 2/2 |

## Migration edge cases considered

- **Student did diagnostic + practice:** post-subtraction `totalAttempted` = practice count only; ambiguous legacy activity days still count toward streak because `hasNormalAttempts` is true.
- **Student did diagnostic twice:** both records' responses are subtracted (matching what V5.0.0 added).
- **Summarized (pruned) diagnostic records:** retain `responses` and `totalCorrect`, so subtraction still works; only per-question content is pruned.
- **No history but contaminated profile:** impossible in practice (V5.0.0 always wrote history before updating the profile); if it happens, subtraction is zero and the profile is left intact.
- **Re-running the app:** the stamp makes re-migration a no-op (verified by the idempotency assertion).
- **Backup/restore round trip:** restore (`replace` mode) writes the migrated profile as-is; validation accepts both V5.0.0 spread-format backups and V5.1.0 envelopes.

## Verified guarantees

- No student progress is erased: diagnostic evidence is *moved*, not deleted.
- No double counting after migration: duplicate subject keys merge; the same question's diagnostic attempt is counted once in `diagnosticStats`, never in `subjectStats`.
- Existing bookmarks, mistakes (non-diagnostic), planner, lessons, SRS, drills and settings are untouched by the migration.

## Not tested (disclosed)

- Restore-after-reinstall on a physical device (requires device; the import path is covered by unit tests T7/T8 instead).
