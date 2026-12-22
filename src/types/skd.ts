export type AppScreen =
  | 'AUTH'
  | 'LOBBY'
  | 'EXAM'
  | 'SCORE_REPORT'
  | 'REVIEW'
  | 'SEEDER_STUDIO'
  | 'MENTOR_HUB'
  | 'FLASHCARD';

export type UserRole = 'student' | 'admin';
export type AuthMode = 'unauthenticated' | 'cloud' | 'guest_offline';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
}

export type Curriculum = 'SKD_2026' | 'SKD_2024';
export type QuestionCategory = 'TWK' | 'TIU' | 'TKP';
export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type FormationPathId =
  | 'UMUM'
  | 'CUMLAUDE_DIASPORA'
  | 'DISABILITAS_UMUM'
  | 'DISABILITAS_NETRA'
  | 'PAPUA'
  | 'OLAHRAGAWAN';

export type MentorStyleId =
  | 'PRIVATE_AL_FAIZ'
  | 'SANG_TUTOR'
  | 'VIRACUN'
  | 'DHEDI_GHAZALI';

export type ExamMode = 'FULL_TRYOUT' | 'SUBTOPIC_FOCUS' | 'REMEDIATION_DECK';

export interface SvgShapePrimitive {
  kind:
    | 'polygon'
    | 'circle'
    | 'rect'
    | 'triangle'
    | 'diamond'
    | 'star'
    | 'cross'
    | 'arrow'
    | 'ring'
    | 'dot_cluster'
    | 'bar'
    | 'line';
  x: number;
  y: number;
  size: number;
  rotation?: number;
  fill?: 'none' | 'solid' | 'striped' | 'half' | 'accent';
  stroke?: string;
  sides?: number;
  count?: number;
  flipX?: boolean;
  flipY?: boolean;
  corners?: Array<'tl' | 'tr' | 'bl' | 'br'>;
}

export interface FiguralCellSpec {
  shapes: SvgShapePrimitive[];
  label?: string;
  highlight?: boolean;
  isQuestionMark?: boolean;
  signature: string;
}

export interface SvgSpec {
  type: 'SERIAL' | 'ANALOGY' | 'ODD_ONE_OUT' | 'MATRIX_3X3';
  promptCells: FiguralCellSpec[];
  options: Record<OptionLetter, FiguralCellSpec>;
  ruleSummary: string;
}

export interface QuestionOption {
  letter: OptionLetter;
  text: string;
  /** Only used for TKP (1..5), omitted/undefined during sanitized EXAM rendering */
  score?: number;
  /** Psychometric note for TKP options in REVIEW */
  rationale?: string;
}

export interface QuestionItem {
  id: string;
  content_hash: string;
  curriculum: Curriculum | 'BOTH';
  category: QuestionCategory;
  subtopic: string;
  difficulty: 'MUDAH' | 'SEDANG' | 'HOTS';
  stem: string;
  passage?: string;
  options: QuestionOption[];
  /** Correct letter for TWK/TIU, highest-score letter (5) for TKP */
  correct_letter: OptionLetter;
  /** Map of option letter to exact TKP weight (sum = 15) */
  tkp_weights?: Record<OptionLetter, number>;
  /** Exact deterministic explanation */
  explanation: string;
  /** Deterministic fast-track steps (< 45 seconds) */
  fast_formula: string;
  /** Common trap warning */
  trap_warning: string;
  /** Key phrase / constitution / math principle */
  keyword_anchor: string;
  /** Official source ref (Pasal UUD 1945, EYD V, KepmenPANRB, etc.) */
  source_ref: string;
  /** Optional SVG figural specification JSON */
  svg_spec?: SvgSpec | null;
  /** Optional structured data table for TIU Penalaran Induktif */
  data_table?: {
    headers: string[];
    rows: string[][];
    caption?: string;
  } | null;
  /** Unique engine tag */
  engine_source: 'TIU_ENGINE' | 'TWK_ENGINE' | 'TKP_ENGINE' | 'IMPORT_JSON' | 'IMPORT_CSV' | 'IMPORT_REGEX';
}

/** Sanitized question sent into EXAM DOM so ZERO answers/weights can leak */
export interface SanitizedExamQuestion {
  id: string;
  content_hash: string;
  curriculum: Curriculum | 'BOTH';
  category: QuestionCategory;
  subtopic: string;
  difficulty: 'MUDAH' | 'SEDANG' | 'HOTS';
  stem: string;
  passage?: string;
  options: Array<{ letter: OptionLetter; text: string }>;
  svg_spec?: SvgSpec | null;
  data_table?: {
    headers: string[];
    rows: string[][];
    caption?: string;
  } | null;
}

export interface AnswerRecord {
  questionId: string;
  selectedLetter: OptionLetter | null;
  isFlagged: boolean;
  timeSpentSeconds: number;
}

export interface FormationConfig {
  id: FormationPathId;
  label: string;
  shortLabel: string;
  durationMinutes: number;
  description: string;
  twkMin: number | null;
  tiuMin: number | null;
  tkpMin: number | null;
  cumulativeMin: number | null;
  isCompetitiveOnly?: boolean;
  note: string;
}

export interface CompetitorRow {
  rank: number;
  name: string;
  isUser: boolean;
  twk: number;
  tiu: number;
  tkp: number;
  total: number;
  pgPassed: boolean;
  statusCode: 'P/L' | 'P' | 'TL';
  tieBreakNote?: string;
}

export interface ExamScoreReport {
  attemptId: string;
  completedAt: string;
  curriculum: Curriculum;
  examMode: ExamMode;
  subtopicLabel?: string;
  formationId: FormationPathId;
  totalQuestions: number;
  answeredCount: number;
  unansweredCount: number;
  flaggedCount: number;
  totalDurationSeconds: number;
  timeUsedSeconds: number;
  avgSecondsPerQuestion: number;
  twkScore: number;
  twkMax: number;
  twkCorrect: number;
  twkTotal: number;
  twkPassed: boolean;
  tiuScore: number;
  tiuMax: number;
  tiuCorrect: number;
  tiuTotal: number;
  tiuPassed: boolean;
  tkpScore: number;
  tkpMax: number;
  tkpOptimalCount: number;
  tkpTotal: number;
  tkpPassed: boolean;
  totalScore: number;
  totalMax: number;
  cumulativePassed: boolean;
  overallPassed: boolean;
  slowestQuestions: Array<{
    index: number;
    questionId: string;
    category: QuestionCategory;
    subtopic: string;
    timeSpentSeconds: number;
    isCorrectOrOptimal: boolean;
  }>;
  rankingSimulation: {
    formationQuota: number;
    skbSlots: number;
    userRank: number;
    userStatus: 'P/L' | 'P' | 'TL';
    rows: CompetitorRow[];
  };
  /** Stored snapshot so REVIEW can inspect exact answers deterministically */
  answers: Record<string, AnswerRecord>;
  questions: QuestionItem[];
}

export interface RemediationItem {
  question: QuestionItem;
  reason: 'WRONG' | 'TKP_SUBOPTIMAL' | 'SLOW';
  lastTimeSeconds: number;
  attempts: number;
  addedAt: string;
}

export interface BankStats {
  total: number;
  twk: number;
  tiu: number;
  tkp: number;
  skd2026: number;
  skd2024: number;
  source: 'supabase' | 'local';
}

export interface SupabaseSettings {
  url: string;
  anonKey: string;
  enabled: boolean;
}

export interface MentorProfile {
  id: MentorStyleId;
  name: string;
  channelHandle: string;
  youtubeUrl: string;
  focusLabel: string;
  toneSummary: string;
  bestFor: string;
  signatureSteps: string[];
  accentColor: string;
}

export interface FlashcardItem {
  id: string;
  category:
    | 'UUD_1945'
    | 'EMPAT_KONSENSUS'
    | 'EYD_V'
    | 'CHEAT_SHEET_TIU'
    | 'TKP_SKOR_5';
  title: string;
  frontPrompt: string;
  backAnswer: string;
  mnemonic: string;
  sourceRef: string;
}

export const FORMATION_CONFIGS: Record<FormationPathId, FormationConfig> = {
  UMUM: {
    id: 'UMUM',
    label: 'Umum',
    shortLabel: 'Umum',
    durationMinutes: 100,
    description: 'Ambang batas resmi tiap subtes sesuai KepmenPANRB 2026.',
    twkMin: 65,
    tiuMin: 80,
    tkpMin: 166,
    cumulativeMin: null,
    note: 'Wajib memenuhi TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166.',
  },
  CUMLAUDE_DIASPORA: {
    id: 'CUMLAUDE_DIASPORA',
    label: 'Cumlaude & Diaspora',
    shortLabel: 'Cumlaude',
    durationMinutes: 100,
    description: 'Nilai kumulatif SKD minimal 311 dengan syarat minimum TIU.',
    twkMin: null,
    tiuMin: 85,
    tkpMin: null,
    cumulativeMin: 311,
    note: 'Kumulatif ≥ 311 dan TIU ≥ 85 (TWK & TKP tanpa ambang individual).',
  },
  DISABILITAS_UMUM: {
    id: 'DISABILITAS_UMUM',
    label: 'Disabilitas (100 mnt)',
    shortLabel: 'Disabilitas',
    durationMinutes: 100,
    description: 'Formasi disabilitas non-sensorik netra.',
    twkMin: null,
    tiuMin: 60,
    tkpMin: null,
    cumulativeMin: 286,
    note: 'Kumulatif ≥ 286 dan TIU ≥ 60.',
  },
  DISABILITAS_NETRA: {
    id: 'DISABILITAS_NETRA',
    label: 'Disabilitas Sensorik Netra (130 mnt)',
    shortLabel: 'Netra (130m)',
    durationMinutes: 130,
    description: 'Durasi 130 menit dengan dukungan Audio CAT (id-ID).',
    twkMin: null,
    tiuMin: 60,
    tkpMin: null,
    cumulativeMin: 286,
    note: 'Durasi 130 menit · Kumulatif ≥ 286 dan TIU ≥ 60.',
  },
  PAPUA: {
    id: 'PAPUA',
    label: 'Putra/Putri Papua',
    shortLabel: 'Papua',
    durationMinutes: 100,
    description: 'Afirmasi Putra/Putri Papua.',
    twkMin: null,
    tiuMin: 60,
    tkpMin: null,
    cumulativeMin: 286,
    note: 'Kumulatif ≥ 286 dan TIU ≥ 60.',
  },
  OLAHRAGAWAN: {
    id: 'OLAHRAGAWAN',
    label: 'Olahragawan Berprestasi',
    shortLabel: 'Olahragawan',
    durationMinutes: 100,
    description: 'Evaluasi skor kompetitif kelompok tanpa ambang batas tetap.',
    twkMin: null,
    tiuMin: null,
    tkpMin: null,
    cumulativeMin: null,
    isCompetitiveOnly: true,
    note: 'Pemeringkatan kompetitif dalam kelompok formasi.',
  },
};

export const OPTION_LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D', 'E'];
