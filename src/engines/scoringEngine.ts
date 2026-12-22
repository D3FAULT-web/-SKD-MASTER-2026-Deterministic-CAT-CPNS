import {
  FORMATION_CONFIGS,
  type AnswerRecord,
  type CompetitorRow,
  type Curriculum,
  type ExamMode,
  type ExamScoreReport,
  type FormationPathId,
  type QuestionItem,
  type RemediationItem,
} from '../types/skd';
import { mulberry32, randInt } from './deterministic';

/**
 * Official BKN CAT tie-breaker comparator:
 * 1. Total score descending
 * 2. TKP score descending
 * 3. TIU score descending
 * 4. TWK score descending
 */
export function compareCandidates(
  a: { total: number; tkp: number; tiu: number; twk: number },
  b: { total: number; tkp: number; tiu: number; twk: number }
): number {
  if (b.total !== a.total) return b.total - a.total;
  if (b.tkp !== a.tkp) return b.tkp - a.tkp;
  if (b.tiu !== a.tiu) return b.tiu - a.tiu;
  return b.twk - a.twk;
}

export function evaluateExam(params: {
  questions: QuestionItem[];
  answers: Record<string, AnswerRecord>;
  formationId: FormationPathId;
  curriculum: Curriculum;
  examMode: ExamMode;
  subtopicLabel?: string;
  totalDurationSeconds: number;
  timeUsedSeconds: number;
}): ExamScoreReport {
  const {
    questions,
    answers,
    formationId,
    curriculum,
    examMode,
    subtopicLabel,
    totalDurationSeconds,
    timeUsedSeconds,
  } = params;

  const cfg = FORMATION_CONFIGS[formationId];

  let twkCorrect = 0;
  let twkTotal = 0;
  let tiuCorrect = 0;
  let tiuTotal = 0;
  let tkpScore = 0;
  let tkpOptimalCount = 0;
  let tkpTotal = 0;
  let answeredCount = 0;
  let flaggedCount = 0;

  const questionTimings: ExamScoreReport['slowestQuestions'] = [];

  questions.forEach((q, idx) => {
    const rec = answers[q.id];
    const selected = rec?.selectedLetter ?? null;
    const spent = rec?.timeSpentSeconds ?? 0;
    if (selected) answeredCount++;
    if (rec?.isFlagged) flaggedCount++;

    let isCorrectOrOptimal = false;
    if (q.category === 'TWK') {
      twkTotal++;
      if (selected && selected === q.correct_letter) {
        twkCorrect++;
        isCorrectOrOptimal = true;
      }
    } else if (q.category === 'TIU') {
      tiuTotal++;
      if (selected && selected === q.correct_letter) {
        tiuCorrect++;
        isCorrectOrOptimal = true;
      }
    } else {
      tkpTotal++;
      if (selected && q.tkp_weights) {
        const w = q.tkp_weights[selected] ?? 0;
        tkpScore += w;
        if (w === 5) {
          tkpOptimalCount++;
          isCorrectOrOptimal = true;
        }
      }
    }

    questionTimings.push({
      index: idx + 1,
      questionId: q.id,
      category: q.category,
      subtopic: q.subtopic,
      timeSpentSeconds: spent,
      isCorrectOrOptimal,
    });
  });

  const twkScore = twkCorrect * 5;
  const twkMax = twkTotal * 5;
  const tiuScore = tiuCorrect * 5;
  const tiuMax = tiuTotal * 5;
  const tkpMax = tkpTotal * 5;
  const totalScore = twkScore + tiuScore + tkpScore;
  const totalMax = twkMax + tiuMax + tkpMax;

  // Passing grade check (scaled proportionally if partial subtopic drill)
  const isFullExam = questions.length >= 100;
  const twkPassed =
    cfg.isCompetitiveOnly || cfg.twkMin === null
      ? true
      : isFullExam
      ? twkScore >= cfg.twkMin
      : twkMax > 0
      ? twkScore >= Math.round((cfg.twkMin / 150) * twkMax)
      : true;
  const tiuPassed =
    cfg.isCompetitiveOnly || cfg.tiuMin === null
      ? true
      : isFullExam
      ? tiuScore >= cfg.tiuMin
      : tiuMax > 0
      ? tiuScore >= Math.round((cfg.tiuMin / 175) * tiuMax)
      : true;
  const tkpPassed =
    cfg.isCompetitiveOnly || cfg.tkpMin === null
      ? true
      : isFullExam
      ? tkpScore >= cfg.tkpMin
      : tkpMax > 0
      ? tkpScore >= Math.round((cfg.tkpMin / 225) * tkpMax)
      : true;
  const cumulativePassed =
    cfg.isCompetitiveOnly || cfg.cumulativeMin === null
      ? true
      : isFullExam
      ? totalScore >= cfg.cumulativeMin
      : totalMax > 0
      ? totalScore >= Math.round((cfg.cumulativeMin / 550) * totalMax)
      : true;

  const overallPassed = twkPassed && tiuPassed && tkpPassed && cumulativePassed;

  // Deterministic 3x Formasi SKB Ranking Simulation (1 formasi = top 3 P/L)
  const formationQuota = 1;
  const skbSlots = formationQuota * 3;
  const rng = mulberry32(totalScore * 31 + twkScore * 7 + tiuScore * 13 + tkpScore * 3 + 901);

  const syntheticNames = [
    'Peserta A. Pratama',
    'Peserta N. Safitri',
    'Peserta R. Hidayat',
    'Peserta D. Anggraini',
    'Peserta B. Santoso',
    'Peserta S. Lestari',
  ];

  // Scale benchmarks nicely to current exam max score
  const scaleRatio = totalMax > 0 ? totalMax / 550 : 1;
  const peers = syntheticNames.map((name, i) => {
    const baseTwk = Math.round((85 + randInt(rng, -15, 25) + (i === 0 ? 15 : 0)) * (twkMax / 150 || scaleRatio));
    const baseTiu = Math.round((105 + randInt(rng, -20, 30) + (i === 1 ? 10 : 0)) * (tiuMax / 175 || scaleRatio));
    const baseTkp = Math.round((180 + randInt(rng, -12, 18) - i * 3) * (tkpMax / 225 || scaleRatio));
    const clampedTwk = Math.min(twkMax, Math.max(0, Math.round(baseTwk / 5) * 5));
    const clampedTiu = Math.min(tiuMax, Math.max(0, Math.round(baseTiu / 5) * 5));
    const clampedTkp = Math.min(tkpMax, Math.max(0, baseTkp));
    const peerTotal = clampedTwk + clampedTiu + clampedTkp;

    const peerPg =
      cfg.isCompetitiveOnly ||
      ((cfg.twkMin === null || twkMax === 0 || clampedTwk >= Math.round((cfg.twkMin / 150) * twkMax)) &&
        (cfg.tiuMin === null || tiuMax === 0 || clampedTiu >= Math.round((cfg.tiuMin / 175) * tiuMax)) &&
        (cfg.tkpMin === null || tkpMax === 0 || clampedTkp >= Math.round((cfg.tkpMin / 225) * tkpMax)) &&
        (cfg.cumulativeMin === null || totalMax === 0 || peerTotal >= Math.round((cfg.cumulativeMin / 550) * totalMax)));

    return {
      name,
      isUser: false,
      twk: clampedTwk,
      tiu: clampedTiu,
      tkp: clampedTkp,
      total: peerTotal,
      pgPassed: peerPg,
    };
  });

  // Ensure at least one deliberate tie-breaker demo peer if user passes, close to user score
  if (overallPassed && peers.length >= 6 && totalScore > 0) {
    const tieTkp = Math.max(0, Math.min(tkpMax, tkpScore - 5));
    const tieTiu = Math.max(0, Math.min(tiuMax, tiuScore + 5));
    const tieTotal = twkScore + tieTiu + tieTkp;
    if (tieTotal === totalScore && tieTkp !== tkpScore) {
      peers[5] = {
        ...peers[5],
        name: 'Peserta Pembanding (Skor Sama)',
        twk: twkScore,
        tiu: tieTiu,
        tkp: tieTkp,
        total: tieTotal,
        pgPassed: true,
      };
    }
  }

  const allCandidates = [
    ...peers,
    {
      name: 'Anda (Peserta CAT)',
      isUser: true,
      twk: twkScore,
      tiu: tiuScore,
      tkp: tkpScore,
      total: totalScore,
      pgPassed: overallPassed,
    },
  ].sort((a, b) => {
    if (a.pgPassed !== b.pgPassed) return a.pgPassed ? -1 : 1;
    return compareCandidates(a, b);
  });

  const rows: CompetitorRow[] = allCandidates.map((c, idx) => {
    const rank = idx + 1;
    const statusCode: CompetitorRow['statusCode'] = !c.pgPassed
      ? 'TL'
      : rank <= skbSlots
      ? 'P/L'
      : 'P';
    const prev = idx > 0 ? allCandidates[idx - 1] : null;
    let tieBreakNote: string | undefined;
    if (prev && prev.total === c.total && prev.pgPassed === c.pgPassed) {
      if (prev.tkp !== c.tkp) tieBreakNote = 'Tie-Break: TKP';
      else if (prev.tiu !== c.tiu) tieBreakNote = 'Tie-Break: TIU';
      else if (prev.twk !== c.twk) tieBreakNote = 'Tie-Break: TWK';
    }
    return {
      rank,
      name: c.name,
      isUser: c.isUser,
      twk: c.twk,
      tiu: c.tiu,
      tkp: c.tkp,
      total: c.total,
      pgPassed: c.pgPassed,
      statusCode,
      tieBreakNote,
    };
  });

  const userRow = rows.find((r) => r.isUser)!;
  const slowestQuestions = [...questionTimings]
    .sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)
    .slice(0, 3);

  const avgSecondsPerQuestion =
    questions.length > 0 ? Math.round((timeUsedSeconds / questions.length) * 10) / 10 : 0;

  return {
    attemptId: `att-${Date.now()}`,
    completedAt: new Date().toISOString(),
    curriculum,
    examMode,
    subtopicLabel,
    formationId,
    totalQuestions: questions.length,
    answeredCount,
    unansweredCount: Math.max(0, questions.length - answeredCount),
    flaggedCount,
    totalDurationSeconds,
    timeUsedSeconds,
    avgSecondsPerQuestion,
    twkScore,
    twkMax,
    twkCorrect,
    twkTotal,
    twkPassed,
    tiuScore,
    tiuMax,
    tiuCorrect,
    tiuTotal,
    tiuPassed,
    tkpScore,
    tkpMax,
    tkpOptimalCount,
    tkpTotal,
    tkpPassed,
    totalScore,
    totalMax,
    cumulativePassed,
    overallPassed,
    slowestQuestions,
    rankingSimulation: {
      formationQuota,
      skbSlots,
      userRank: userRow.rank,
      userStatus: userRow.statusCode,
      rows,
    },
    answers,
    questions,
  };
}

/**
 * Extracts questions that need remediation (wrong TWK/TIU, TKP < 5, or slow > 65s).
 */
export function buildRemediationItems(report: ExamScoreReport): RemediationItem[] {
  const out: RemediationItem[] = [];
  for (const q of report.questions) {
    const rec = report.answers[q.id];
    const sel = rec?.selectedLetter ?? null;
    const spent = rec?.timeSpentSeconds ?? 0;

    let reason: RemediationItem['reason'] | null = null;
    if (q.category === 'TKP') {
      const w = sel && q.tkp_weights ? q.tkp_weights[sel] ?? 0 : 0;
      if (w < 5) reason = 'TKP_SUBOPTIMAL';
    } else if (!sel || sel !== q.correct_letter) {
      reason = 'WRONG';
    }
    if (!reason && spent > 65) {
      reason = 'SLOW';
    }

    if (reason) {
      out.push({
        question: q,
        reason,
        lastTimeSeconds: spent,
        attempts: 1,
        addedAt: report.completedAt,
      });
    }
  }
  return out;
}
