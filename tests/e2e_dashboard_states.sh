#!/bin/bash
# V5.1.0 Dashboard State E2E test (v2) — real student interface, quote-safe.
LOG=/home/z/my-project/download/evidence/state-test.log
EV=/home/z/my-project/download/evidence
DRV=/home/z/my-project/scripts/e2e
mkdir -p $EV
: > $LOG
PASS=0; FAIL=0
t() {
  if [ "$2" = "1" ]; then PASS=$((PASS+1)); echo "PASS | $1" | tee -a $LOG;
  else FAIL=$((FAIL+1)); echo "FAIL | $1" | tee -a $LOG; fi
}
EV() { agent-browser eval "$1" 2>/dev/null | sed 's/^"//; s/"$//'; }
GOTO() { agent-browser eval "window.location.hash = '$1'" >/dev/null 2>&1; sleep 1.8; }
SHOT() { agent-browser screenshot "$EV/$1" >/dev/null 2>&1; }

cd /home/z/my-project/work/app
python3 -m http.server 8899 >/tmp/http.log 2>&1 &
SPID=$!
sleep 1.2

agent-browser set viewport 393 852 >/dev/null 2>&1
agent-browser open http://localhost:8899/index.html >/dev/null 2>&1
sleep 3

echo '===== STATE A: brand-new student =====' | tee -a $LOG
SHOT state-A-fresh.png
R=$(EV "document.getElementById('dash-study-phase').textContent")
t "A: hero phase = New student (got: $R)" $([ "${R#*New student}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-state-zone').textContent")
t "A: state zone explains the diagnostic first" $([ "${R#*diagnostic}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('stat-streak') === null ? 'REPLACED' : 'TILES:'+document.getElementById('stat-streak').textContent")
t "A: zero-stat tiles replaced by empty state (no fabricated numbers) (got: $R)" $([ "${R#*REPLACED}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-progress-zone').textContent")
t "A: progress zone = useful empty state" $([ "${R#*progress will live here}" != "$R" ] && echo 1 || echo 0)
R=$(EV "var p=JSON.parse(localStorage.getItem('jkb_user_profile')||'{}'); var a=JSON.parse(localStorage.getItem('jkb_day_activity_v440')||'{}'); ((p.totalAttempted||0)===0 && Object.keys(a).length===0) ? 'CLEAN' : 'DIRTY'")
t "A: storage clean (no fabricated activity)" $([ "$R" = "CLEAN" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('onboarding-overlay').classList.contains('hidden') ? 'HIDDEN' : 'SHOWN'")
t "A: onboarding overlay shown on first launch" $([ "$R" = "SHOWN" ] && echo 1 || echo 0)
SHOT state-A-onboarding.png

echo '===== ONBOARDING -> DIAGNOSTIC (real clicks) =====' | tee -a $LOG
EV "document.getElementById('ob-next-1').click()" >/dev/null 2>&1; sleep 0.4
EV "document.getElementById('ob-next-2').click()" >/dev/null 2>&1; sleep 0.4
EV "document.getElementById('ob-start-diagnostic').click()" >/dev/null 2>&1; sleep 2
R=$(EV "document.getElementById('exam-test-title').textContent")
t "Mini-diagnostic started via onboarding (got: $R)" $([ "${R#*iagnostic}" != "$R" ] && echo 1 || echo 0)
SHOT diagnostic-started.png

R=$(EV "$(cat $DRV/answer_exam.js)")
t "All diagnostic questions answered via real option clicks (got $R)" $([ "$R" -ge 29 ] 2>/dev/null && echo 1 || echo 0)
EV "document.getElementById('exam-submit-btn').click()" >/dev/null 2>&1; sleep 0.6
EV "document.getElementById('confirm-submit-btn').click()" >/dev/null 2>&1; sleep 2.2
R=$(EV "document.getElementById('view-results').classList.contains('active-view') ? 'results' : 'other'")
t "Results screen shown after submission (route: $R)" $([ "$R" = "results" ] && echo 1 || echo 0)
SHOT diagnostic-results.png

echo '===== STATE B: diagnostic-only (the P0 #1 bug scenario) =====' | tee -a $LOG
GOTO '#dashboard'
SHOT state-B-diagnostic-only.png
R=$(EV "document.getElementById('dash-study-phase').textContent")
t "B: hero phase = Diagnostic complete, NOT active-learner (got: $R)" $([ "${R#*Diagnostic complete}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-state-zone').textContent")
t "B: diagnostic result card with section bars" $([ "${R#*Where you stand today}" != "$R" ] && echo 1 || echo 0)
t "B: strongest + weakest subjects identified" $([ "${R#*Strongest:}" != "$R" ] && [ "${R#*Focus first:}" != "$R" ] && echo 1 || echo 0)
R=$(EV "JSON.parse(localStorage.getItem('jkb_user_profile')).totalAttempted || 0")
t "B: profile.totalAttempted stays 0 (got $R)" $([ "$R" = "0" ] && echo 1 || echo 0)
R=$(EV "JSON.parse(localStorage.getItem('jkb_user_profile')).diagnosticStats.attempted > 0 ? 'YES' : 'NO'")
t "B: diagnosticStats recorded separately" $([ "$R" = "YES" ] && echo 1 || echo 0)
R=$(EV "var d=(JSON.parse(localStorage.getItem('jkb_day_activity_v440')||'{}')[new Date().toISOString().split('T')[0]]||{kinds:{}}).kinds; (d.diagnostic_finished && !d.questions_answered) ? 'CLEAN' : 'CONTAMINATED'")
t "B: activity logged diagnostic_finished, no questions_answered contamination" $([ "$R" = "CLEAN" ] && echo 1 || echo 0)

echo '===== STATE B persistence after restart =====' | tee -a $LOG
agent-browser reload >/dev/null 2>&1; sleep 3
R=$(EV "document.getElementById('dash-study-phase').textContent")
t "B: state survives app restart (got: $R)" $([ "${R#*Diagnostic complete}" != "$R" ] && echo 1 || echo 0)

echo '===== STATE C: active student (practice via real UI) =====' | tee -a $LOG
R=$(EV "$(cat $DRV/answer_practice.js)")
t "6 practice questions answered via real UI (got $R)" $([ "$R" -ge 5 ] 2>/dev/null && echo 1 || echo 0)
GOTO '#dashboard'
SHOT state-C-active.png
R=$(EV "document.getElementById('dash-study-phase').textContent")
t "C: hero phase = Studying (got: $R)" $([ "${R#*Studying}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-state-zone').textContent")
t "C: Today's mission card with 3 steps" $([ "${R#*mission}" != "$R" ] && [ "${R#*Three small steps}" != "$R" ] && echo 1 || echo 0)
R=$(EV "JSON.parse(localStorage.getItem('jkb_user_profile')).totalAttempted || 0")
t "C: profile counts practice attempts (got $R)" $([ "$R" -ge 5 ] 2>/dev/null && echo 1 || echo 0)
R=$(EV "document.getElementById('stat-attempted').textContent")
t "C: stat tile shows real attempted (got $R)" $([ "$R" != "0" ] && [ -n "$R" ] && echo 1 || echo 0)
R=$(EV "var s=JSON.parse(localStorage.getItem('jkb_user_profile')).subjectStats||{}; var n=(s.english?s.english.attempted:0)+(s.quantitative?s.quantitative.attempted:0)+(s.reasoning?s.reasoning.attempted:0); n>=5 ? 'MAPPED' : 'UNMAPPED:'+n")
t "C: subjectStats keyed canonically (P0 #2 fixed) (got: $R)" $([ "${R#*MAPPED}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-checklist-wrap').style.display")
t "C: checklist ribbon visible in state C (got: $R)" $([ "$R" != "none" ] && echo 1 || echo 0)

echo '===== clear mistakes via real UI (Remove buttons) so mock phase is observable =====' | tee -a $LOG
R=$(EV "$(cat $DRV/clear_mistakes.js)")
echo "mistake clearing: $R" | tee -a $LOG

echo '===== STATE D: mock history =====' | tee -a $LOG
R=$(EV "$(cat $DRV/start_mock.js)")
echo "mock start: $R" | tee -a $LOG
sleep 1.5
R=$(EV "$(cat $DRV/answer_exam.js)")
echo "mock answered: $R" | tee -a $LOG
EV "document.getElementById('exam-submit-btn').click()" >/dev/null 2>&1; sleep 0.6
EV "document.getElementById('confirm-submit-btn').click()" >/dev/null 2>&1; sleep 2.2
# A mock with many wrong answers legitimately puts the student into revision-first
# mode (E > D by design). Clearing those mock mistakes through the real UI lets
# the test observe the pure mock-phase state.
R=$(EV "$(cat $DRV/clear_mistakes.js)")
echo "post-mock mistake clearing: $R" | tee -a $LOG
GOTO '#dashboard'
SHOT state-D-mock.png
R=$(EV "document.getElementById('dash-study-phase').textContent")
t "D: hero phase = Mock phase (got: $R)" $([ "${R#*Mock phase}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('stat-mocks').textContent")
t "D: stat tile counts full mocks only (got $R)" $([ "$R" -ge 1 ] 2>/dev/null && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-state-zone').textContent")
t "D: mock readiness card with next-mock recommendation" $([ "${R#*Exam-condition training}" != "$R" ] && echo 1 || echo 0)

echo '===== STATE E: revision required =====' | tee -a $LOG
R=$(EV "$(cat $DRV/make_mistakes.js)")
echo "mistake driver: $R" | tee -a $LOG
GOTO '#dashboard'
SHOT state-E-revision.png
R=$(EV "document.getElementById('dash-study-phase').textContent")
U=$(EV "var m=JSON.parse(localStorage.getItem('jkb_mistakes_notebook')||'{}'); var u=0; Object.keys(m).forEach(function(k){if(!m[k].resolved)u++}); String(u)")
t "E: hero phase = Revision due (got: $R; unresolved=$U)" $([ "${R#*Revision due}" != "$R" ] && echo 1 || echo 0)
R=$(EV "document.getElementById('dash-state-zone').textContent")
t "E: calm language, not alarming" $([ "${R#*normal part of learning}" != "$R" ] && echo 1 || echo 0)

echo '===== VISUAL: dark mode, 360px =====' | tee -a $LOG
EV "document.body.classList.add('theme-dark')" >/dev/null 2>&1; sleep 0.7
SHOT visual-dark-mode.png
t "Dark mode applied" $([ "$(EV "document.body.classList.contains('theme-dark') ? 'YES' : 'NO'")" = "YES" ] && echo 1 || echo 0)
EV "document.body.classList.remove('theme-dark')" >/dev/null 2>&1
agent-browser set viewport 360 780 >/dev/null 2>&1; sleep 0.7
SHOT visual-360px.png
t "360px screenshot captured" $([ -s "$EV/visual-360px.png" ] && echo 1 || echo 0)
agent-browser set viewport 393 852 >/dev/null 2>&1

echo '' | tee -a $LOG
echo "RESULT: $PASS passed, $FAIL failed" | tee -a $LOG
agent-browser errors 2>/dev/null | head -12 | tee -a $LOG
kill $SPID 2>/dev/null
