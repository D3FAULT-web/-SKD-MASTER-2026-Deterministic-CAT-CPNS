import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
  Users,
  XCircle,
} from 'lucide-react';
import {
  FORMATION_CONFIGS,
  type BankStats,
  type Curriculum,
  type ExamMode,
  type ExamScoreReport,
  type FormationPathId,
  type MentorStyleId,
  type QuestionCategory,
  type RemediationItem,
} from '../types/skd';
import { MENTOR_PROFILES } from '../engines/mentorTemplates';
import { formatDurationReadable } from '../engines/deterministic';

interface LobbyViewProps {
  curriculum: Curriculum;
  onCurriculumChange: (c: Curriculum) => void;
  formationId: FormationPathId;
  onFormationChange: (id: FormationPathId) => void;
  mentorStyle: MentorStyleId;
  onMentorStyleChange: (id: MentorStyleId) => void;
  bankStats: BankStats;
  remediationItems: RemediationItem[];
  attemptHistory: ExamScoreReport[];
  isLoadingExam: boolean;
  isAdmin: boolean;
  onStartExam: (mode: ExamMode, subtopic?: { category: QuestionCategory; label: string; count: number }) => void;
  onOpenPastReport: (report: ExamScoreReport) => void;
  onNavigate: (screen: 'SEEDER_STUDIO' | 'MENTOR_HUB' | 'FLASHCARD') => void;
}

const SUBTOPIC_PRESETS: Array<{ category: QuestionCategory; label: string; desc: string; count: number }> = [
  { category: 'TWK', label: 'UUD 1945 & Lembaga Negara', desc: 'Pasal kunci amandemen I–IV & wewenang MA/MK/KY', count: 15 },
  { category: 'TWK', label: 'Pancasila & Integritas', desc: 'Butir pengamalan sila & 9 nilai integritas KPK', count: 15 },
  { category: 'TWK', label: 'Bahasa Indonesia & EYD V', desc: 'Kata baku KBBI, kalimat efektif & refleksi paragraf', count: 15 },
  { category: 'TIU', label: 'Berhitung Cepat & Deret', desc: 'Aljabar, pecahan campuran, persen & 6 pola deret', count: 15 },
  { category: 'TIU', label: 'Perbandingan & Soal Cerita', desc: 'P, Q, R (3 variabel), kecepatan, pekerja, diskon ganda', count: 15 },
  { category: 'TIU', label: 'Figural SVG & Matriks 3×3', desc: 'Serial, analogi, ketidaksamaan & matriks rotasi', count: 15 },
  { category: 'TIU', label: 'Silogisme & Analitis', desc: 'Modus Ponens/Tollens, De Morgan & constraint solver', count: 15 },
  { category: 'TKP', label: 'Adaptasi TIK & Pelayanan', desc: 'Keamanan siber, transformasi digital & layanan inklusif', count: 15 },
  { category: 'TKP', label: 'Anti-Radikalisme & Sosbud', desc: 'Moderasi, jejaring lintas unit & profesionalisme', count: 15 },
];

export const LobbyView: React.FC<LobbyViewProps> = ({
  curriculum,
  onCurriculumChange,
  formationId,
  onFormationChange,
  mentorStyle,
  onMentorStyleChange,
  bankStats,
  remediationItems,
  attemptHistory,
  isLoadingExam,
  isAdmin,
  onStartExam,
  onOpenPastReport,
  onNavigate,
}) => {
  const [selectedMode, setSelectedMode] = useState<ExamMode>('FULL_TRYOUT');
  const [selectedSubtopic, setSelectedSubtopic] = useState(SUBTOPIC_PRESETS[5]);
  const cfg = FORMATION_CONFIGS[formationId];

  const handleLaunch = () => {
    if (selectedMode === 'FULL_TRYOUT') {
      onStartExam('FULL_TRYOUT');
    } else if (selectedMode === 'SUBTOPIC_FOCUS') {
      onStartExam('SUBTOPIC_FOCUS', {
        category: selectedSubtopic.category,
        label: selectedSubtopic.label,
        count: selectedSubtopic.count,
      });
    } else if (remediationItems.length > 0) {
      onStartExam('REMEDIATION_DECK');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:py-8">
      {/* Primary Hero Split — Single dominant visual anchor */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span>KepmenPANRB No. 674/2026 &amp; Arsip No. 321/2024</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>100% Deterministik Tanpa LLM</span>
            </p>
            <h1 className="mt-3 max-w-xl font-display text-3xl font-extrabold tracking-tight text-[#0F2942] sm:text-4xl [text-wrap:balance]">
              Simulasi CAT SKD CPNS 2026 &amp; Arsip 2024
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Bank soal terkomputasi eksak untuk TWK, TIU Numerik/Figural SVG/Logika, dan matriks psikometrik TKP dengan alur anti-bocor jawaban serta skoring resmi BKN.
            </p>

            {/* Curriculum Selector */}
            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold text-slate-700">Pilih Kurikulum Ujian</p>
              <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto" role="tablist" aria-label="Pilih kurikulum">
                <button
                  type="button"
                  role="tab"
                  aria-selected={curriculum === 'SKD_2026'}
                  onClick={() => onCurriculumChange('SKD_2026')}
                  className={`min-h-[42px] flex-1 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:flex-none sm:text-sm whitespace-nowrap ${
                    curriculum === 'SKD_2026'
                      ? 'bg-white text-[#0F2942] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  SKD 2026 (Terbaru)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={curriculum === 'SKD_2024'}
                  onClick={() => onCurriculumChange('SKD_2024')}
                  className={`min-h-[42px] flex-1 cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:flex-none sm:text-sm whitespace-nowrap ${
                    curriculum === 'SKD_2024'
                      ? 'bg-white text-[#0F2942] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  Arsip Full SKD 2024
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {curriculum === 'SKD_2026'
                  ? '30 TWK (Empat Konsensus & Evaluasi Paragraf) · 35 TIU (Matriks 3×3, P-Q-R & Induktif) · 45 TKP (Adaptasi TIK)'
                  : '30 TWK (Pilar Negara & Bahasa Negara EYD V) · 35 TIU (Analogi Kata & Ketidaksamaan Gambar) · 45 TKP'}
              </p>
            </div>
          </div>

          {/* Primary Launch Control */}
          <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-[#0F2942]">{cfg.label}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{cfg.durationMinutes} Menit</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">
                {selectedMode === 'FULL_TRYOUT'
                  ? '110 Soal'
                  : selectedMode === 'SUBTOPIC_FOCUS'
                  ? `${selectedSubtopic.count} Soal`
                  : `${remediationItems.length} Soal`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLaunch}
              disabled={isLoadingExam || (selectedMode === 'REMEDIATION_DECK' && remediationItems.length === 0)}
              className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#173A5C] disabled:cursor-not-allowed disabled:bg-slate-300 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {isLoadingExam
                ? 'Menyiapkan Soal...'
                : selectedMode === 'FULL_TRYOUT'
                ? 'Mulai Tryout Penuh 110 Soal'
                : selectedMode === 'SUBTOPIC_FOCUS'
                ? 'Mulai Latihan Fokus'
                : 'Ulangi Remediation Deck'}
            </button>
          </div>
        </div>

        {/* Right Panel: Mode & Passing Grade Snapshot */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F2942]">Mode Latihan</h2>
            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedMode('FULL_TRYOUT')}
                className={`flex min-h-[58px] w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  selectedMode === 'FULL_TRYOUT'
                    ? 'border-[#0F2942] bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#0F2942]">Tryout CAT Penuh (110 Soal)</p>
                  <p className="text-xs text-slate-500">30 TWK · 35 TIU · 45 TKP · Timer resmi &amp; ranking P/L</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('SUBTOPIC_FOCUS')}
                className={`flex min-h-[58px] w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  selectedMode === 'SUBTOPIC_FOCUS'
                    ? 'border-[#0F2942] bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <Target className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#0F2942]">Latihan Fokus per Subtopik</p>
                  <p className="text-xs text-slate-500">Drill 15 soal terarah (mis. Matriks 3×3 atau EYD V)</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('REMEDIATION_DECK')}
                className={`flex min-h-[58px] w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                  selectedMode === 'REMEDIATION_DECK'
                    ? 'border-[#0F2942] bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[#0F2942]">
                    Smart Remediation Deck{' '}
                    <span className="font-mono text-xs font-normal text-slate-500 tabular-nums">
                      ({remediationItems.length} soal)
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Otomatis mengulang soal salah, TKP &lt; 5, atau lambat &gt; 65 dtk
                  </p>
                </div>
              </button>
            </div>

            {selectedMode === 'SUBTOPIC_FOCUS' && (
              <div className="mt-4">
                <label htmlFor="subtopic-select" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Pilih Subtopik Fokus
                </label>
                <select
                  id="subtopic-select"
                  value={selectedSubtopic.label}
                  onChange={(e) => {
                    const found = SUBTOPIC_PRESETS.find((s) => s.label === e.target.value);
                    if (found) setSelectedSubtopic(found);
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
                >
                  {SUBTOPIC_PRESETS.map((s) => (
                    <option key={s.label} value={s.label}>
                      [{s.category}] {s.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-slate-500">{selectedSubtopic.desc}</p>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center">
            <div>
              <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                {bankStats.source === 'supabase' ? bankStats.twk.toLocaleString('id-ID') : '3.500+'}
              </p>
              <p className="text-[11px] text-slate-500">Kombinasi TWK</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                {bankStats.source === 'supabase' ? bankStats.tiu.toLocaleString('id-ID') : '12.000+'}
              </p>
              <p className="text-[11px] text-slate-500">Kombinasi TIU</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                {bankStats.source === 'supabase' ? bankStats.tkp.toLocaleString('id-ID') : '4.500+'}
              </p>
              <p className="text-[11px] text-slate-500">Kombinasi TKP</p>
            </div>
          </div>
        </div>
      </section>

      {/* Jalur Formasi & Ambang Batas Resmi 2026 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2942]">
              Jalur Formasi &amp; Passing Grade Resmi 2026
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Menentukan durasi timer CAT (100 mnt / 130 mnt Netra) dan kriteria kelulusan pada rapor nilai.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-600">{cfg.note}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(FORMATION_CONFIGS).map((f) => {
            const active = f.id === formationId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onFormationChange(f.id)}
                className={`flex min-h-[76px] cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#0F2942] bg-[#0F2942] text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold">{f.label}</span>
                  <span className={`font-mono text-xs tabular-nums ${active ? 'text-sky-200' : 'text-slate-500'}`}>
                    {f.durationMinutes}m
                  </span>
                </div>
                <p className={`mt-1.5 text-xs ${active ? 'text-slate-200' : 'text-slate-500'}`}>
                  {f.isCompetitiveOnly
                    ? 'Skor kompetitif kelompok'
                    : f.cumulativeMin !== null
                    ? `Kumulatif ≥ ${f.cumulativeMin} · TIU ≥ ${f.tiuMin}`
                    : `TWK ≥ ${f.twkMin} · TIU ≥ ${f.tiuMin} · TKP ≥ ${f.tkpMin}`}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gaya Penyajian Rumus Cepat Deterministik (4 Mentor) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2942]">
              Gaya Penyajian Rumus Cepat (Pembahasan)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Template pedagogis deterministik tanpa LLM untuk menyajikan trik &lt; 45 detik di layar Pembahasan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('MENTOR_HUB')}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0F2942] hover:underline whitespace-nowrap"
          >
            Buka Direktori Mentor Hub
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.values(MENTOR_PROFILES).map((m) => {
            const active = m.id === mentorStyle;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onMentorStyleChange(m.id)}
                className={`flex min-h-[96px] cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#0F2942] bg-slate-50 ring-1 ring-[#0F2942]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <p className="font-display text-sm font-bold text-[#0F2942]">{m.name}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500">{m.focusLabel}</p>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{m.toneSummary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Tools + Riwayat Tryout */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
          <button
            type="button"
            onClick={() => onNavigate('FLASHCARD')}
            className="flex min-h-[120px] cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F2942]/40"
          >
            <BookOpen className="h-5 w-5 text-[#0F2942]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0F2942]">Klinik Flashcard</h3>
              <p className="mt-1 text-xs text-slate-500">
                UUD 1945, Empat Konsensus, EYD V, Cheat Sheet TIU &amp; Skor 5 TKP.
              </p>
            </div>
          </button>

          {isAdmin ? (
            <button
              type="button"
              onClick={() => onNavigate('SEEDER_STUDIO')}
              className="flex min-h-[120px] cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F2942]/40"
            >
              <Layers className="h-5 w-5 text-[#0F2942]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2942]">Seeder Studio (Admin)</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Generate hingga 20.000 soal, Impor JSON/CSV &amp; Parser Regex.
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('MENTOR_HUB')}
              className="flex min-h-[120px] cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#0F2942]/40"
            >
              <Users className="h-5 w-5 text-[#0F2942]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold text-[#0F2942]">Mentor Hub</h3>
                <p className="mt-1 text-xs text-slate-500">
                  4 channel YouTube resmi &amp; gaya penyajian rumus cepat deterministik.
                </p>
              </div>
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[#0F2942]">Riwayat Tryout Terakhir</h2>
          {attemptHistory.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center">
              <Clock className="h-6 w-6 text-slate-300" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-600">Belum ada riwayat ujian</p>
              <p className="mt-1 text-xs text-slate-400">
                Selesaikan satu simulasi untuk melihat rapor skor dan simulasi ranking P/L.
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {attemptHistory.slice(0, 4).map((att) => (
                <div key={att.attemptId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F2942]">
                      {att.curriculum === 'SKD_2026' ? 'SKD 2026' : 'SKD 2024'}
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-mono tabular-nums">{att.totalScore}/{att.totalMax}</span>
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      TWK {att.twkScore} · TIU {att.tiuScore} · TKP {att.tkpScore} ·{' '}
                      {formatDurationReadable(att.timeUsedSeconds)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        att.overallPassed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {att.overallPassed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {att.rankingSimulation.userStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenPastReport(att)}
                      className="min-h-[36px] cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                    >
                      Lihat Rapor
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
