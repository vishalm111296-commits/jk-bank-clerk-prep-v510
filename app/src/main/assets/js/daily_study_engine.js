/**
 * J&K Bank Banking Associate (Clerk) Preparation Platform V2.4.1
 * Daily Study Centre & Learning Management Engine
 * Complete integration with Daily Study Curriculum, 36 Educational Lessons,
 * Formula Book, SM-2 Spaced Repetition, and 1,530-Question Exam Bank.
 * 100% Offline, zero external dependencies.
 */

const DailyStudyEngine = (function () {
  // Helper: Date string YYYY-MM-DD
  function getTodayStr() {
    return new Date().toISOString().split('T')[0];
  }

  function addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }

  // Safe accessor for Lessons array
  function getAllLessonsList() {
    if (typeof DAILY_LESSONS_DATA === 'undefined') return [];
    if (Array.isArray(DAILY_LESSONS_DATA)) return DAILY_LESSONS_DATA;
    if (DAILY_LESSONS_DATA.lessons && Array.isArray(DAILY_LESSONS_DATA.lessons)) return DAILY_LESSONS_DATA.lessons;
    if (typeof DAILY_LESSONS_DATA === 'object') return Object.values(DAILY_LESSONS_DATA);
    return [];
  }

  // Safe accessor for Curriculum
  function getCurriculumObj() {
    if (typeof DAILY_STUDY_CURRICULUM !== 'undefined') return DAILY_STUDY_CURRICULUM;
    return { phases: [], tracks: {}, days: [] };
  }

  // Safe accessor for Formula Book
  function getFormulaData() {
    if (typeof FORMULA_BOOK_DATA !== 'undefined') return FORMULA_BOOK_DATA;
    return { categories: [], topics: [] };
  }

  // Lookup question object from EXAM_DATA by QID
  function findQuestionInExamData(qid) {
    if (typeof EXAM_DATA === 'undefined') return null;
    for (const [testKey, testObj] of Object.entries(EXAM_DATA)) {
      if (!testObj || !testObj.questions) continue;
      const found = testObj.questions.find(q => q.id === qid);
      if (found) {
        return { ...found, testKey };
      }
    }
    return null;
  }

  // --- 1. TRACK & DAY NAVIGATION ---
  function getActiveTrack() {
    const config = StorageManager.getStudyTrackConfig();
    const trackId = config.activeTrack || 'track_60';
    const curr = getCurriculumObj();
    if (curr.tracks && curr.tracks[trackId]) {
      return curr.tracks[trackId];
    }
    return {
      id: 'track_60',
      name: '60-Day Complete Daily Master Curriculum (Recommended)',
      durationDays: 60,
      targetMinutesPerDay: 90
    };
  }

  function setActiveTrack(trackId) {
    const curr = getCurriculumObj();
    if (curr.tracks && curr.tracks[trackId]) {
      StorageManager.setStudyTrackConfig({ activeTrack: trackId });
      return curr.tracks[trackId];
    }
    return getActiveTrack();
  }

  function getCurrentDay() {
    const progress = StorageManager.getDailyProgress();
    const activeTrack = getActiveTrack();
    const maxDays = activeTrack.durationDays || 60;
    const day = progress.currentDay || 1;
    return Math.max(1, Math.min(maxDays, day));
  }

  function setCurrentDay(dayNum) {
    const activeTrack = getActiveTrack();
    const maxDays = activeTrack.durationDays || 60;
    const validatedDay = Math.max(1, Math.min(maxDays, parseInt(dayNum, 10) || 1));
    StorageManager.setDailyStudyDay(validatedDay);
    return validatedDay;
  }

  function getPhases() {
    const curr = getCurriculumObj();
    return curr.phases || [];
  }

  function getAllDays() {
    const curr = getCurriculumObj();
    const all = curr.days || [];
    const track = getActiveTrack();
    if (track.id === 'track_30') {
      return all.slice(0, 30);
    }
    return all;
  }

  function getDayData(dayNum) {
    const days = getAllDays();
    const num = parseInt(dayNum, 10) || 1;
    const found = days.find(d => d.day === num);
    return found || days[0] || null;
  }

  // --- 2. TASK COMPLETION & STATUS ---
  function getDayCompletionStatus(dayNum) {
    const day = getDayData(dayNum);
    if (!day || !day.checklist || day.checklist.length === 0) {
      return { completed: 0, total: 0, percent: 0, isDone: false };
    }
    const progress = StorageManager.getDailyProgress();
    const completedTasks = progress.completedTasks || {};
    let completed = 0;
    day.checklist.forEach(t => {
      if (completedTasks[t.id]) completed++;
    });
    const total = day.checklist.length;
    const percent = Math.round((completed / total) * 100);
    return {
      completed,
      total,
      percent,
      isDone: (completed === total && total > 0)
    };
  }

  function toggleDayTask(dayNum, taskId, isChecked) {
    StorageManager.toggleDailyTask(dayNum, taskId, isChecked);
    // If completed all tasks today, log study time and award streak
    const status = getDayCompletionStatus(dayNum);
    if (status.isDone && StorageManager.logStudySession) {
      StorageManager.logStudySession(45);
    }
    return status;
  }

  // --- 3. QUESTION DRILLS MAPPED TO DAYS & LESSONS ---
  function getQuestionsForDay(dayNum) {
    const day = getDayData(dayNum);
    if (!day) return [];

    let qids = [];
    if (day.practiceQuestionIds && day.practiceQuestionIds.length > 0) {
      qids = day.practiceQuestionIds;
    } else if (day.primaryLessonId) {
      const lesson = getLessonById(day.primaryLessonId);
      if (lesson && lesson.practiceQuestions) {
        qids = lesson.practiceQuestions;
      }
    }

    const questions = [];
    for (const qid of qids) {
      const q = findQuestionInExamData(qid);
      if (q) questions.push(q);
    }
    return questions;
  }

  function getQuestionsForLesson(lessonId) {
    const lesson = getLessonById(lessonId);
    if (!lesson) return [];

    const qids = lesson.practiceQuestions || [];
    const questions = [];
    for (const qid of qids) {
      const q = findQuestionInExamData(qid);
      if (q) questions.push(q);
    }
    return questions;
  }

  // --- 4. MASTER LESSON ACCESSORS ---
  function getLessonsBySubject(subjectFilter) {
    const list = getAllLessonsList();
    if (!subjectFilter || subjectFilter === 'all') {
      return list;
    }
    return list.filter(l => l.subject === subjectFilter);
  }

  function getLessonById(lessonId) {
    const list = getAllLessonsList();
    return list.find(l => l.id === lessonId) || null;
  }

  function isLessonCompleted(lessonId) {
    return StorageManager.isLessonComplete(lessonId);
  }

  function markLessonCompleted(lessonId, isComplete = true) {
    StorageManager.markLessonComplete(lessonId, isComplete);
    // LOOP-4: real study event for the activity heatmap (never on app-open)
    if (isComplete) { try { StorageManager.recordActivity('lesson_completed', 1); } catch (e) { } }
    const lesson = getLessonById(lessonId);

    if (isComplete && lesson) {
      // Add or update card in Spaced Repetition queue
      const card = {
        id: `srs_${lesson.id}`,
        targetId: lesson.id,
        title: lesson.title,
        subject: lesson.subject,
        subjectTitle: lesson.subjectTitle || lesson.subject,
        addedDate: getTodayStr(),
        nextReviewDate: addDays(getTodayStr(), 1), // initial 1-day interval
        intervalDays: 1,
        repetitions: 0
      };
      StorageManager.saveRevisionCard(card);

      if (StorageManager.logStudySession) {
        StorageManager.logStudySession(lesson.estimatedMinutes || 30);
      }
    }
  }

  // --- 5. SPACED REPETITION (SM-2 INTERVAL SCHEDULER) ---
  function getSpacedRevisionQueue() {
    const queue = StorageManager.getRevisionQueue() || [];
    const today = getTodayStr();

    // Cards due today or overdue
    const due = queue.filter(card => {
      return !card.nextReviewDate || card.nextReviewDate <= today;
    });

    return {
      due,
      totalCards: queue.length
    };
  }

  function reviewCard(cardId, rating) {
    const queue = StorageManager.getRevisionQueue() || [];
    const card = queue.find(c => c.id === cardId);
    if (!card) return null;

    const today = getTodayStr();
    card.repetitions = (card.repetitions || 0) + 1;

    // Rating: 1 = Hard/Forgot, 2 = Good/Recalled, 3 = Easy/Mastered
    if (rating === 1) {
      card.intervalDays = 1;
    } else if (rating === 2) {
      if (card.intervalDays <= 1) card.intervalDays = 3;
      else if (card.intervalDays === 3) card.intervalDays = 7;
      else if (card.intervalDays === 7) card.intervalDays = 14;
      else card.intervalDays = Math.round(card.intervalDays * 1.8);
    } else if (rating === 3) {
      if (card.intervalDays <= 1) card.intervalDays = 7;
      else if (card.intervalDays <= 7) card.intervalDays = 14;
      else card.intervalDays = 30; // 30-day mastery jump
    }

    card.lastReviewedDate = today;
    card.nextReviewDate = addDays(today, card.intervalDays);

    StorageManager.saveRevisionCard(card);
    return card;
  }

  // --- 6. OVERALL SYLLABUS PROGRESS ---
  function getOverallSyllabusProgress() {
    const all = getAllLessonsList();
    const completedMap = StorageManager.getCompletedLessons() || {};

    const totalLessons = all.length;
    let completedCount = 0;

    const bySubject = {
      quantitative: { total: 0, completed: 0, percent: 0 },
      reasoning: { total: 0, completed: 0, percent: 0 },
      english: { total: 0, completed: 0, percent: 0 }
    };

    all.forEach(l => {
      const subj = l.subject;
      if (bySubject[subj]) {
        bySubject[subj].total++;
        if (completedMap[l.id]) {
          bySubject[subj].completed++;
          completedCount++;
        }
      } else if (completedMap[l.id]) {
        completedCount++;
      }
    });

    for (const s of Object.keys(bySubject)) {
      const sub = bySubject[s];
      sub.percent = sub.total > 0 ? Math.round((sub.completed / sub.total) * 100) : 0;
    }

    const overallPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

    return {
      totalLessons,
      completedCount,
      overallPercent,
      bySubject
    };
  }

  // --- 7. FORMULA BOOK INTEGRATION ---
  function getFormulaTopics(categoryFilter = 'all') {
    const data = getFormulaData();
    if (!categoryFilter || categoryFilter === 'all') {
      return data.topics || [];
    }
    return (data.topics || []).filter(t => t.category === categoryFilter);
  }

  function getFormulaTopicById(id) {
    const data = getFormulaData();
    return (data.topics || []).find(t => t.id === id) || null;
  }

  function searchFormulas(query) {
    const data = getFormulaData();
    const topics = data.topics || [];
    if (!query || !query.trim()) {
      return topics.map(t => ({ topic: t, matchedFormulas: t.formulas || [] }));
    }
    const q = query.toLowerCase().trim();
    const results = [];
    topics.forEach(t => {
      const topicMatches = (t.title && t.title.toLowerCase().includes(q)) || (t.summary && t.summary.toLowerCase().includes(q));
      const matched = (t.formulas || []).filter(f => {
        if (topicMatches) return true;
        return (f.name && f.name.toLowerCase().includes(q)) ||
               (f.formula && f.formula.toLowerCase().includes(q)) ||
               (f.note && f.note.toLowerCase().includes(q));
      });
      if (matched.length > 0) {
        results.push({ topic: t, matchedFormulas: matched });
      }
    });
    return results;
  }

  // Public Interface
  return {
    getActiveTrack,
    setActiveTrack,
    getCurrentDay,
    setCurrentDay,
    getPhases,
    getAllDays,
    getDayData,
    getDayCompletionStatus,
    toggleDayTask,
    getQuestionsForDay,
    getQuestionsForLesson,
    getLessonsBySubject,
    getLessonById,
    isLessonCompleted,
    markLessonCompleted,
    getSpacedRevisionQueue,
    reviewCard,
    getOverallSyllabusProgress,
    getFormulaTopics,
    getFormulaTopicById,
    searchFormulas
  };
})();

if (typeof module !== 'undefined') {
  module.exports = { DailyStudyEngine };
}

if (typeof window !== 'undefined') { window.DailyStudyEngine = DailyStudyEngine; }
