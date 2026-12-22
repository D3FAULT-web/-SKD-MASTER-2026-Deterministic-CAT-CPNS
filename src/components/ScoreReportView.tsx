import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Home,
  XCircle,
} from 'lucide-react';
import { FORMATION_CONFIGS, type ExamScoreReport } from '../types/skd';
import { formatDurationReadable } from '../engines/deterministic';

interface ScoreReportViewProps {
  report: ExamScoreReport;
  onOpenReview: () => void;
  onBackToLobby: () => void;
}

export const ScoreReportView: React.FC<ScoreReportViewProps> = ({
  report,
  onOpenReview,
  onBackToLobby,
}) => {
  const cfg = FORMATION_CONFIGS[report.formationId];
  const isFullExam = report.totalQuestions >= 100;
  const paceOk = report.avgSecondsPerQuestion <= 54;

  const subtests = [
    {
      label: 'TWK',
      fullLabel: 'Tes Wawasan Kebangsaan',
      score: report.twkScore,
      max: report.twkMax,
      minLabel: cfg.twkMin !== null ? (isFullExam ? `≥ ${cfg.twkMin}` : `Prop. ≥ ${Math.round((cfg.twkMin / 150) * report.twkMax)}`) : 'Kompetitif',
      detail: `${report.twkCorrect}/${report.twkTotal} benar`,
      passed: report.twkPassed,
    },
    {
      label: 'TIU',
      fullLabel: 'Tes Inteligensi Umum',
      score: report.tiuScore,
      max: report.tiuMax,
      minLabel: cfg.tiuMin !== null ? (isFullExam ? `≥ ${cfg.tiuMin}` : `Prop. ≥ ${Math.round((cfg.tiuMin / 175) * report.tiuMax)}`) : 'Kompetitif',
      detail: `${report.tiuCorrect}/${report.tiuTotal} benar`,
      passed: report.tiuPassed,
    },
    {
      label: 'TKP',
      fullLabel: 'Tes Karakteristik Pribadi',
      score: report.tkpScore,
      max: report.tkpMax,
      minLabel: cfg.tkpMin !== null ? (isFullExam ? `≥ ${cfg.tkpMin}` : `Prop. ≥ ${Math.round((cfg.tkpMin / 225) * report.tkpMax)}`) : 'Kompetitif',
      detail: `${report.tkpOptimalCount}/${report.tkpTotal} skor 5`,
      passed: report.tkpPassed,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header Banner — Official CAT BKN Rapor */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span>Rapor Nilai Resmi CAT SKD</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{report.curriculum === 'SKD_2026' ? 'Kurikulum 2026' : 'Arsip SKD 2024'}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Formasi {cfg.label}</span>
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F2942]">
              Skor Akhir: <span className="font-mono tabular-nums">{report.totalScore}</span>
              <span className="font-mono text-xl font-medium text-slate-400">/{report.totalMax}</span>
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Waktu pengerjaan {formatDurationReadable(report.timeUsedSeconds)} dari{' '}
              {formatDurationReadable(report.totalDurationSeconds)} · Dijawab {report.answeredCount}/
              {report.totalQuestions} soal.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold ${
              report.overallPassed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {report.overallPassed ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <XCircle className="h-5 w-5" aria-hidden="true" />
            )}
            <span>
              {cfg.isCompetitiveOnly
                ? 'EVALUASI KOMPETITIF'
                : report.overallPassed
                ? `LULUS PG · Prediksi ${report.rankingSimulation.userStatus}`
                : 'TIDAK LULUS PG (TL)'}
            </span>
          </div>
        </div>

        {/* 3 Subtest Scorecards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {subtests.map((st) => {
            const pct = st.max > 0 ? Math.min(100, Math.round((st.score / st.max) * 100)) : 0;
            return (
              <div
                key={st.label}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#0F2942]">{st.label}</p>
                    <p className="text-[11px] text-slate-500">{st.fullLabel}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      st.passed ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {st.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                    {st.passed ? 'Lulus' : 'Belum'}
                  </span>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-[#0F2942] tabular-nums">
                  {st.score}
                  <span className="text-sm font-medium text-slate-400">/{st.max}</span>
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${st.passed ? 'bg-emerald-600' : 'bg-red-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-600 tabular-nums">
                  Ambang {st.minLabel} · {st.detail}
                </p>
              </div>
            );
          })}
        </div>

        {/* Mandatory Primary CTA to Unlock REVIEW */}
        <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBackToLobby}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Kembali ke Beranda
          </button>
          <button
            type="button"
            onClick={onOpenReview}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#173A5C]"
          >
            Pelajari Jawaban, Rumus Cepat &amp; Pembahasan Lengkap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Time Efficiency & Slowest Questions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#0F2942]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0F2942]">Efisiensi Waktu</h2>
          </div>
          <p className="mt-3 font-mono text-3xl font-bold text-[#0F2942] tabular-nums">
            {report.avgSecondsPerQuestion} <span className="text-sm font-medium text-slate-500">detik/soal</span>
          </p>
          <p
            className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold ${
              paceOk ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {paceOk ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {paceOk
              ? 'Sesuai target ideal CAT (≤ 54 detik/soal)'
              : 'Di atas target ideal (> 54 detik/soal)'}
          </p>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold text-slate-700">3 Soal Paling Lama Dikerjakan</h3>
            <div className="mt-2.5 space-y-2">
              {report.slowestQuestions.map((sq) => (
                <div
                  key={sq.questionId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">
                      No. {sq.index} · {sq.category}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{sq.subtopic}</p>
                  </div>
                  <span
                    className={`shrink-0 font-mono font-bold tabular-nums ${
                      sq.timeSpentSeconds > 60 ? 'text-amber-700' : 'text-slate-700'
                    }`}
                  >
                    {sq.timeSpentSeconds} dtk
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Simulasi Ranking 3x Formasi SKB */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#0F2942]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#0F2942]">
                Simulasi Ranking 3× Formasi SKB
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Tie-Breaker Resmi: <strong>TKP → TIU → TWK</strong>
            </p>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Kuota 1 formasi = Top {report.rankingSimulation.skbSlots} peserta lulus PG berhak berstatus{' '}
            <strong className="text-emerald-700">P/L</strong>. Posisi Anda: Peringkat{' '}
            <strong className="font-mono text-[#0F2942]">#{report.rankingSimulation.userRank}</strong>.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-2 font-semibold">#</th>
                  <th className="py-2 pr-2 font-semibold">Peserta</th>
                  <th className="py-2 px-2 text-right font-semibold">TWK</th>
                  <th className="py-2 px-2 text-right font-semibold">TIU</th>
                  <th className="py-2 px-2 text-right font-semibold">TKP</th>
                  <th className="py-2 px-2 text-right font-semibold">Total</th>
                  <th className="py-2 pl-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {report.rankingSimulation.rows.map((row) => (
                  <tr
                    key={`${row.rank}-${row.name}`}
                    className={row.isUser ? 'bg-sky-50 font-semibold text-[#0F2942]' : 'text-slate-700'}
                  >
                    <td className="py-2.5 pr-2 font-mono">{row.rank}</td>
                    <td className="py-2.5 pr-2">
                      {row.name}
                      {row.tieBreakNote && (
                        <span className="ml-2 text-[10px] font-medium text-amber-700">
                          ({row.tieBreakNote})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono">{row.twk}</td>
                    <td className="py-2.5 px-2 text-right font-mono">{row.tiu}</td>
                    <td className="py-2.5 px-2 text-right font-mono">{row.tkp}</td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold">{row.total}</td>
                    <td className="py-2.5 pl-2 text-right">
                      <span
                        className={`font-bold ${
                          row.statusCode === 'P/L'
                            ? 'text-emerald-700'
                            : row.statusCode === 'P'
                            ? 'text-sky-700'
                            : 'text-red-700'
                        }`}
                      >
                        {row.statusCode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
