/**
 * J&K Bank Banking Associate Preparation Platform
 * LocalStorage & Data Persistence Engine
 * Release V3.1.8 — backup/restore/reset now covers onboarding state and saved videos (loop-1 fix).
 */

const StorageManager = (function () {
  const KEYS = {
    PROFILE: 'jkb_user_profile',
    EXAM_HISTORY: 'jkb_exam_history',
    MISTAKES: 'jkb_mistakes_notebook',
    BOOKMARKS: 'jkb_bookmarks',
    PLANNER: 'jkb_planner_progress',
    ACTIVE_SESSION: 'jkb_active_session',
    SETTINGS: 'jkb_settings',
    DAILY_PROGRESS: 'jkb_daily_study_progress',
    REVISION_QUEUE: 'jkb_spaced_revision_queue',
    STUDY_TRACK: 'jkb_study_track_config',
    SM_PROGRESS: 'jkb_sm_progress_v240',
    SM_BOOKMARKS: 'jkb_sm_bookmarks_v240',
    SM_NOTES: 'jkb_sm_notes_v240',
    SM_SETTINGS: 'jkb_sm_settings_v240',
    SM_REVISION: 'jkb_sm_revision_v240',
    DRILL_HISTORY: 'jkb_drill_history',
    LAST_CONTEXT: 'jkb_last_context',
    ERROR_LOG: 'jkb_error_log',
    ONBOARDING_DONE: 'jkb_onboarding_done',   // V3.0.4: onboarding state now included in backup/restore/reset
    SAVED_VIDEOS: 'jkb_saved_videos',          // V3.0.4: saved video list now included in backup/restore/reset
    DAY_ACTIVITY: 'jkb_day_activity_v440',
    QUESTION_SRS: 'jkb_question_srs_v440'     // LOOP-1: per-day study events (heatmap data source)
  };

  function getJson(key, defaultVal) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultVal;
    } catch (e) {
      console.error(`Error reading ${key} from localStorage:`, e);
      return defaultVal;
    }
  }

  function setJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      console.error(`Error writing ${key} to localStorage:`, e);
      return false;
    }
  }

  function getTodayString() {
    return new Date().toISOString().split('T')[0];
  }

  // ---------- V5.1.0 (P0 fix): canonical subject identity ----------
  // Question banks carry "English Language" / "Quantitative Aptitude" /
  // "Reasoning Ability" in q.section; several V5.0.0 readers used
  // 'english'/'quantitative'/'reasoning', so real attempts vanished from
  // mastery rings and library rows. From now on every subject key in storage
  // is the canonical ID produced here. Unknown strings still map to a stable
  // lowercase key so no data is ever dropped.
  const SUBJECT_ALIASES = {
    'english': 'english', 'english language': 'english', 'eng': 'english', 'verbal ability': 'english',
    'quantitative': 'quantitative', 'quantitative aptitude': 'quantitative', 'quant': 'quantitative', 'maths': 'quantitative', 'math': 'quantitative', 'numerical ability': 'quantitative',
    'reasoning': 'reasoning', 'reasoning ability': 'reasoning', 'reas': 'reasoning', 'logical reasoning': 'reasoning'
  };
  function canonicalSubject(raw) {
    if (raw === null || raw === undefined) return null;
    const k = String(raw).trim().toLowerCase();
    if (!k) return null;
    if (SUBJECT_ALIASES[k]) return SUBJECT_ALIASES[k];
    const aliases = Object.keys(SUBJECT_ALIASES);
    for (let i = 0; i < aliases.length; i++) {
      const a = aliases[i];
      if (a.length >= 5 && k.indexOf(a) === 0) return SUBJECT_ALIASES[a];
    }
    return k; // unknown subject -> stable canonical (lowercase) key
  }

  const DIAGNOSTIC_TEST_KEYS = ['mini_diagnostic', 'diagnostic'];
  function isDiagnosticRecord(h) {
    return !!h && DIAGNOSTIC_TEST_KEYS.indexOf(h.testKey) !== -1;
  }

  // Current streak = consecutive STUDY days ending today (or yesterday).
  // Ground truth is the day activity log; diagnostic-only days are excluded
  // (a diagnostic is baseline evidence, not normal study). Legacy days whose
  // questions_answered/exam_finished could have come from a diagnostic are
  // counted only when the profile also carries non-diagnostic attempts.
  function computeStreakFromActivity(log, diagnosticDays, hasNormalAttempts) {
    const days = Object.keys(log || {});
    if (!days.length) return 0;
    const set = new Set(days);
    const diag = diagnosticDays instanceof Set ? diagnosticDays : new Set(diagnosticDays || []);
    const isStudyDay = (day) => {
      const kinds = (log[day] && log[day].kinds) || {};
      if (kinds.lesson_completed || kinds.session_logged) return true;
      if (kinds.questions_answered || kinds.exam_finished) {
        if (!diag.has(day)) return true;
        return !!hasNormalAttempts; // ambiguous legacy day
      }
      return false; // diagnostic-only day
    };
    const today = getTodayString();
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    let cursor = set.has(today) ? today : (set.has(yesterday) ? yesterday : null);
    if (!cursor) return 0;
    let streak = 0;
    while (cursor && isStudyDay(cursor)) {
      streak += 1;
      const d = new Date(cursor + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() - 1);
      cursor = d.toISOString().split('T')[0];
      if (!set.has(cursor)) break;
    }
    return streak;
  }

  // Diagnostic completion days (ISO) from exam history — shared evidence for
  // the streak recompute and (in app.js) the dashboard state machine.
  function diagnosticDaysFromHistory(history) {
    const out = new Set();
    (Array.isArray(history) ? history : []).forEach(h => {
      if (!isDiagnosticRecord(h)) return;
      try {
        const iso = h.timestamp ? new Date(h.timestamp).toISOString().split('T')[0]
                 : (h.date ? new Date(h.date).toISOString().split('T')[0] : null);
        if (iso) out.add(iso);
      } catch (e) { /* unparseable date */ }
    });
    return out;
  }

  // Advance the streak only on a genuine study event. Called from write paths,
  // never from reads — opening the app no longer maintains the streak (V5.0.0
  // defect: getProfile() bumped streak/lastActiveDate on every read).
  function touchStreak(profile) {
    if (!profile) return false;
    const today = getTodayString();
    if (profile.lastActiveDate === today) return false;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    profile.streak = (profile.lastActiveDate === yesterday)
      ? ((Number(profile.streak) || 0) + 1)
      : 1;
    profile.lastActiveDate = today;
    return true;
  }

  // ---------- V5.1.0 (P0 fix): one-time, idempotent profile migration ----------
  // (1) normalizes legacy subjectStats keys onto canonical IDs (merging
  //     duplicates — the same question is never counted twice);
  // (2) separates diagnostic attempts out of normal-study totals using exam
  //     history as evidence, preserving the values as profile.diagnosticStats;
  // (3) recomputes the streak from the genuine activity log;
  // (4) stamps profile.migration so this runs exactly once.
  function migrateProfile(profile) {
    if (!profile || typeof profile !== 'object') return;
    if (profile.migration && profile.migration.v === '5.1.0') return;
    let diagRemovedMistakes = 0;

    // (1) canonicalize subjectStats
    if (profile.subjectStats && typeof profile.subjectStats === 'object' && !Array.isArray(profile.subjectStats)) {
      const norm = {};
      Object.keys(profile.subjectStats).forEach(k => {
        const ck = canonicalSubject(k) || k;
        const v = profile.subjectStats[k] || {};
        const cur = norm[ck] || (norm[ck] = { attempted: 0, correct: 0 });
        cur.attempted += Number(v.attempted) || 0;
        cur.correct += Number(v.correct) || 0;
      });
      profile.subjectStats = norm;
    } else {
      profile.subjectStats = {};
    }

    // (2) separate diagnostic attempts (evidence: exam history records)
    const history = getJson(KEYS.EXAM_HISTORY, []);
    let diagAttempted = 0, diagCorrect = 0;
    const diagSections = {};
    (Array.isArray(history) ? history : []).forEach(h => {
      if (!isDiagnosticRecord(h)) return;
      const resp = (h.responses && typeof h.responses === 'object') ? Object.keys(h.responses).length : 0;
      diagAttempted += resp;
      diagCorrect += Number(h.totalCorrect) || 0;
      if (h.sections && typeof h.sections === 'object') {
        Object.keys(h.sections).forEach(sec => {
          const ck = canonicalSubject(sec) || sec;
          const s = h.sections[sec] || {};
          const cur = diagSections[ck] || (diagSections[ck] = { attempted: 0, correct: 0 });
          cur.attempted += Number(s.attempted) || 0;
          cur.correct += Number(s.correct) || 0;
        });
      }
    });
    if (diagAttempted > 0) {
      profile.totalAttempted = Math.max(0, (Number(profile.totalAttempted) || 0) - diagAttempted);
      profile.totalCorrect = Math.max(0, (Number(profile.totalCorrect) || 0) - diagCorrect);
      Object.keys(diagSections).forEach(ck => {
        const adj = diagSections[ck];
        const ss = profile.subjectStats[ck];
        if (ss) {
          ss.attempted = Math.max(0, (ss.attempted || 0) - adj.attempted);
          ss.correct = Math.max(0, (ss.correct || 0) - adj.correct);
        }
      });
    }
    profile.diagnosticStats = { attempted: diagAttempted, correct: diagCorrect, sections: diagSections };

    // (2b) Diagnostic wrong answers no longer enter the Mistake Bank (V5.1.0
    // design fix — baseline evidence, not revision debt). Legacy cleanup is
    // deliberately conservative: only 'mini_diagnostic' exam mistakes are
    // removed, because that bank is never used for untimed practice, so its
    // testKey is unambiguous exam evidence. 'diagnostic'-bank mistakes are
    // left untouched (practice answers share that testKey and cannot be
    // distinguished retroactively). Diagnostic-only students are already
    // protected from state E by the study-evidence gate in the state machine.
    try {
      const mistakes = getJson(KEYS.MISTAKES, {});
      let removedMistakes = 0;
      if (mistakes && typeof mistakes === 'object') {
        Object.keys(mistakes).forEach(qid => {
          if (mistakes[qid] && mistakes[qid].testKey === 'mini_diagnostic') {
            delete mistakes[qid];
            removedMistakes += 1;
          }
        });
        if (removedMistakes > 0) setJson(KEYS.MISTAKES, mistakes);
        diagRemovedMistakes = removedMistakes;
      }
    } catch (e) { /* mistakes cleanup is best-effort */ }

    // (3) streak from genuine study (diagnostic-only days excluded)
    const log = getJson(KEYS.DAY_ACTIVITY, {});
    const diagDaySet = diagnosticDaysFromHistory(history);
    const hasNormalAttempts = (Number(profile.totalAttempted) || 0) > 0; // after step (2) subtraction
    const realStreak = computeStreakFromActivity(log, diagDaySet, hasNormalAttempts);
    profile.streak = realStreak;
    if (realStreak === 0) profile.lastActiveDate = null;

    // (4) stamp + persist (one write, once ever)
    profile.migration = {
      v: '5.1.0',
      at: new Date().toISOString(),
      separatedDiagnosticAttempts: diagAttempted,
      recomputedStreak: realStreak,
      removedDiagnosticMistakes: diagRemovedMistakes
    };
    setJson(KEYS.PROFILE, profile);
  }

  return {
    // USER PROFILE & STREAK
    getProfile() {
      // V5.1.0: this read is PURE — no streak mutation, no writes. Streak and
      // lastActiveDate advance only on genuine study events (see touchStreak),
      // so simply opening the app can no longer fabricate streak days.
      const defaultProfile = {
        streak: 0,
        lastActiveDate: null,
        totalAttempted: 0,
        totalCorrect: 0,
        totalTimeSec: 0,
        subjectStats: {},
        createdAt: getTodayString()
      };
      const stored = getJson(KEYS.PROFILE, null);
      const profile = stored || defaultProfile;
      try { migrateProfile(profile); } catch (e) { console.error('profile migration failed:', e); }
      return profile;
    },

    // V3.1.1 (loop-8, N-16 fix): daily_study_engine has called this since V2.9.1 but it
    // was never defined, so study-time and streaks were silently never recorded.
    logStudySession(minutes) {
      try {
        const mins = Math.max(0, Number(minutes) || 0);
        const profile = this.getProfile();
        profile.totalTimeSec = (profile.totalTimeSec || 0) + Math.round(mins * 60);
        touchStreak(profile); // genuine study event -> streak may advance
        setJson(KEYS.PROFILE, profile);
        this.recordActivity('session_logged', mins);
        return true;
      } catch (e) {
        console.error('logStudySession failed:', e);
        return false;
      }
    },

    updateProfileOnAttempt(isCorrect, timeSec = 0, subject = null, opts) {
      const profile = this.getProfile();
      const canon = canonicalSubject(subject);
      const isDiagnostic = opts && (opts.source === 'diagnostic' || opts.diagnostic === true);

      if (isDiagnostic) {
        // V5.1.0 (P0 fix): diagnostic answers are BASELINE evidence only. They
        // must not inflate normal-study totals, subject mastery, the
        // questions_answered activity log, or the dashboard "active learner"
        // state. They are preserved separately in profile.diagnosticStats.
        profile.diagnosticStats = profile.diagnosticStats || { attempted: 0, correct: 0, sections: {} };
        profile.diagnosticStats.attempted = (profile.diagnosticStats.attempted || 0) + 1;
        if (isCorrect) profile.diagnosticStats.correct = (profile.diagnosticStats.correct || 0) + 1;
        if (canon) {
          const ds = profile.diagnosticStats.sections[canon] || (profile.diagnosticStats.sections[canon] = { attempted: 0, correct: 0 });
          ds.attempted += 1;
          if (isCorrect) ds.correct += 1;
        }
        setJson(KEYS.PROFILE, profile);
        return profile;
      }

      profile.totalAttempted += 1;
      if (isCorrect) profile.totalCorrect += 1;
      profile.totalTimeSec += Math.max(0, timeSec);
      touchStreak(profile);
      if (canon) {
        profile.subjectStats = profile.subjectStats || {};
        const ss = profile.subjectStats[canon] || { attempted: 0, correct: 0 };
        ss.attempted += 1;
        if (isCorrect) ss.correct += 1;
        profile.subjectStats[canon] = ss;
      }
      setJson(KEYS.PROFILE, profile);
      this.recordActivity('questions_answered', 1);
      return profile;
    },


    // ---------- LOOP-1: ActivityLog (per-day study events) ----------
    // A day counts ONLY when a meaningful study event is recorded:
    // lesson_completed, questions_answered, session_logged, exam_finished.
    // Opening the app is NOT an event. No fabricated activity: cells render
    // only from these records.
    recordActivity(kind, count) {
      try {
        const valid = ['lesson_completed','questions_answered','session_logged','exam_finished','diagnostic_finished'];
        if (!valid.includes(kind)) return false;
        const day = getTodayString();
        const log = getJson(KEYS.DAY_ACTIVITY, {}) || {};
        const rec = log[day] || { events: 0, questions: 0, minutes: 0, kinds: {} };
        rec.events += 1;
        if (kind === 'questions_answered') rec.questions += Math.max(1, Number(count) || 1);
        if (kind === 'session_logged') rec.minutes += Math.max(0, Number(count) || 0);
        rec.kinds[kind] = (rec.kinds[kind] || 0) + 1;
        log[day] = rec;
        const ok = setJson(KEYS.DAY_ACTIVITY, log);
        // V5.1.0: streak advances only on genuine study events. A diagnostic
        // run records 'diagnostic_finished' (visible on the heatmap) but is
        // deliberately NOT normal study for the state machine or streak.
        if (ok && kind !== 'diagnostic_finished') {
          const p = getJson(KEYS.PROFILE, null);
          if (p && touchStreak(p)) setJson(KEYS.PROFILE, p);
        }
        return ok;
      } catch (e) { console.error('recordActivity failed:', e); return false; }
    },

    getActivityLog() {
      try { return getJson(KEYS.DAY_ACTIVITY, {}) || {}; } catch (e) { return {}; }
    },


    // ---------- LOOP-7: question-level spaced repetition ----------
    getQuestionSRS() {
      return getJson(KEYS.QUESTION_SRS, {}) || {};
    },

    recordQuestionSRS(qid, isCorrect) {
      try {
        const srs = this.getQuestionSRS();
        const c = srs[qid] || { attempts: 0, correct: 0, interval: 1, nextReview: getTodayString(), lastAttempt: getTodayString() };
        c.attempts += 1; if (isCorrect) c.correct += 1;
        c.lastAttempt = getTodayString();
        c.interval = isCorrect
          ? (c.interval <= 1 ? 3 : c.interval <= 3 ? 7 : c.interval <= 7 ? 14 : 30)
          : 1;
        const d = new Date(); d.setDate(d.getDate() + c.interval);
        c.nextReview = d.toISOString().split('T')[0];
        srs[qid] = c;
        return setJson(KEYS.QUESTION_SRS, srs);
      } catch (e) { return false; }
    },

    // EXAM HISTORY
    getExamHistory() {
      return getJson(KEYS.EXAM_HISTORY, []);
    },

    saveExamResult(result) {
      const history = this.getExamHistory();
      const record = {
        id: 'EXAM_' + Date.now(),
        date: new Date().toLocaleString(),
        timestamp: Date.now(),
        ...result
      };
      history.unshift(record); // newest first
      this._pruneExamHistory(history);
      setJson(KEYS.EXAM_HISTORY, history);
      return record;
    },

    /* B-13 fix: quota-safe rolling retention (migration-safe).
       Full records (incl. per-question content, needed for review) are kept for
       the latest 15 attempts; older attempts collapse to summary records
       (scores, sections, responses) so the 5 MB localStorage quota is never
       silently exhausted. User-created mistakes/bookmarks are never touched. */
    FULL_RECORD_RETENTION: 15,
    _pruneExamHistory(history) {
      for (let i = this.FULL_RECORD_RETENTION; i < history.length; i++) {
        if (history[i] && history[i].questions) {
          history[i] = Object.assign({}, history[i], { questions: null, summarized: true });
        }
      }
      if (history.length > 100) history.length = 100;
      return history;
    },

    // STORAGE METER (B-13 companion)
    getStorageUsage() {
      let used = 0, perKey = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          const v = localStorage.getItem(k) || '';
          const bytes = k.length + v.length;
          used += bytes;
          if (k.indexOf('jkb_') === 0) perKey[k] = bytes;
        }
      } catch (e) { return { used: 0, quota: 5 * 1024 * 1024, perKey: {}, error: true }; }
      return { used, quota: 5 * 1024 * 1024, perKey, error: false };
    },

    // SPEED DRILL HISTORY (B-01 companion)
    getJsonSafe(key, defaultVal) { return getJson(key, defaultVal); },
    setJsonSafe(key, val) { try { setJson(key, val); } catch (e) { /* quota-guarded */ } },

    getDrillHistory() {
      return getJson(KEYS.DRILL_HISTORY, []);
    },

    saveDrillResult(summary) {
      const history = this.getDrillHistory();
      history.unshift({
        id: 'DRILL_' + Date.now(),
        date: new Date().toLocaleString(),
        timestamp: Date.now(),
        mode: summary.mode, modeName: summary.modeName, subject: summary.subject,
        total: summary.total, attempted: summary.attempted, correct: summary.correct,
        wrong: summary.wrong, unattempted: summary.unattempted, accuracy: summary.accuracy,
        avgTimeSec: summary.avgTimeSec, bestStreak: summary.bestStreak, streakScore: summary.streakScore
      });
      if (history.length > 50) history.length = 50;
      setJson(KEYS.DRILL_HISTORY, history);
      return summary;
    },

    // MISTAKES NOTEBOOK
    getMistakes() {
      return getJson(KEYS.MISTAKES, {});
    },

    logMistake(qid, details) {
      const mistakes = this.getMistakes();
      if (!mistakes[qid]) {
        mistakes[qid] = {
          qid: qid,
          testKey: details.testKey || '',
          prompt: details.prompt || '',
          section: details.section || '',
          chosenAnswer: details.chosenAnswer || '',
          correctAnswer: details.correctAnswer || '',
          explanation: details.explanation || '',
          options: details.options || {},
          stimulus_id: details.stimulus_id || null,
          count: 1,
          firstLogged: getTodayString(),
          lastLogged: getTodayString(),
          resolved: false
        };
      } else {
        mistakes[qid].count += 1;
        mistakes[qid].lastLogged = getTodayString();
        mistakes[qid].chosenAnswer = details.chosenAnswer || mistakes[qid].chosenAnswer;
        mistakes[qid].resolved = false; // re-opened
      }
      setJson(KEYS.MISTAKES, mistakes);
      return mistakes[qid];
    },

    resolveMistake(qid) {
      const mistakes = this.getMistakes();
      if (mistakes[qid]) {
        mistakes[qid].resolved = true;
        setJson(KEYS.MISTAKES, mistakes);
      }
    },

    removeMistake(qid) {
      const mistakes = this.getMistakes();
      if (mistakes[qid]) {
        delete mistakes[qid];
        setJson(KEYS.MISTAKES, mistakes);
      }
    },

    clearAllMistakes() {
      setJson(KEYS.MISTAKES, {});
    },

    // BOOKMARKS
    getBookmarks() {
      return getJson(KEYS.BOOKMARKS, {});
    },

    isBookmarked(qid) {
      const bookmarks = this.getBookmarks();
      return !!bookmarks[qid];
    },

    toggleBookmark(qid, details) {
      const bookmarks = this.getBookmarks();
      if (bookmarks[qid]) {
        delete bookmarks[qid];
        setJson(KEYS.BOOKMARKS, bookmarks);
        return false;
      } else {
        bookmarks[qid] = {
          qid: qid,
          testKey: details.testKey || '',
          prompt: details.prompt || '',
          section: details.section || '',
          answer: details.answer || '',
          explanation: details.explanation || '',
          options: details.options || {},
          stimulus_id: details.stimulus_id || null,
          bookmarkedAt: new Date().toLocaleString()
        };
        setJson(KEYS.BOOKMARKS, bookmarks);
        return true;
      }
    },

    // STUDY PLANNER (Legacy)
    getPlannerProgress() {
      return getJson(KEYS.PLANNER, { activePlan: 'plan_90', completedDays: {} });
    },

    savePlannerProgress(progress) {
      setJson(KEYS.PLANNER, progress);
    },

    togglePlannerDay(dayId, isDone) {
      const progress = this.getPlannerProgress();
      if (!progress.completedDays) progress.completedDays = {};
      if (isDone) {
        progress.completedDays[dayId] = getTodayString();
      } else {
        delete progress.completedDays[dayId];
      }
      setJson(KEYS.PLANNER, progress);
      return progress;
    },

    setActivePlan(planKey) {
      const progress = this.getPlannerProgress();
      progress.activePlan = planKey;
      setJson(KEYS.PLANNER, progress);
      return progress;
    },

    // V2.3.0 DAILY STUDY PROGRESS
    getDailyProgress() {
      return getJson(KEYS.DAILY_PROGRESS, {
        currentDay: 1,
        completedTasks: {},
        completedLessons: {},
        lastUpdated: getTodayString()
      });
    },

    saveDailyProgress(progress) {
      progress.lastUpdated = getTodayString();
      setJson(KEYS.DAILY_PROGRESS, progress);
      return progress;
    },

    setDailyStudyDay(dayNum) {
      const progress = this.getDailyProgress();
      progress.currentDay = Math.max(1, Math.min(60, parseInt(dayNum, 10) || 1));
      return this.saveDailyProgress(progress);
    },

    toggleDailyTask(dayNum, taskId, isDone) {
      const progress = this.getDailyProgress();
      if (!progress.completedTasks) progress.completedTasks = {};
      if (isDone) {
        progress.completedTasks[taskId] = getTodayString();
      } else {
        delete progress.completedTasks[taskId];
      }
      return this.saveDailyProgress(progress);
    },

    markLessonComplete(lessonId, isComplete = true) {
      const progress = this.getDailyProgress();
      if (!progress.completedLessons) progress.completedLessons = {};
      if (isComplete) {
        progress.completedLessons[lessonId] = getTodayString();
      } else {
        delete progress.completedLessons[lessonId];
      }
      return this.saveDailyProgress(progress);
    },

    isLessonComplete(lessonId) {
      const progress = this.getDailyProgress();
      return !!(progress.completedLessons && progress.completedLessons[lessonId]);
    },

    getCompletedLessons() {
      const progress = this.getDailyProgress();
      return progress.completedLessons || {};
    },

    // V2.3.0 STUDY TRACK CONFIG
    getStudyTrackConfig() {
      return getJson(KEYS.STUDY_TRACK, {
        activeTrack: 'track_60',
        dailyMinutes: 90,
        pace: 'standard'
      });
    },

    setStudyTrackConfig(config) {
      const current = this.getStudyTrackConfig();
      const updated = { ...current, ...config };
      setJson(KEYS.STUDY_TRACK, updated);
      return updated;
    },

    // V2.3.0 SPACED REPETITION QUEUE
    getRevisionQueue() {
      return getJson(KEYS.REVISION_QUEUE, []);
    },

    saveRevisionCard(card) {
      const queue = this.getRevisionQueue();
      const index = queue.findIndex(c => c.id === card.id);
      if (index >= 0) {
        queue[index] = card;
      } else {
        queue.push(card);
      }
      setJson(KEYS.REVISION_QUEUE, queue);
      return card;
    },

    updateRevisionQueue(queue) {
      setJson(KEYS.REVISION_QUEUE, queue);
      return queue;
    },

    // ACTIVE EXAM SESSION (Auto-save & crash recovery)
    getActiveSession() {
      const session = getJson(KEYS.ACTIVE_SESSION, null);
      if (!session) return null;
      // Expire session if older than 12 hours
      if (Date.now() - session.timestamp > 12 * 60 * 60 * 1000) {
        this.clearActiveSession();
        return null;
      }
      return session;
    },

    saveActiveSession(sessionState) {
      sessionState.timestamp = Date.now();
      setJson(KEYS.ACTIVE_SESSION, sessionState);
    },

    clearActiveSession() {
      try {
        localStorage.removeItem(KEYS.ACTIVE_SESSION);
      } catch (e) {}
    },

    // SETTINGS
    getSettings() {
      const defaults = {
        theme: 'light',
        fontSize: 'normal',
        scoringMode: 'official', // V3.0: fresh installs default to the OFFICIAL exam-weighted scoring (30E/30Q/40R, -0.25)
        soundEnabled: false,
        autoAdvance: true
      };
      const stored = getJson(KEYS.SETTINGS, null);
      if (!stored) return defaults;
      // legacy migration: 'modelled' was the old name for the official weighted mode
      if (stored.scoringMode === 'modelled') stored.scoringMode = 'official';
      if (!['official', 'standard'].includes(stored.scoringMode)) stored.scoringMode = 'official';
      return Object.assign(defaults, stored);
    },

    saveSettings(settings) {
      setJson(KEYS.SETTINGS, settings);
    },

    // BACKUP & RESTORE (V2.4.1 Structured Envelope & Validation)
    exportAllData() {
      const data = {};
      for (const [k, v] of Object.entries(KEYS)) {
        data[v] = getJson(v, null);
      }
      const envelope = {
        schemaVersion: "5.1.0",
        appName: "JK_BANK_CLERK_PREPARATION",
        exportTimestamp: new Date().toISOString(),
        summary: {
          profileStreak: (data[KEYS.PROFILE] && data[KEYS.PROFILE].streak) || 0,
          examHistoryCount: Array.isArray(data[KEYS.EXAM_HISTORY]) ? data[KEYS.EXAM_HISTORY].length : 0,
          mistakesCount: data[KEYS.MISTAKES] ? Object.keys(data[KEYS.MISTAKES]).length : 0,
          bookmarksCount: data[KEYS.BOOKMARKS] ? Object.keys(data[KEYS.BOOKMARKS]).length : 0,
          studyMaterialChaptersRead: data['jkb_sm_progress_v240'] ? Object.keys(data['jkb_sm_progress_v240']).length : 0,
          studyMaterialNotesCount: data['jkb_sm_notes_v240'] ? Object.keys(data['jkb_sm_notes_v240']).length : 0,
          savedVideosCount: data['jkb_saved_videos'] ? Object.keys(data['jkb_saved_videos']).length : 0,
          onboardingCompleted: !!data['jkb_onboarding_done']
        },
        data: data
        // V5.1.0: legacy "...data" top-level spread removed — it doubled every
        // backup's size. validateBackup accepts BOTH old spread-format files
        // and new envelope files, so old backups still restore.
      };
      return JSON.stringify(envelope, null, 2);
    },

    validateBackup(jsonString) {
      try {
        const parsed = JSON.parse(jsonString);
        if (!parsed || typeof parsed !== 'object') {
          return { valid: false, error: 'File is not a valid JSON object' };
        }
        if (parsed.schemaVersion && parsed.data) {
          if (typeof parsed.data !== 'object') {
            return { valid: false, error: 'Malformed backup data payload' };
          }
          return {
            valid: true,
            isEnvelope: true,
            schemaVersion: parsed.schemaVersion,
            timestamp: parsed.exportTimestamp || 'Unknown',
            summary: parsed.summary || {},
            data: parsed.data
          };
        }
        let matchedKeys = 0;
        for (const k of Object.values(KEYS)) {
          if (parsed[k] !== undefined) matchedKeys++;
        }
        if (matchedKeys === 0) {
          return { valid: false, error: 'JSON file does not contain recognized J&K Bank Prep backup keys' };
        }
        return {
          valid: true,
          isEnvelope: false,
          schemaVersion: 'legacy',
          timestamp: 'Legacy Backup',
          summary: {
            profileStreak: (parsed[KEYS.PROFILE] && parsed[KEYS.PROFILE].streak) || 0,
            examHistoryCount: Array.isArray(parsed[KEYS.EXAM_HISTORY]) ? parsed[KEYS.EXAM_HISTORY].length : 0,
            bookmarksCount: parsed[KEYS.BOOKMARKS] ? Object.keys(parsed[KEYS.BOOKMARKS]).length : 0
          },
          data: parsed
        };
      } catch (e) {
        return { valid: false, error: 'Corrupted or unreadable JSON: ' + e.message };
      }
    },

    importAllData(jsonString, mode = 'replace') {
      let failedCount = 0;
      const validation = this.validateBackup(jsonString);
      if (!validation.valid) {
        console.error("Backup validation failed:", validation.error);
        return { success: false, error: validation.error };
      }
      try {
        const payload = validation.data;
        if (mode === 'replace') {
          for (const [k, v] of Object.entries(KEYS)) {
            if (payload[v] !== undefined && payload[v] !== null) {
              if (!setJson(v, payload[v])) failedCount++;
            }
          }
        } else if (mode === 'merge') {
          for (const [k, v] of Object.entries(KEYS)) {
            if (payload[v] !== undefined && payload[v] !== null) {
              const current = getJson(v, null);
              if (current && typeof current === 'object' && !Array.isArray(current) && typeof payload[v] === 'object' && !Array.isArray(payload[v])) {
                if (!setJson(v, Object.assign({}, current, payload[v]))) failedCount++;
              } else if (Array.isArray(current) && Array.isArray(payload[v])) {
                // V5.1.0: id-deduplicated merge — re-importing the same backup
                // can no longer duplicate exam/drill history entries.
                const seen = new Set(current.filter(x => x && x.id).map(x => String(x.id)));
                const merged = current.concat(payload[v].filter(x => !(x && x.id && seen.has(String(x.id)))));
                if (!setJson(v, merged)) failedCount++;
              } else {
                if (!setJson(v, payload[v])) failedCount++;
              }
            }
          }
        }
        return { success: failedCount === 0, failedCount, error: failedCount > 0 ? (failedCount + ' item(s) could not be written (storage full or unavailable) — the rest of your backup was restored.') : undefined, summary: validation.summary, schemaVersion: validation.schemaVersion };
      } catch (e) {
        console.error("Failed to import data:", e);
        return { success: false, error: e.message };
      }
    },

    resetAllData() {
      for (const [k, v] of Object.entries(KEYS)) {
        localStorage.removeItem(v);
      }
    },

    // ---------- V5.1.0: canonical subject identity (public API) ----------
    canonicalSubject: canonicalSubject,
    isDiagnosticRecord: isDiagnosticRecord,
    computeStreakFromActivity: computeStreakFromActivity,
    diagnosticDaysFromHistory: diagnosticDaysFromHistory
  };
})();

if (typeof module !== 'undefined') {
  module.exports = { StorageManager };
}

if (typeof window !== 'undefined') { window.StorageManager = StorageManager; }
