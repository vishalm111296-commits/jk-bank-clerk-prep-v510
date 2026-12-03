# DASHBOARD DESIGN DECISIONS — V5.1.0

## 1. Why the V5.0.0 dashboard was weak (evidence from the shipped code)

The shipped dashboard (index.html `view-dashboard`) was a **content library with a hero**, not a study control centre:

1. **No single next action.** The hero had one primary + two secondary buttons, followed immediately by a heatmap, mastery rings, 4 stat tiles, 3 library rows, a completion line, 5 utility cards and an exam-pattern table — 15+ interactive elements competing before the fold on a 393 px screen.
2. **Zeros for new students.** A brand-new student saw Accuracy 0%, Attempted 0, Mocks 0, Streak "1 Day" (fabricated — D-04), empty heatmap, three "insufficient data" rings and "0%" library bars. Nothing explained what to do.
3. **Broken mastery feedback.** The rings could never fill regardless of studying (D-02) — the dashboard *looked* data-driven but silently showed nothing.
4. **Post-diagnostic students were misrouted.** The state machine could never reach state B (D-01), so the diagnostic result summary was never shown on the dashboard.
5. **Noise in prime space.** A static eligibility line, a full exam-pattern table and 5 utility cards occupied the first screens even for a day-one beginner.
6. **Dead exam resume.** "Continue where you left off: exam" rendered a frozen exam screen (D-05).

## 2. Three design directions explored

### Concept A — Guided Study Dashboard *(selected)*
> Tell the student exactly what to do next, then get out of the way.

- Greeting + one situational sentence
- **One dominant primary action** (full-width, 52 px)
- State-conditional guidance card (diagnostic summary / today's mission / mock readiness / revision triage)
- Real progress zone with useful empty state
- Library, tools and exam pattern demoted below / collapsed

### Concept B — Exam Readiness Command Centre
- Readiness score dial, stage tracker, milestone list, mock countdown

**Rejected** because an honest readiness score needs months of evidence; for beginners it is either fabricated (violates the no-fake-progress principle) or "insufficient data" everywhere. Selected elements (mock-readiness card, next-mock recommendation) were absorbed into A **behind evidence gates** — they only render when real mocks exist.

### Concept C — Minimal Learning Workspace
- Just the next action and continue-last-lesson; everything else a tap away.

**Rejected** because beginners specifically need *visible progress and weak-area guidance* for motivation ("my weak areas are shrinking"); hiding progress would undercut the core product promise.

## 3. Selected direction: Concept A (with B's gated elements)

Decision criteria:

| Criterion | A | B | C |
|---|---|---|---|
| Beginner clarity | ★★★ | ★★ (needs data) | ★★★ |
| Decisions required per screen | 1 | 3-4 | 1 |
| Motivation without manipulation | ★★★ honest | ★ fabricated-risk | ★★ |
| 360-412 px usability | ★★★ | ★★ | ★★★ |
| Compatibility with real data model | ★★★ | ★ (needs score) | ★★★ |
| Never shows fake progress | ✓ | ✗ | ✓ |

## 4. Information architecture (as implemented)

```
Dashboard (state-driven)
├── 1. Hero — greeting, phase badge, one dominant action, ≤2 quiet secondary
│      + exam-in-progress resume card (real remaining time) — NEW
│      + today's checklist ribbon (state C only)
├── 2. State zone — one card, rendered per state A-E:
│      A: "Why the diagnostic first?" (3-step rationale + explore library)
│      B: diagnostic result: per-subject bars, strongest/focus-first badges,
│         recommended first lesson (weakest subject's first uncompleted chapter)
│      C: Today's mission — 3 steps (lesson, weak-subject practice, clear mistakes)
│      D: mock readiness — last mock summary, next unattempted mock, 3-step cycle
│      E: revision triage — unresolved count, due topics, calm framing
├── 3. Progress zone — stat row (accuracy/attempted/mocks/streak) + heatmap +
│      mastery rings; in state A replaced by a "your progress will live here"
│      empty state (no zeros wall)
├── 4. Library — 3 subject rows with real mastery percentages
└── 5. Collapsed <details>: study tools, exam pattern & eligibility
```

## 5. State machine (corrected)

Inputs (all real, no fabrication):
- `attempted` = `profile.totalAttempted` (normal study only — diagnostics separated)
- `studyActiveDays` = activity days with genuine study (diagnostic-only days excluded, using diagnostic completion dates from exam history as evidence)
- `mocks` = exam history records with `testKey` `mock_*`
- `unresolvedMistakes`, `dueRevisions`

Priority: **A < B < C < D < E**, where
- **B** requires diagnostic done AND no normal study AND no mocks
- **E** and **D** require study or mock evidence (a weak diagnostic alone can never alarm a beginner)
- **E > D** deliberately: after a mock with many wrong answers, clearing mistakes is the next best action (this also matches the D card's own advice)

## 6. Design rules enforced

1. One dominant primary action per state — full-width `btn-lg`, 52 px touch target.
2. Every number is computed from stored student data; new students see an empty state, not zeros.
3. No fabricated streak/percentage (D-04 fix; default profile streak is 0, displayed as "—" only when tiles exist).
4. Secondary info is collapsed (`<details>`) — nothing removed, only de-prioritised.
5. Calm, process-focused copy ("steady work fixes this", "normal part of learning, not a setback") — never alarming.
6. CSS design tokens for all new components; dark mode works automatically via existing variables; `prefers-reduced-motion` respected.
7. Touch targets ≥ 44 px; focus-visible rings; `announce()` for screen readers on state changes.

## 7. Acceptance test (PART 4.6)

| Question | Where the dashboard answers it | Verified |
|---|---|---|
| Where am I in my preparation? | Phase badge + state card | ✅ E2E |
| What should I do next? | Dominant hero action | ✅ E2E |
| Which subject needs attention? | B-card bars / C-card weak-subject step / mastery rings | ✅ E2E + VLM |
| How do I continue my last session? | Resume card / "Continue today's lesson" | ✅ E2E |
| Where is my progress? | Progress zone (heatmap, mastery, stats) | ✅ E2E |
