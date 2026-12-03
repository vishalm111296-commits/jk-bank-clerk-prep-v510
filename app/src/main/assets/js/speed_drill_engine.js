/**
 * Speed Drill Engine — V2.7.0
 * Fixes the B-01 finding class: the question pool is FLATTENED correctly from
 * EXAM_DATA (an object keyed by set — never treated as an array) before any
 * filtering. Every mode guarantees a usable pool or a friendly message.
 *
 * Modes: 30-Second Sprint | 60-Second Rush | Subject Blitz | Accuracy Gauntlet
 */
const SpeedDrillEngine = (function () {

  const SUBJECT_MAP = {
    all: null,
    english: 'English Language',
    quant: 'Quantitative Aptitude',
    reasoning: 'Reasoning Ability'
  };

  const MODES = {
    sprint30: { id: 'sprint30', name: '30-Second Sprint', icon: '⚡', perQSec: 30, totalSec: null, count: 20, subjectPick: false,
      desc: 'Exam tempo training: 30 seconds per question, 20 questions, all subjects.' },
    rush60: { id: 'rush60', name: '60-Second Rush', icon: '🔥', perQSec: null, totalSec: 60, count: 12, subjectPick: false,
      desc: 'One 60-second clock for the whole rapid-fire set — beat the buzzer.' },
    blitz45: { id: 'blitz45', name: 'Subject Blitz', icon: '🎯', perQSec: 45, totalSec: null, count: 15, subjectPick: true,
      desc: '45 seconds per question from one chosen subject.' },
    gauntlet: { id: 'gauntlet', name: 'Accuracy Gauntlet', icon: '🛡️', perQSec: 90, totalSec: null, count: 10, subjectPick: false,
      desc: '10 questions, 90-second safety per question, streak-bonus scoring.' }
  };

  let _pool = null;

  /** THE B-01 FIX: flatten the object-keyed bank exactly once. */
  function flattenPool() {
    if (_pool) return _pool;
    // V3.0: the mini-diagnostic bank holds 30 re-referenced items (duplicates by content),
    // so it is excluded from the drill pools to keep every drill item unique.
    const sets = Object.entries(EXAM_DATA || {})
      .filter(([key, s]) => s && Array.isArray(s.questions) && key !== 'mini_diagnostic');
    _pool = [];
    for (const [key, s] of sets) {
      for (const q of s.questions) {
        _pool.push({
          id: q.id, section: q.section, question_type: q.question_type || 'General',
          prompt: q.prompt, options: q.options, answer: q.answer,
          stimulus_id: q.stimulus_id || null, _set: s.id || s.title || 'set'
        });
      }
    }
    return _pool;
  }

  /** Stimulus lookup for questions that share a stimulus inside their set. */
  function getStimulus(q) {
    if (!q.stimulus_id) return null;
    for (const s of Object.values(EXAM_DATA || {})) {
      if (s && Array.isArray(s.questions) && s.questions.some(x => x.id === q.id)) {
        return (s.stimuli && s.stimuli[q.stimulus_id]) || null;
      }
    }
    return null;
  }

  /** Build a queue. NEVER returns an empty queue silently: falls back with a message. */
  function buildQueue(cfg) {
    const pool = flattenPool();
    let wanted = null, unknownSubject = false;
    if (cfg.subject && cfg.subject !== 'all') {
      if (SUBJECT_MAP[cfg.subject]) wanted = SUBJECT_MAP[cfg.subject];
      else unknownSubject = true;                     // unknown subject string -> graceful fallback with notice
    }
    let queue = wanted ? pool.filter(q => q.section === wanted) : pool.slice();
    let notice = null;
    if (unknownSubject) notice = `Unknown subject filter — running an all-subject ${cfg.name} instead.`;
    if (queue.length === 0) {
      queue = pool.slice();                       // graceful fallback
      notice = notice || `No questions available for that subject filter yet — running an all-subject ${cfg.name} instead.`;
    }
    // deterministic shuffle (Fisher–Yates, Math.random)
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    const picked = queue.slice(0, Math.min(cfg.count, queue.length));
    return { queue: picked, notice, poolSize: pool.length, filteredSize: wanted ? pool.filter(q => q.section === wanted).length : pool.length };
  }

  let session = null;
  let timerHandle = null;

  function clearTimer() { if (timerHandle) { clearInterval(timerHandle); timerHandle = null; } }

  function start(modeId, subject) {
    const cfg = MODES[modeId];
    if (!cfg) return { ok: false, error: 'Unknown drill mode.' };
    // pass the mode config itself (count/perQSec/totalSec live on it) + the subject
    const { queue, notice, poolSize, filteredSize } = buildQueue(Object.assign({}, cfg, { subject: subject || 'all', name: cfg.name }));
    if (queue.length === 0) {
      return { ok: false, error: 'The question pool is empty. Please reinstall or restore your backup.' };
    }
    session = {
      cfg, subject: subject || 'all', queue, idx: 0,
      responses: {}, times: [], streak: 0, bestStreak: 0,
      correct: 0, wrong: 0, skipped: 0,
      startedAt: Date.now(), qStartedAt: Date.now(),
      qDeadline: cfg.perQSec ? Date.now() + cfg.perQSec * 1000 : null,
      sessionDeadline: cfg.totalSec ? Date.now() + cfg.totalSec * 1000 : null,
      state: 'active', notice, poolSize, filteredSize
    };
    clearTimer();
    timerHandle = setInterval(tick, 250);
    return { ok: true, session, notice };
  }

  function remainingQSeconds() {
    if (!session || !session.cfg.perQSec) return null;
    return Math.max(0, Math.round((session.qDeadline - Date.now()) / 1000));
  }
  function remainingTotalSeconds() {
    if (!session || !session.cfg.totalSec) return null;
    return Math.max(0, Math.round((session.sessionDeadline - Date.now()) / 1000));
  }

  function tick() {
    if (!session || session.state !== 'active') return clearTimer();
    const tt = remainingTotalSeconds();
    const t = remainingQSeconds();
    if (tt === 0) {                                  // whole-session clock (60-Second Rush) expired
      while (session.state === 'active' && session.idx < session.queue.length) advance(false, null, 'timeout');
      if (session.state === 'active') finish('timeout');
      return;
    }
    if (t === 0) advance(false, null, 'timeout');    // per-question clock expired -> count as unattempted, advance
  }

  function currentQuestion() {
    if (!session || session.state !== 'active') return null;
    return session.queue[session.idx] || null;
  }

  /** Evaluate an answer (or skip). auto = timeout path. */
  function advance(answered, letter, reason) {
    if (!session || session.state !== 'active') return null;
    const q = session.queue[session.idx];
    const spent = Math.min(999, (Date.now() - session.qStartedAt) / 1000);
    session.times.push(Number(spent.toFixed(1)));
    if (reason === 'timeout') { session.skipped++; session.streak = 0; }
    else if (!letter) { session.skipped++; session.streak = 0; }
    else {
      session.responses[q.id] = letter;
      const ok = String(letter).toUpperCase() === String(q.answer).toUpperCase();
      if (ok) { session.correct++; session.streak++; session.bestStreak = Math.max(session.bestStreak, session.streak); }
      else { session.wrong++; session.streak = 0; }
    }
    session.idx++;
    session.qStartedAt = Date.now();
    session.qDeadline = session.cfg.perQSec ? Date.now() + session.cfg.perQSec * 1000 : null;
    if (session.idx >= session.queue.length) return finish('complete');
    return { advanced: true };
  }

  function answer(letter) { return advance(true, letter, 'answer'); }
  function skip() { return advance(false, null, 'skip'); }

  function finish(reason) {
    if (!session) return null;
    const s = session;
    const attempted = s.correct + s.wrong;
    const accuracy = attempted > 0 ? Math.round((s.correct / attempted) * 100) : 0;
    const totalTime = s.times.reduce((a, b) => a + b, 0);
    const summary = {
      mode: s.cfg.id, modeName: s.cfg.name, subject: s.subject,
      total: s.queue.length, attempted, correct: s.correct, wrong: s.wrong,
      unattempted: s.queue.length - attempted,
      accuracy, avgTimeSec: s.times.length ? Number((totalTime / s.times.length).toFixed(1)) : 0,
      bestStreak: s.bestStreak,
      streakScore: s.correct + s.bestStreak * 2,
      wallSeconds: Math.round((Date.now() - s.startedAt) / 1000),
      finishedAt: new Date().toISOString(), reason: reason || 'complete',
      responses: s.responses, ids: s.queue.map(q => q.id)
    };
    s.state = 'done';
    clearTimer();
    try { if (typeof StorageManager !== 'undefined' && StorageManager.saveDrillResult) StorageManager.saveDrillResult(summary); } catch (e) { /* storage guarded */ }
    return summary;
  }

  function abort() { const s = session; if (s && s.state === 'active') { clearTimer(); s.state = 'aborted'; } session = null; return null; }
  function getSession() { return session; }
  function isAnsweredNow() {
    if (!session) return false;
    const q = session.queue[session.idx];
    return q && !!session.responses[q.id];
  }

  /** Post-mock pacing calibration: aim a Subject Blitz at the weakest section. */
  function recommendCalibration(result) {
    if (!result || !result.sections) return { mode: 'blitz45', subject: 'quant', why: 'General pacing work.' };
    let weakest = null, lowest = Infinity;
    for (const [name, d] of Object.entries(result.sections)) {
      const acc = d.attempted > 0 ? d.correct / d.attempted : 0;
      if (acc < lowest) { lowest = acc; weakest = name; }
    }
    const map = { 'English Language': 'english', 'Quantitative Aptitude': 'quant', 'Reasoning Ability': 'reasoning' };
    return {
      mode: 'blitz45',
      subject: map[weakest] || 'quant',
      why: weakest ? `Calibrate pacing where accuracy was lowest: ${weakest} (${Math.round(lowest * 100)}% of attempted).`
                   : 'General pacing work.'
    };
  }

  return { MODES, SUBJECT_MAP, flattenPool, buildQueue, start, answer, skip, finish, abort, tick,
           getSession, currentQuestion, remainingQSeconds, remainingTotalSeconds, getStimulus, recommendCalibration };
})();
