/**
 * J&K Bank Banking Associate Preparation Platform
 * Core Examination & Scoring Engine (Release V3.1.8)
 */

const ExamEngine = (function () {
  // Constants
  const SECTION_ORDER = ["English Language", "Quantitative Aptitude", "Reasoning Ability"];
  const SECTION_TIME_SEC = 20 * 60; // 20 minutes

  // Official J&K Bank Associate Scoring Configuration (30 English, 30 Quant, 40 Reasoning = 100 Marks)
  const WEIGHTS = {
    "English Language": { correct: 1.0, incorrect: -0.25, maxMarks: 30 },
    "Quantitative Aptitude": { correct: 30 / 35, incorrect: -(30 / 35) * 0.25, maxMarks: 30 },
    "Reasoning Ability": { correct: 40 / 35, incorrect: -(40 / 35) * 0.25, maxMarks: 40 }
  };

  /**
   * Calculate Scores for any test responses
   * @param {Array} questions - Array of question objects
   * @param {Object} responses - Map of { qid: option }
   * @param {String} scoringMode - 'official' (default) | 'standard' | 'modelled'
   */
  function calculateScore(questions, responses = {}, scoringMode = 'official') {
    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return {
        totalScore: 0,
        maxScore: 0,
        totalAttempted: 0,
        totalCorrect: 0,
        totalIncorrect: 0,
        totalUnattempted: 0,
        totalNeutralized: 0,
        accuracy: 0,
        scoringMode,
        sections: {}
      };
    }

    const isOfficial = (scoringMode === 'official' || scoringMode === 'modelled');
    let totalScore = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalUnattempted = 0;
    let totalNeutralized = 0;
    let totalNegative = 0; // V3.0.2: marks deducted by negative marking (positive number)
    let calculatedMaxScore = 0;

    const sectionBreakdown = {};

    questions.forEach((q) => {
      const section = q.section || "General";
      if (!sectionBreakdown[section]) {
        sectionBreakdown[section] = {
          attempted: 0,
          correct: 0,
          incorrect: 0,
          unattempted: 0,
          neutralized: 0,
          negative: 0, // V3.0.2: marks deducted in this section (positive number)
          score: 0,
          maxScore: 0,
          totalQuestions: 0
        };
      }
      sectionBreakdown[section].totalQuestions += 1;

      // Check if question is excluded from scoring (ambiguous, invalidated, or neutralized)
      if (q.excludedFromScoring || q.ambiguous || q.neutralized) {
        totalNeutralized += 1;
        sectionBreakdown[section].neutralized = (sectionBreakdown[section].neutralized || 0) + 1;
        return; // Excluded from evaluable max score and penalization
      }

      // Question max marks for evaluable questions
      const qMaxMark = isOfficial
        ? (WEIGHTS[section] ? WEIGHTS[section].correct : 1.0)
        : (typeof q.marks === 'number' ? q.marks : 1.0);
      calculatedMaxScore += qMaxMark;

      const chosen = responses ? responses[q.id] : null;
      if (!chosen || typeof chosen !== 'string' || !q.answer) {
        totalUnattempted += 1;
        sectionBreakdown[section].unattempted += 1;
        return;
      }

      const validOptions = q.options ? Object.keys(q.options).map(o => o.toUpperCase()) : ['A', 'B', 'C', 'D', 'E'];
      const chosenUpper = chosen.toUpperCase();
      if (!validOptions.includes(chosenUpper)) {
        // Invalid answer option treated as unattempted
        totalUnattempted += 1;
        sectionBreakdown[section].unattempted += 1;
        return;
      }

      sectionBreakdown[section].attempted += 1;
      const isCorrect = (chosenUpper === q.answer.toUpperCase());

      let delta = 0;
      if (isOfficial && WEIGHTS[section]) {
        delta = isCorrect ? WEIGHTS[section].correct : WEIGHTS[section].incorrect;
      } else {
        delta = isCorrect ? qMaxMark : -(qMaxMark * 0.25);
      }

      if (isCorrect) {
        totalCorrect += 1;
        sectionBreakdown[section].correct += 1;
      } else {
        totalIncorrect += 1;
        sectionBreakdown[section].incorrect += 1;
        totalNegative += -delta; // V3.0.2: delta is negative for wrong answers
        sectionBreakdown[section].negative += -delta;
      }

      totalScore += delta;
      sectionBreakdown[section].score += delta;
    });

    // Finalize sectional max marks and scores
    for (const [sec, data] of Object.entries(sectionBreakdown)) {
      const qWeight = isOfficial ? (WEIGHTS[sec] ? WEIGHTS[sec].correct : 1.0) : 1.0;
      const evaluableQuestions = data.totalQuestions - (data.neutralized || 0);
      data.maxScore = Number((evaluableQuestions * qWeight).toFixed(2));
      data.score = Number(data.score.toFixed(2));
      data.negative = Number((data.negative || 0).toFixed(2)); // V3.0.2
    }

    const totalAttempted = totalCorrect + totalIncorrect;
    const accuracy = totalAttempted > 0 ? ((totalCorrect / totalAttempted) * 100) : 0;

    return {
      totalScore: Number(totalScore.toFixed(2)),
      maxScore: Number(calculatedMaxScore.toFixed(2)),
      totalAttempted,
      totalCorrect,
      totalIncorrect,
      totalUnattempted,
      totalNeutralized,
      negativeMarks: Number(totalNegative.toFixed(2)), // V3.0.2: total marks deducted (positive number)
      accuracy: Number(accuracy.toFixed(1)),
      scoringMode: isOfficial ? 'official' : 'standard',
      sections: sectionBreakdown
    };
  }

  /**
   * Question Palette State
   */
  function getQuestionStatus(qid, isVisited, response, isMarked) {
    const hasResponse = !!response;
    if (isMarked && hasResponse) {
      return { code: 'ans_marked', label: 'Answered & Marked', class: 'status-ans-marked' };
    }
    if (isMarked) {
      return { code: 'marked', label: 'Marked for Review', class: 'status-marked' };
    }
    if (hasResponse) {
      return { code: 'answered', label: 'Answered', class: 'status-answered' };
    }
    if (isVisited) {
      return { code: 'not_answered', label: 'Not Answered', class: 'status-not-answered' };
    }
    return { code: 'not_visited', label: 'Not Visited', class: 'status-not-visited' };
  }

  return {
    SECTION_ORDER,
    SECTION_TIME_SEC,
    WEIGHTS,
    calculateScore,
    getQuestionStatus
  };
})();

if (typeof module !== 'undefined') {
  module.exports = { ExamEngine };
}
