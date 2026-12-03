/**
 * J&K Bank Banking Associate Preparation Platform V2.4.0
 * Study Material Library Engine & Chapter Reader Controller
 * Zero external dependencies. High performance local state.
 */

(function(window) {
  'use strict';

  const STORAGE_KEYS = {
    PROGRESS: 'jkb_sm_progress_v240',
    BOOKMARKS: 'jkb_sm_bookmarks_v240',
    NOTES: 'jkb_sm_notes_v240',
    SETTINGS: 'jkb_sm_settings_v240',
    REVISION: 'jkb_sm_revision_v240',
    MASTERY: 'jkb_sm_mastery_v405' // V4.0.5 (Mission 2 / Loop 6): real per-topic
    // practice + mastery attempts. 'Mastered' is ONLY earned through assessment
    // results (>=75% mastery accuracy over >=3 attempts), never by opening.
  };

  const DEFAULT_SETTINGS = {
    fontSize: 'medium', // small, medium, large, xlarge
    theme: 'theme-light' // theme-light, theme-sepia, theme-dark, theme-banking
  };

  function getLocalJSON(key, defaultVal) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultVal;
    } catch (e) {
      console.warn('Error reading from localStorage', key, e);
      return defaultVal;
    }
  }

  function setLocalJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn('Error writing to localStorage', key, e);
    }
  }

  const StudyMaterialEngine = {
    init: function() {
      if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
        setLocalJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      }
    },

    getCatalog: function() {
      return window.STUDY_MATERIAL_CATALOG || { subjects: [], chapters: [] };
    },

    getSubjects: function() {
      const catalog = this.getCatalog();
      return catalog.subjects || [];
    },

    getSubjectById: function(subjectId) {
      const subjects = this.getSubjects();
      return subjects.find(s => s.id === subjectId) || null;
    },

    getCategories: function(subjectId) {
      const subject = this.getSubjectById(subjectId);
      return subject ? subject.categories : [];
    },

    getAllChapters: function() {
      const catalog = this.getCatalog();
      return catalog.chapters || [];
    },

    getChaptersBySubject: function(subjectId) {
      const all = this.getAllChapters();
      return all.filter(c => c.subject === subjectId);
    },

    getChaptersByCategory: function(categoryId) {
      const all = this.getAllChapters();
      return all.filter(c => c.categoryId === categoryId);
    },

    getChapterContent: function(chapterId) {
      if (!chapterId) return null;
      let chapter = null;
      if (chapterId.startsWith('CH-ENG')) {
        const list = window.STUDY_MATERIAL_ENGLISH || [];
        chapter = list.find(c => c.id === chapterId);
      } else if (chapterId.startsWith('CH-QAT')) {
        const list = window.STUDY_MATERIAL_QUANT || [];
        chapter = list.find(c => c.id === chapterId);
      } else if (chapterId.startsWith('CH-REA')) {
        const list = window.STUDY_MATERIAL_REASONING || [];
        chapter = list.find(c => c.id === chapterId);
      }
      return chapter || null;
    },

    getAdjacentChapters: function(chapterId) {
      const all = this.getAllChapters();
      const idx = all.findIndex(c => c.id === chapterId);
      if (idx === -1) return { prevChapter: null, nextChapter: null };
      return {
        prevChapter: idx > 0 ? all[idx - 1] : null,
        nextChapter: idx < all.length - 1 ? all[idx + 1] : null
      };
    },

    searchChapters: function(query, subjectId) {
      if (!query || !query.trim()) return [];
      const q = query.toLowerCase().trim();
      let pool = this.getAllChapters();
      if (subjectId && subjectId !== 'all') {
        pool = pool.filter(c => c.subject === subjectId);
      }

      return pool.filter(c => {
        return (c.title && c.title.toLowerCase().includes(q)) ||
               (c.subtitle && c.subtitle.toLowerCase().includes(q)) ||
               (c.prerequisites && c.prerequisites.toLowerCase().includes(q));
      });
    },

    // Progress & Completion Tracking
    getProgress: function(chapterId) {
      const progressMap = getLocalJSON(STORAGE_KEYS.PROGRESS, {});
      return progressMap[chapterId] || { readPercent: 0, completed: false, lastReadAt: null, scrollPos: 0 };
    },

    saveProgress: function(chapterId, readPercent, scrollPos) {
      if (!chapterId) return;
      const progressMap = getLocalJSON(STORAGE_KEYS.PROGRESS, {});
      const existing = progressMap[chapterId] || { readPercent: 0, completed: false };
      
      const updatedPercent = Math.max(existing.readPercent || 0, Math.min(100, Math.round(readPercent)));
      const isCompleted = existing.completed || updatedPercent >= 90;

      progressMap[chapterId] = {
        readPercent: updatedPercent,
        completed: isCompleted,
        lastReadAt: new Date().toISOString(),
        scrollPos: scrollPos || 0
      };

      setLocalJSON(STORAGE_KEYS.PROGRESS, progressMap);

      if (isCompleted && !existing.completed) {
        this.scheduleChapterRevision(chapterId);
      }
      return progressMap[chapterId];
    },

    markCompleted: function(chapterId) {
      if (!chapterId) return;
      const progressMap = getLocalJSON(STORAGE_KEYS.PROGRESS, {});
      const existing = progressMap[chapterId] || {};
      progressMap[chapterId] = {
        ...existing,
        readPercent: 100,
        completed: true,
        completedAt: new Date().toISOString()
      };
      setLocalJSON(STORAGE_KEYS.PROGRESS, progressMap);
      this.scheduleChapterRevision(chapterId);
      return progressMap[chapterId];
    },

    isCompleted: function(chapterId) {
      const prog = this.getProgress(chapterId);
      return prog && prog.completed === true;
    },

    getSubjectStats: function(subjectId) {
      const chapters = this.getChaptersBySubject(subjectId);
      const total = chapters.length;
      if (total === 0) return { total: 0, completed: 0, percent: 0 };
      let completed = 0;
      chapters.forEach(c => {
        if (this.isCompleted(c.id)) completed++;
      });
      return {
        total: total,
        completed: completed,
        percent: Math.round((completed / total) * 100)
      };
    },

    getOverallStats: function() {
      const all = this.getAllChapters();
      const total = all.length;
      let completed = 0;
      all.forEach(c => {
        if (this.isCompleted(c.id)) completed++;
      });

      return {
        total: total,
        completed: completed,
        percent: total > 0 ? Math.round((completed / total) * 100) : 0,
        english: this.getSubjectStats('english'),
        quant: this.getSubjectStats('quant'),
        reasoning: this.getSubjectStats('reasoning')
      };
    },

    // Reader Settings
    getSettings: function() {
      return getLocalJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    },

    saveSettings: function(newSettings) {
      const current = this.getSettings();
      const updated = { ...current, ...newSettings };
      setLocalJSON(STORAGE_KEYS.SETTINGS, updated);
      return updated;
    },

    // Notes
    getNote: function(chapterId) {
      const notes = getLocalJSON(STORAGE_KEYS.NOTES, {});
      return notes[chapterId] || '';
    },

    saveNote: function(chapterId, text) {
      if (!chapterId) return;
      const notes = getLocalJSON(STORAGE_KEYS.NOTES, {});
      notes[chapterId] = text;
      setLocalJSON(STORAGE_KEYS.NOTES, notes);
      return text;
    },

    // Bookmarks
    getBookmarks: function() {
      return getLocalJSON(STORAGE_KEYS.BOOKMARKS, []);
    },

    addBookmark: function(chapterId, sectionTitle, snippet) {
      const bookmarks = this.getBookmarks();
      const id = 'bm_' + Date.now();
      const catalog = this.getAllChapters();
      const ch = catalog.find(c => c.id === chapterId);
      const newBm = {
        id: id,
        chapterId: chapterId,
        chapterTitle: ch ? ch.title : chapterId,
        sectionTitle: sectionTitle || 'Chapter Section',
        snippet: snippet ? snippet.substring(0, 140) + '...' : '',
        createdAt: new Date().toISOString()
      };
      bookmarks.unshift(newBm);
      setLocalJSON(STORAGE_KEYS.BOOKMARKS, bookmarks);
      return newBm;
    },

    removeBookmark: function(id) {
      let bookmarks = this.getBookmarks();
      bookmarks = bookmarks.filter(b => b.id !== id);
      setLocalJSON(STORAGE_KEYS.BOOKMARKS, bookmarks);
      return bookmarks;
    },

    // Spaced Repetition (SM-2 intervals: +1d, +3d, +7d, +14d, +30d)
    scheduleChapterRevision: function(chapterId) {
      const revisionList = getLocalJSON(STORAGE_KEYS.REVISION, []);
      const existingIdx = revisionList.findIndex(r => r.chapterId === chapterId);
      const now = new Date();
      const nextDue = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000); // 1 day interval initially

      if (existingIdx >= 0) {
        revisionList[existingIdx].repetitions = (revisionList[existingIdx].repetitions || 0) + 1;
        revisionList[existingIdx].nextDue = nextDue.toISOString();
      } else {
        revisionList.push({
          chapterId: chapterId,
          intervalDays: 1,
          repetitions: 1,
          nextDue: nextDue.toISOString(),
          lastReviewed: now.toISOString()
        });
      }
      setLocalJSON(STORAGE_KEYS.REVISION, revisionList);
    },

    getRevisionQueue: function() {
      const revisionList = getLocalJSON(STORAGE_KEYS.REVISION, []);
      const now = new Date();
      const allChapters = this.getAllChapters();

      return revisionList.map(item => {
        const ch = allChapters.find(c => c.id === item.chapterId);
        const dueDate = new Date(item.nextDue);
        const isDue = dueDate <= now;
        return {
          ...item,
          chapter: ch,
          isDue: isDue,
          dueInDays: Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        };
      }).sort((a, b) => new Date(a.nextDue) - new Date(b.nextDue));
    },

    // ---------- V4.0.5 (Mission 2 / Loop 6): mastery & practice tracking ----------
    getMasteryStats: function(chapterId) {
      const map = getLocalJSON(STORAGE_KEYS.MASTERY, {});
      return map[chapterId] || { practiceAttempts: 0, practiceCorrect: 0,
                                 masteryAttempts: 0, masteryCorrect: 0,
                                 lastAttemptAt: null, mastered: false };
    },

    recordMasteryAttempt: function(chapterId, isCorrect) {
      if (!chapterId) return;
      const map = getLocalJSON(STORAGE_KEYS.MASTERY, {});
      const s = map[chapterId] || { practiceAttempts: 0, practiceCorrect: 0,
                                    masteryAttempts: 0, masteryCorrect: 0,
                                    lastAttemptAt: null, mastered: false };
      s.masteryAttempts += 1;
      if (isCorrect) s.masteryCorrect += 1;
      s.lastAttemptAt = new Date().toISOString();
      s.mastered = (s.masteryAttempts >= 3) && (s.masteryCorrect / s.masteryAttempts) >= 0.75;
      map[chapterId] = s;
      setLocalJSON(STORAGE_KEYS.MASTERY, map);
      return s;
    },

    recordPracticeAttempt: function(chapterId, isCorrect) {
      if (!chapterId) return;
      const map = getLocalJSON(STORAGE_KEYS.MASTERY, {});
      const s = map[chapterId] || { practiceAttempts: 0, practiceCorrect: 0,
                                    masteryAttempts: 0, masteryCorrect: 0,
                                    lastAttemptAt: null, mastered: false };
      s.practiceAttempts += 1;
      if (isCorrect) s.practiceCorrect += 1;
      s.lastAttemptAt = new Date().toISOString();
      map[chapterId] = s;
      setLocalJSON(STORAGE_KEYS.MASTERY, map);
      return s;
    },

    getWeakChapters: function(minAttempts) {
      // chapters with real attempts and < 60% overall accuracy
      const map = getLocalJSON(STORAGE_KEYS.MASTERY, {});
      const out = [];
      Object.keys(map).forEach(id => {
        const s = map[id];
        const att = (s.masteryAttempts || 0) + (s.practiceAttempts || 0);
        const cor = (s.masteryCorrect || 0) + (s.practiceCorrect || 0);
        if (att >= (minAttempts || 3)) {
          const pct = cor / att;
          if (pct < 0.6) out.push({ chapterId: id, attempts: att, accuracy: Math.round(pct * 100) });
        }
      });
      return out.sort((a, b) => a.accuracy - b.accuracy);
    },

    recordRevisionReview: function(chapterId, quality) { // quality: 1 to 5
      const revisionList = getLocalJSON(STORAGE_KEYS.REVISION, []);
      const item = revisionList.find(r => r.chapterId === chapterId);
      if (!item) return;

      const INTERVALS = [1, 3, 7, 14, 30, 60];
      const currentIdx = INTERVALS.indexOf(item.intervalDays);
      let nextInterval = INTERVALS[0];

      if (quality >= 3) {
        if (currentIdx !== -1 && currentIdx < INTERVALS.length - 1) {
          nextInterval = INTERVALS[currentIdx + 1];
        } else {
          nextInterval = 30;
        }
      } else {
        nextInterval = 1; // Reset to 1 day on poor recall
      }

      const now = new Date();
      item.intervalDays = nextInterval;
      item.repetitions = (item.repetitions || 1) + 1;
      item.lastReviewed = now.toISOString();
      item.nextDue = new Date(now.getTime() + nextInterval * 24 * 60 * 60 * 1000).toISOString();

      setLocalJSON(STORAGE_KEYS.REVISION, revisionList);
      return item;
    }
  };

  // Export to window
  window.StudyMaterialEngine = StudyMaterialEngine;

})(window);
