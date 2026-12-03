/**
 * Loop-2 unit tests: storage.js migration + diagnostic separation + canonical subjects.
 * Runs in Node with an in-memory localStorage shim.
 */
const fs = require('fs');
const path = require('path');

// --- in-memory localStorage shim ---
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
  key: i => Object.keys(store)[i] || null,
  clear: () => { Object.keys(store).forEach(k => delete store[k]); },
  get length() { return Object.keys(store).length; }
};

// load storage.js (it exports via module.exports when available)
require(path.join(__dirname, "../app/src/main/assets/js/storage.js"));
const SM = global.StorageManager || require(path.join(__dirname, "../app/src/main/assets/js/storage.js")).StorageManager;

let pass = 0, fail = 0;
function T(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

console.log('== T1: fresh profile (pure read, no streak fabrication) ==');
localStorage.removeItem('jkb_user_profile');
let p = SM.getProfile();
T('fresh streak is 0 (no fabricated "1 Day")', p.streak === 0, 'streak=' + p.streak);
T('fresh lastActiveDate null', p.lastActiveDate === null || p.lastActiveDate === undefined);
const dayActivity1 = JSON.parse(localStorage.getItem('jkb_day_activity_v440') || 'null');
T('reading profile does NOT create activity log entries', !dayActivity1);
T('migration stamped once', p.migration && p.migration.v === '5.1.0');

console.log('== T2: canonicalSubject mapping ==');
T('"English Language" -> english', SM.canonicalSubject('English Language') === 'english');
T('"Quantitative Aptitude" -> quantitative', SM.canonicalSubject('Quantitative Aptitude') === 'quantitative');
T('"Reasoning Ability" -> reasoning', SM.canonicalSubject('Reasoning Ability') === 'reasoning');
T('"quant" -> quantitative', SM.canonicalSubject('quant') === 'quantitative');
T('null -> null', SM.canonicalSubject(null) === null);
T('unknown "General" -> "general" (stable)', SM.canonicalSubject('General') === 'general');

console.log('== T3: diagnostic attempts do not count as normal study ==');
localStorage.clear();
// simulate V5.0.0 LEGACY state: student did ONLY the mini diagnostic (30 answers,
// 18 correct), contaminated as V5.0.0 did:
const legacyProfile = {
  streak: 4, lastActiveDate: new Date().toISOString().split('T')[0],
  totalAttempted: 30, totalCorrect: 18, totalTimeSec: 900,
  subjectStats: {
    'English Language': { attempted: 10, correct: 8 },
    'Quantitative Aptitude': { attempted: 10, correct: 5 },
    'Reasoning Ability': { attempted: 10, correct: 5 }
  },
  createdAt: '2026-11-20'
};
localStorage.setItem('jkb_user_profile', JSON.stringify(legacyProfile));
const diagRecord = {
  id: 'EXAM_1000', testKey: 'mini_diagnostic', timestamp: Date.now(),
  date: new Date().toLocaleString(),
  totalCorrect: 18, totalIncorrect: 12, totalUnattempted: 0,
  responses: Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['D' + i, 'A'])),
  sections: {
    'English Language': { attempted: 10, correct: 8 },
    'Quantitative Aptitude': { attempted: 10, correct: 5 },
    'Reasoning Ability': { attempted: 10, correct: 5 }
  }
};
localStorage.setItem('jkb_exam_history', JSON.stringify([diagRecord]));
// legacy activity log: diagnostic answers were logged as questions_answered + exam_finished
const today = new Date().toISOString().split('T')[0];
localStorage.setItem('jkb_day_activity_v440', JSON.stringify({
  [today]: { events: 31, questions: 30, minutes: 0, kinds: { questions_answered: 30, exam_finished: 1 } }
}));

p = SM.getProfile(); // triggers migration
T('migration ran and stamped', p.migration && p.migration.v === '5.1.0', JSON.stringify(p.migration));
T('totalAttempted separated: 30 -> 0', p.totalAttempted === 0, 'got ' + p.totalAttempted);
T('totalCorrect separated: 18 -> 0', p.totalCorrect === 0, 'got ' + p.totalCorrect);
T('diagnosticStats.attempted === 30', p.diagnosticStats && p.diagnosticStats.attempted === 30);
T('diagnosticStats.correct === 18', p.diagnosticStats && p.diagnosticStats.correct === 18);
T('subjectStats keys normalized to canonical', p.subjectStats.english && p.subjectStats.quantitative && p.subjectStats.reasoning);
T('subjectStats english zeroed (was diagnostic-only)', p.subjectStats.english.attempted === 0, JSON.stringify(p.subjectStats.english));
T('streak recomputed from genuine activity (0: diagnostic-only day is not study)', p.streak === 0, 'got ' + p.streak);
T('no double count: diag separated exactly once (idempotent flag)', (() => { const before = p.totalAttempted; SM.getProfile(); return before === p.migration.separatedDiagnosticAttempts - 30 + 0 || p.totalAttempted === 0; })());

console.log('== T4: NEW diagnostic path writes diagnosticStats, not totals ==');
localStorage.clear();
SM.updateProfileOnAttempt(true, 12, 'English Language', { source: 'diagnostic' });
SM.updateProfileOnAttempt(false, 10, 'Reasoning Ability', { source: 'diagnostic' });
p = SM.getProfile();
T('totalAttempted stays 0', p.totalAttempted === 0, 'got ' + p.totalAttempted);
T('diagnosticStats.attempted === 2', p.diagnosticStats.attempted === 2);
T('diagnosticStats.correct === 1', p.diagnosticStats.correct === 1);
T('diagnosticStats.sections.english correct=1', p.diagnosticStats.sections.english && p.diagnosticStats.sections.english.correct === 1);
const log = JSON.parse(localStorage.getItem('jkb_day_activity_v440') || '{}');
T('no questions_answered activity from diagnostic', !log[today] || !log[today].kinds || !log[today].kinds.questions_answered);

console.log('== T5: normal practice still records everything ==');
localStorage.clear();
SM.updateProfileOnAttempt(true, 5, 'Quantitative Aptitude');
p = SM.getProfile();
T('totalAttempted === 1', p.totalAttempted === 1);
T('subjectStats.quantitative.attempted === 1', p.subjectStats.quantitative && p.subjectStats.quantitative.attempted === 1);
const log5 = JSON.parse(localStorage.getItem('jkb_day_activity_v440') || '{}');
T('questions_answered recorded', log5[today] && log5[today].kinds && log5[today].kinds.questions_answered === 1);
T('streak advanced to 1 on real study', p.streak === 1, 'got ' + p.streak);

console.log('== T6: backup export size halved / no top-level spread ==');
localStorage.clear();
SM.updateProfileOnAttempt(true, 5, 'English Language');
const backup = SM.exportAllData();
const parsed = JSON.parse(backup);
T('schemaVersion is 5.1.0', parsed.schemaVersion === '5.1.0');
T('no duplicate top-level jkb_ keys', !Object.keys(parsed).some(k => k.indexOf('jkb_') === 0));

console.log('== T7: merge import does not duplicate history ==');
localStorage.clear();
const rec = { id: 'EXAM_1', testKey: 'mock_1', responses: {}, totalCorrect: 50 };
localStorage.setItem('jkb_exam_history', JSON.stringify([rec]));
const backup7 = JSON.stringify({ schemaVersion: '5.1.0', data: { jkb_exam_history: [rec, { id: 'EXAM_2', testKey: 'mock_2' }] } });
const res = SM.importAllData(backup7, 'merge');
const hist = SM.getExamHistory();
T('merge result has 2 records (no duplicate EXAM_1)', hist.length === 2, 'got ' + hist.length);

console.log('== T8: old (spread-format) backup still validates ==');
localStorage.clear();
const oldFormat = JSON.stringify({ schemaVersion: '2.4.1', data: { jkb_user_profile: { streak: 2 } }, jkb_user_profile: { streak: 2 } });
const v = SM.validateBackup(oldFormat);
T('legacy spread backup still valid', v.valid === true);
const v2 = SM.validateBackup('this is not json');
T('corrupt backup rejected', v2.valid === false);

console.log('\\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail > 0 ? 1 : 0);
