import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  Flag,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { ExamScoreReport, MentorStyleId, QuestionItem } from '../types/skd';
import { formatExplanationByMentor, MENTOR_PROFILES } from '../engines/mentorTemplates';
import { FiguralQuestionDisplay } from './FiguralSvg';
import { MathText } from './MathText';

type ReviewFilter =
  | 'ALL'
  | 'WRONG_OR_SUBOPTIMAL'
  | 'FLAGGED'
  | 'SLOW'
  | 'TWK'
  | 'TIU'
  | 'TKP';

interface ReviewViewProps {
  report: ExamScoreReport;
  mentorStyle: MentorStyleId;
  onMentorStyleChange: (id: MentorStyleId) => void;
  onBackToReport: () => void;
  onBackToLobby: () => void;
}

const FILTER_TABS: Array<{ id: ReviewFilter; label: string }> = [
  { id: 'ALL', label: 'Semua' },
  { id: 'WRONG_OR_SUBOPTIMAL', label: 'Salah / TKP < 5' },
  { id: 'FLAGGED', label: 'Ragu-ragu' },
  { id: 'SLOW', label: 'Lambat (> 60 dtk)' },
  { id: 'TWK', label: 'TWK' },
  { id: 'TIU', label: 'TIU' },
  { id: 'TKP', label: 'TKP' },
];

export const ReviewView: React.FC<ReviewViewProps> = ({
  report,
  mentorStyle,
  onMentorStyleChange,
  onBackToReport,
  onBackToLobby,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('ALL');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const enrichedItems = useMemo(() => {
    return report.questions.map((q, idx) => {
      const rec = report.answers[q.id];
      const selected = rec?.selectedLetter ?? null;
      const isFlagged = Boolean(rec?.isFlagged);
      const timeSpent = rec?.timeSpentSeconds ?? 0;
      const tkpEarned =
        q.category === 'TKP' && selected && q.tkp_weights
          ? q.tkp_weights[selected] ?? 0
          : null;
      const isCorrectOrOptimal =
        q.category === 'TKP' ? tkpEarned === 5 : selected === q.correct_letter;
      return {
        index: idx + 1,
        q,
        selected,
        isFlagged,
        timeSpent,
        tkpEarned,
        isCorrectOrOptimal,
      };
    });
  }, [report]);

  const filtered = useMemo(() => {
    return enrichedItems.filter((item) => {
      switch (filter) {
        case 'WRONG_OR_SUBOPTIMAL':
          return !item.isCorrectOrOptimal;
        case 'FLAGGED':
          return item.isFlagged;
        case 'SLOW':
          return item.timeSpent > 60;
        case 'TWK':
        case 'TIU':
        case 'TKP':
          return item.q.category === filter;
        default:
          return true;
      }
    });
  }, [enrichedItems, filter]);

  const handleAudioToggle = (q: QuestionItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingId === q.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const styled = formatExplanationByMentor(q, mentorStyle);
    const text = `Pembahasan soal ${q.subtopic}. Kunci jawaban ${q.correct_letter}. ${styled.headline} ${q.explanation} ${styled.callout}`;
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = 'id-ID';
    utt.rate = 1.05;
    utt.onend = () => setSpeakingId(null);
    utt.onerror = () => setSpeakingId(null);
    setSpeakingId(q.id);
    window.speechSynthesis.speak(utt);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Header & Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={onBackToReport}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2942]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Rapor Skor
            </button>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-[#0F2942]">
              Pembahasan, Kunci Jawaban &amp; Rumus Cepat
            </h1>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Total Skor {report.totalScore}/{report.totalMax} · Menampilkan {filtered.length} dari{' '}
              {report.questions.length} soal
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToLobby}
            className="min-h-[40px] cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
          >
            Selesai &amp; ke Beranda
          </button>
        </div>

        {/* Mentor Style Switcher inside Review */}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="mr-1 text-xs font-semibold text-slate-600">Gaya Rumus Cepat:</span>
          {Object.values(MENTOR_PROFILES).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onMentorStyleChange(m.id)}
              className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mentorStyle === m.id
                  ? 'border-[#0F2942] bg-[#0F2942] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[36px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === t.id
                  ? 'bg-white text-[#0F2942] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Filtered Discussion Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BookOpenCheck className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-slate-700">
            Tidak ada soal yang cocok dengan filter ini.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map(({ index, q, selected, isFlagged, timeSpent, tkpEarned, isCorrectOrOptimal }) => {
            const styled = formatExplanationByMentor(q, mentorStyle);
            const isSpeaking = speakingId === q.id;
            return (
              <article
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                {/* Header metadata (zero pills) */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-display text-sm font-bold text-[#0F2942]">
                      Soal No. {index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold">{q.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.subtopic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{timeSpent} dtk</span>
                    {isFlagged && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <Flag className="h-3 w-3" /> Ragu-ragu
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        isCorrectOrOptimal ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isCorrectOrOptimal ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      {q.category === 'TKP'
                        ? `Skor Anda: ${tkpEarned ?? 0}/5`
                        : isCorrectOrOptimal
                        ? 'Benar (+5)'
                        : selected
                        ? `Salah (Pilih ${selected}, Kunci ${q.correct_letter})`
                        : `Kosong (Kunci ${q.correct_letter})`}
                    </span>
                  </div>
                </div>

                {/* Passage */}
                {q.passage && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
                    <MathText text={q.passage} />
                  </div>
                )}

                {/* Data Table */}
                {q.data_table && (
                  <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 font-semibold text-slate-600">
                        <tr>
                          {q.data_table.headers.map((h) => (
                            <th key={h} className="px-3 py-2">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {q.data_table.rows.map((r, ri) => (
                          <tr key={ri}>
                            {r.map((c, ci) => (
                              <td key={ci} className="px-3 py-2">{c}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="mt-4 whitespace-pre-line text-sm font-medium leading-relaxed text-slate-900 sm:text-[15px]">
                  <MathText text={q.stem} />
                </p>

                {/* Options with Keys & ALL TKP weights 1-5 */}
                <div className="mt-4">
                  {q.svg_spec ? (
                    <FiguralQuestionDisplay
                      spec={q.svg_spec}
                      idPrefix={`rev-${q.id}`}
                      selectedLetter={selected}
                      correctLetter={q.correct_letter}
                    />
                  ) : (
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const isKey = opt.letter === q.correct_letter;
                        const isUserPick = selected === opt.letter;
                        const tkpWeight = q.tkp_weights?.[opt.letter];

                        let style = 'border-slate-200 bg-white';
                        if (isKey) style = 'border-emerald-500 bg-emerald-50/70';
                        else if (isUserPick && !isKey) style = 'border-red-400 bg-red-50/70';

                        return (
                          <div
                            key={opt.letter}
                            className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${style}`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-display text-xs font-bold ${
                                  isKey
                                    ? 'bg-emerald-700 text-white'
                                    : isUserPick
                                    ? 'bg-red-600 text-white'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {opt.letter}
                              </span>
                              <div>
                                <p className="text-slate-800">
                                  <MathText text={opt.text} />
                                </p>
                                {q.category === 'TKP' && opt.rationale && (
                                  <p className="mt-1 text-xs text-slate-500">{opt.rationale}</p>
                                )}
                                {isUserPick && (
                                  <p className="mt-1 text-[11px] font-semibold text-[#0F2942]">
                                    ← Pilihan Anda
                                  </p>
                                )}
                              </div>
                            </div>

                            {q.category === 'TKP' && typeof tkpWeight === 'number' ? (
                              <span
                                className={`shrink-0 font-mono text-xs font-bold tabular-nums ${
                                  tkpWeight === 5
                                    ? 'text-emerald-700'
                                    : tkpWeight >= 3
                                    ? 'text-slate-700'
                                    : 'text-red-700'
                                }`}
                              >
                                Bobot {tkpWeight}
                              </span>
                            ) : isKey ? (
                              <span className="shrink-0 text-xs font-bold text-emerald-700">
                                Kunci
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* RUMUS CEPAT & TRIK < 45 DETIK Box */}
                <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xs font-bold text-[#0F2942] sm:text-sm">
                      {styled.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAudioToggle(q)}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2942] hover:bg-sky-50"
                      >
                        {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        {isSpeaking ? 'Stop Audio' : 'Baca Pembahasan'}
                      </button>
                      <a
                        href={styled.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {styled.mentorName}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#0F2942] leading-relaxed">
                    <MathText text={styled.headline} />
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    {styled.steps.map((s) => (
                      <li key={s}>
                        <MathText text={s} />
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2.5 border-t border-sky-200/70 pt-2 text-[11px] font-medium text-slate-600 leading-relaxed">
                    <MathText text={styled.callout} /> · Sumber: <strong className="text-slate-800">{q.source_ref}</strong>
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
