# FINAL RELEASE AUDIT REPORT
## J&K Bank Clerk Preparation — V5.1.0 (Guided Study Edition)

Release date: 2026-12-03 · Prepared by: Chief Engineering Manager (V5.1.0 release mission)

---

## 1. Executive summary

This release took the actual uploaded V5.1.0-named APK (internally versioned 5.1.0/64 but containing the V5.0.0-generation code with its two reported P0 defects), repaired every verified defect, redesigned the dashboard into a state-driven guided study experience, preserved the original native shell byte-for-byte, and delivered a rebuilt, signed and verified APK with a complete, reproducible source project.

**Both original P0 defects are fixed and independently re-verified through the real student interface.** The release is installable-format-valid (v2+v3 signed, zipaligned, manifest-verified) but **has not been launched on a physical Android device** — that specific check is NOT TESTED and disclosed as such.

### Deliverables (SHA-256 recorded in sidecar files and MANIFEST)

| File | SHA-256 |
|---|---|
| `JK_BANK_CLERK_PREPARATION_V5_1_0.apk` | `c8f27cf0cb009cf2901352c31cb980dbd57bccccdb8228e76f0d07b4aa96621d` |
| `JK_BANK_V5_1_0_COMPLETE_SOURCE_PROJECT.zip` | see `…zip.sha256` (generated at packaging) |

---

## 2. Baseline verification (Part 1 of the mission)

**Inputs located and hashed:**

| File | Size | SHA-256 |
|---|---|---|
| `JK_BANK_CLERK_PREPARATION_V5_1_0.apk` | 4,519,227 B | `39bb59fd74701fee9c4d64c16c9ca4a37526bf1c6e2999b3d80a29332d964c57` |
| `JK_BANK_V5.0.0_SOURCE_PROJECT (1).zip` | 1,240,375 B | `4e862e0285348614a141c78e7b44666deebaaad763948ee20d9be87ddfe183b2` |
| `JK_Bank_Clerk_Final_UIUX_Audit_Report.docx` | — | **NOT SUPPLIED** (not present in the upload directory; its claims could not be compared — all verification below was done against the actual files) |

**APK identity (aapt2, authoritative):** package `net.buddyapps.jkbankprep.v2` · versionName **5.1.0** · versionCode **64** · minSdk 26 · targetSdk 36 · compileSdk 36 · label "J&K Bank Clerk Prep" · single exported activity `com.buddyapps.jkbankprep.MainActivity` · **zero permissions** · `allowBackup=false` · original signature v2+v3, one signer, cert SHA-256 `1214f4ec95a23b7076177f7720c04eefa94ba1a34872681903f66dfbb1eb03bb`.

**Claimed baseline vs verified facts:**

| Reported claim | Verified reality |
|---|---|
| Version 5.0.0 / versionCode 63 | APK is already 5.1.0 / 64 (the delivered release target) |
| Reported score 92/100 | **Not reproducible**: state B unreachable, mastery rings dead, exam resume broken (P0s) |
| 19/19 scenario assertions | No test evidence in the supplied materials; this release re-ran everything from scratch |
| Source ZIP = complete project | ZIP contains only the 63-file web bundle (internal label V4.4.0) — no Gradle project, no native sources, no wrapper |

**Architecture identified:** offline-first WebView/PWA hybrid — `MainActivity` → `file:///android_asset/index.html`, JavaScript + DOM storage on, external links via `ACTION_VIEW`, `AppNative` JavaScript bridge (reminders, openExternal), no network access of any kind. The APK is the *newer* baseline (its `styles.css`/`index.html` carry V5.1.0 polish vs the ZIP's V4.4.0), so the APK's assets were used as the working base.

Untouched copies of both inputs are preserved in `upload/` (never modified).

---

## 3. Defect repair (Part 3)

15 defects registered with file/line evidence (DEFECT_REGISTER.md). Highlights:

- **P0 #1 (dashboard diagnostic state)** — fixed at write time (diagnostic answers → `profile.diagnosticStats`, `diagnostic_finished` activity), at read time (state machine separates diagnostic days using exam-history evidence), and for legacy data (one-time idempotent migration). Independently reproduced as resolved: a diagnostic-only student now shows state B, `totalAttempted` stays 0, and the state survives restart (E2E, real UI).
- **P0 #2 (subject mastery mismatch)** — canonical subject ID layer + migration; mastery rings and library rows now show real attempts (E2E-verified with practice data).
- **P1s:** streak no longer fabricated by app-open; exam resume fully restored (position, answers, wall-clock timer); exam-in-progress dashboard card.
- **P2/P3s:** mock-count tile, backup size, merge-import dedup, natural mock ordering (caught by VLM review), stale version strings, hero ownership conflict, KEYS duplication.

All P0/P1 defects closed; no open high-severity defects.

---

## 4. Dashboard redesign (Part 4)

Full decision record in DASHBOARD_DESIGN_DECISIONS.md. Summary:

- Three concepts designed and evaluated (Guided Study / Readiness Command Centre / Minimal Workspace); **Concept A selected** on beginner-clarity, honesty and small-screen criteria; B's mock-readiness elements included behind real-evidence gates.
- Implemented: one dominant action per state, five state cards (diagnostic rationale / diagnostic result with weakest-subject recommendation / today's 3-step mission / mock readiness with next-mock / calm revision triage), honest empty state for new students, progress zone with real data, collapsed tools and exam pattern.
- State machine corrected with evidence gating (priority A<B<C<D<E; E/D require study or mock evidence so a weak diagnostic never alarms a beginner).
- Acceptance test from PART 4.6: all five questions answerable within seconds — verified per state (E2E + VLM screenshot review).

---

## 5. App-wide review and learning experience (Parts 5-7)

- Exam experience: timer + position persistence fixed and verified; pacing HUD unchanged (already data-driven); negative marking and official scoring untouched; submit modal verified.
- Practice/revision: solution cards, mistake bank, priority practice, SRS verified with real activity; mistakes clearable through real UI (verified).
- Backup/restore/reset: envelope slimmed, legacy formats still import, merge dedups, corrupt files rejected (unit-tested).
- Offline: all content is bundled (no runtime network dependency by design — no INTERNET permission exists to violate).

---

## 6. Android engineering (Part 8)

- **Delivered APK:** original native shell preserved byte-for-byte (dex, manifest, arsc, icon — `cmp` verified identical) with the updated 63 web assets (diff-verified identical to the tested bundle). Rebuilt → zipaligned (verified) → signed v2+v3 with a new RSA-2048 key (apksigner verify PASS; certificate details in ANDROID_SECURITY_REPORT.md).
- **Reconstructed source project:** complete Gradle project (AGP 8.5.2 / Gradle 8.7 conventions) with MainActivity/JsBridge/AlarmReceiver reconstructed from dex evidence — every file has a real purpose; no empty placeholders. The class list of the reconstruction matches the original dex (including `MainActivity$1`).
- **Reproducibility proof:** `tools/build-without-gradle.sh` compiles the real Java (ecj), dexes (d8), packages, aligns and signs a valid APK from these sources in this environment — **executed successfully** (the Gradle path itself is NOT TESTED here, disclosed).
- Signing policy honoured: original key unavailable and not fabricated; new key delivered separately outside the source ZIP with its password; update-vs-coexist behaviour documented.

---

## 7. Test evidence summary (Parts 11-12)

| Suite | Result |
|---|---|
| Storage/migration unit tests (Node, 8 suites) | **33/33 PASS** |
| Dashboard state E2E (real UI, browser, states A-E + persistence + dark + 360 px) | **30/30 PASS** |
| Exam resume/interruption tests | PASS (timer 19:53 restored, exact question) |
| APK packaging (integrity, zipalign, apksigner v2+v3, aapt2 identity, content diffs) | ALL PASS |
| Reconstructed project no-Gradle build | PASS (signed APK produced) |
| VLM screenshot review (6 screenshots) | PASS (one real defect found and fixed) |

**QA challenge (Part 12) answers:** dashboard wrong state — no (E2E all states, restart persistence); student loses progress — no (migration is additive; unit-tested); diagnostic counted as practice — no (write-time + migration + E2E); subject chart wrong data — no (canonical mapping E2E-verified); timer reset — no (verified restored); update breaks old data — no (V5.0.0-shaped data migration tested 33/33); offline failure — not applicable by architecture (no network use at all); APK crash on launch — **NOT TESTED (no device)**; build again from ZIP — YES via the verified no-Gradle path (Gradle path not tested); test passing while journey fails — mitigated by driving the real UI end-to-end rather than seeding storage.

**Release-blocking check:** both original defects independently reproduced as resolved. **Release condition met** with the disclosed NOT TESTED items (no physical device).

---

## 8. Scorecard (fixed 100-point scale)

| Category | Weight | Score |
|---|---|---|
| Visual design and consistency | 15 | 13 |
| Information architecture and navigation | 15 | 13 |
| Dashboard and personalisation | 15 | 14 |
| Learning and study experience | 10 | 8 |
| Examination interface and pacing | 10 | 9 |
| Review, analytics and data accuracy | 10 | 10 |
| Progress visualisation and adaptive practice | 10 | 9 |
| Accessibility and responsiveness | 5 | 4 |
| Android reliability and security | 5 | 3 (no device testing) |
| Build reproducibility and documentation | 5 | 4 (Gradle path untested) |
| **Total** | 100 | **87** |

Per-loop progression in SCORE_HISTORY.csv (66 → 87). The target of 90+ was not claimed because the evidence does not yet support it (device testing, Gradle verification, whole-app visual pass outstanding).

---

## 9. Release decision

**RELEASED as V5.1.0 (versionCode 64)** with the following accepted, disclosed limitations: physical-device launch NOT TESTED; Gradle build path NOT TESTED (no-Gradle path verified); new signing key requires uninstall-then-restore for upgraders; scope items listed in KNOWN_LIMITATIONS.md.
