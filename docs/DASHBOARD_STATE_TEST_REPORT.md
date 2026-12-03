# DASHBOARD STATE TEST REPORT — V5.1.0

**Method:** every state was triggered through the real student interface in a real browser (Chromium, 393×852 viewport) — onboarding clicks, real exam question clicks, real practice flows, real Remove-button clicks in the Mistakes Notebook. Storage was never seeded to fake a state; localStorage was inspected only to *assert* outcomes. Full driver: `scripts/e2e_dashboard_states.sh` + `scripts/e2e/*.js`.

**Environment:** python http.server on localhost:8899, service worker active (PWA mode), viewport 393×852, then 360×780 and dark-mode variants.

## Result: 30/30 assertions passed

### State A — brand-new student
| # | Assertion | Result |
|---|-----------|--------|
| A1 | Hero phase shows "Welcome · New student" | PASS |
| A2 | State zone explains the diagnostic-first rationale | PASS |
| A3 | Zero-stat tiles replaced by the useful empty state (no fabricated numbers) | PASS |
| A4 | Progress zone shows "Your progress will live here" explanation | PASS |
| A5 | Storage clean: attempted=0, no activity log entries | PASS |
| A6 | Onboarding overlay shown on first launch | PASS |

### Onboarding → diagnostic (real clicks)
| # | Assertion | Result |
|---|-----------|--------|
| O1 | ob-next-1 → ob-next-2 → ob-start-diagnostic starts the mini-diagnostic | PASS |
| O2 | All 30 questions answered via real option clicks | PASS |
| O3 | Submit modal → results screen renders | PASS |

### State B — diagnostic completed, no normal study (the P0 #1 scenario)
| # | Assertion | Result |
|---|-----------|--------|
| B1 | Hero phase = "Diagnostic complete · baseline set" — **NOT** misclassified as active learner | PASS |
| B2 | Diagnostic result card with per-subject bars renders | PASS |
| B3 | Strongest + weakest subjects identified and labelled | PASS |
| B4 | `profile.totalAttempted` stays 0 | PASS |
| B5 | `profile.diagnosticStats` recorded separately | PASS |
| B6 | Activity logged as `diagnostic_finished`, zero `questions_answered` contamination | PASS |
| B7 | State B survives a full app restart (reload) | PASS |

### State C — active student
| # | Assertion | Result |
|---|-----------|--------|
| C1 | 6 practice questions answered through the practice UI | PASS |
| C2 | Hero phase = "Studying · Day 1" | PASS |
| C3 | "Today's mission — three small steps" card renders | PASS |
| C4 | `profile.totalAttempted` counts the real practice attempts (6) | PASS |
| C5 | Stat tile shows the real attempted count | PASS |
| C6 | `subjectStats` keyed canonically (P0 #2 fixed — mastery visible) | PASS |
| C7 | Today's checklist ribbon visible in state C | PASS |

### State D — mock-test phase
| # | Assertion | Result |
|---|-----------|--------|
| D1 | Mock started from the real test-centre card, submitted through the real modal | PASS |
| D2 | Hero phase = "Mock phase · exam conditioning" | PASS |
| D3 | Stat tile counts full mocks only (diagnostics/sectionals excluded) | PASS |
| D4 | Mock readiness card with next-mock recommendation renders | PASS |

### State E — revision required
| # | Assertion | Result |
|---|-----------|--------|
| E1 | ≥10 unresolved mistakes created through real practice answers | PASS |
| E2 | Hero phase = "Revision due · steady work fixes this" | PASS |
| E3 | State zone uses calm, non-alarming language | PASS |

### Visual & device variants
| # | Assertion | Result |
|---|-----------|--------|
| V1 | Dark mode renders correctly | PASS (screenshot + 87% dark-pixel check) |
| V2 | 360×780 layout captured, no overflow regressions | PASS |

## Persistence & interruption tests
- **Exam resume (was broken):** mid-exam reload → timer restored to real remaining time (19:53, not 20:00), question position and answers preserved, "Exam in progress · ~60 min left" card shown, Resume button restores the exact state. Screenshots: `evidence/exam-resume-*.png`.
- **Mistake clearing via real UI:** Remove buttons in the Mistakes Notebook clicked one by one; bank drains to 0; dashboard state transitions correctly.

## Independent visual verification (VLM)
Screenshots for states A/B/C/D/E and dark mode were reviewed by a vision model, confirming: hero headline + primary button render correctly in every state, state cards show the expected content (diagnostic bars, mission list, mock readiness, revision queue), no overlapping or broken UI. The VLM review caught one real defect ("Next: Mock 10" ordering) which was fixed and re-verified.

## Evidence
- Screenshot set: `download/evidence/` (15 files)
- Raw assertion log: `download/evidence/state-test.log`
- Drivers: `scripts/e2e_dashboard_states.sh`, `scripts/e2e/*.js`

## Not tested (disclosed)
- On a physical Android device/WebView (no device/emulator available in this environment). The identical web bundle is what the APK serves; browser testing is the closest available proxy.
- TalkBack screen-reader output (DOM-level aria labels and `announce()` calls are in place and focus order was checked via keyboard focus-visible styles).
