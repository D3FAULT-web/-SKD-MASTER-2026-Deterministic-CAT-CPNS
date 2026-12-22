import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AnswerRecord,
  Curriculum,
  FormationPathId,
  OptionLetter,
  SanitizedExamQuestion,
} from '../types/skd';
import { FORMATION_CONFIGS } from '../types/skd';
import { MathText } from './MathText';
import { formatSecondsMMSS } from '../engines/deterministic';
import { FiguralQuestionDisplay } from './FiguralSvg';

interface ExamViewProps {
  /** Strictly sanitized questions: ZERO keys, ZERO TKP weights, ZERO explanations */
  questions: SanitizedExamQuestion[];
  curriculum: Curriculum;
  formationId: FormationPathId;
  durationSeconds: number;
  initialFontScale?: 'normal' | 'large' | 'xlarge';
  initialAudioRate?: number;
  onFinishExam: (answers: Record<string, AnswerRecord>, timeUsedSeconds: number) => void;
  onCancelExam: () => void;
}

export const ExamView: React.FC<ExamViewProps> = ({
  questions,
  curriculum,
  formationId,
  durationSeconds,
  initialFontScale,
  initialAudioRate,
  onFinishExam,
  onCancelExam,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(durationSeconds);
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>(() => {
    const initial: Record<string, AnswerRecord> = {};
    for (const q of questions) {
      initial[q.id] = {
        questionId: q.id,
        selectedLetter: null,
        isFlagged: false,
        timeSpentSeconds: 0,
      };
    }
    return initial;
  });
  const [showGridDrawer, setShowGridDrawer] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>(
    formationId === 'DISABILITAS_NETRA' ? 'large' : initialFontScale ?? 'normal'
  );
  const [audioRate, setAudioRate] = useState(initialAudioRate ?? 1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const remainingRef = useRef(remainingSeconds);
  remainingRef.current = remainingSeconds;
  const currentIdxRef = useRef(currentIndex);
  currentIdxRef.current = currentIndex;
  const finishedRef = useRef(false);

  const finishSafely = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const used = Math.max(0, durationSeconds - remainingRef.current);
    onFinishExam(answersRef.current, used);
  };

  // Single master 1-second timer updating global countdown AND active question stopwatch
  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishSafely();
          return 0;
        }
        return prev - 1;
      });
      const activeQ = questions[currentIdxRef.current];
      if (activeQ) {
        setAnswers((prev) => {
          const cur = prev[activeQ.id] ?? {
            questionId: activeQ.id,
            selectedLetter: null,
            isFlagged: false,
            timeSpentSeconds: 0,
          };
          return {
            ...prev,
            [activeQ.id]: { ...cur, timeSpentSeconds: cur.timeSpentSeconds + 1 },
          };
        });
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [questions]);

  // Stop speech when switching question
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [currentIndex]);

  const currentQ = questions[currentIndex];
  const currentRec = answers[currentQ?.id ?? ''] ?? {
    questionId: currentQ?.id ?? '',
    selectedLetter: null,
    isFlagged: false,
    timeSpentSeconds: 0,
  };

  const answeredCount = questions.filter((q) => Boolean(answers[q.id]?.selectedLetter)).length;
  const flaggedCount = questions.filter((q) => Boolean(answers[q.id]?.isFlagged)).length;
  const isCriticalTime = remainingSeconds < 300;
  const formation = FORMATION_CONFIGS[formationId];

  const handleSelectOption = (letter: OptionLetter) => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        questionId: currentQ.id,
        selectedLetter: letter,
      },
    }));
  };

  const handleToggleFlag = () => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: {
        ...prev[currentQ.id],
        questionId: currentQ.id,
        isFlagged: !prev[currentQ.id]?.isFlagged,
      },
    }));
  };

  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !currentQ) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const textParts = [
      `Soal nomor ${currentIndex + 1}, kategori ${currentQ.category}.`,
      currentQ.passage ? `Bacaan: ${currentQ.passage}` : '',
      currentQ.stem,
      ...currentQ.options.map((o) => `Opsi ${o.letter}: ${o.text}`),
    ];
    const utt = new SpeechSynthesisUtterance(textParts.join(' '));
    utt.lang = 'id-ID';
    utt.rate = audioRate;
    utt.onend = () => setIsSpeaking(false);
    utt.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const fontClass =
    fontScale === 'xlarge' ? 'text-lg leading-relaxed' : fontScale === 'large' ? 'text-base leading-relaxed' : 'text-[15px] leading-relaxed';

  if (!currentQ) return null;

  return (
    <div className="min-h-screen bg-[#F4F6F9] pb-24 lg:pb-8" data-exam-active="true">
      {/* Compact Sticky CAT Exam Topbar (stays <= 60px) */}
      <div className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-[#0F2942]">
              {curriculum === 'SKD_2026' ? 'CAT SKD 2026' : 'Arsip SKD 2024'}
              <span className="hidden text-slate-400 sm:inline"> · {formation.shortLabel}</span>
            </p>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Dijawab {answeredCount}/{questions.length} · Ragu {flaggedCount}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Timer */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                isCriticalTime
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-slate-50 text-[#0F2942]'
              }`}
              aria-live="polite"
              aria-label="Sisa waktu ujian"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {formatSecondsMMSS(remainingSeconds)}
            </div>

            <button
              type="button"
              onClick={() => setConfirmFinishOpen(true)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#173A5C] whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Selesai Ujian</span>
              <span className="sm:hidden">Selesai</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main CAT Two-Column Layout */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-5 lg:grid-cols-12">
        {/* Left: Question Stage */}
        <main className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            {/* Question Metadata Line (no pills, unboxed text) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-display text-sm font-bold text-[#0F2942]">
                  Soal No. {currentIndex + 1} / {questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-800">{currentQ.category}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQ.subtopic}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Durasi soal: {formatSecondsMMSS(currentRec.timeSpentSeconds)}
                </span>
              </div>
            </div>

            {/* Accessibility Bar: Audio CAT + Speed + Font */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSpeech}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isSpeaking
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-[#0F2942] hover:bg-slate-100'
                  }`}
                >
                  {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {isSpeaking ? 'Hentikan Audio' : 'Audio CAT (id-ID)'}
                </button>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <span>Kecepatan</span>
                  <select
                    value={audioRate}
                    onChange={(e) => setAudioRate(Number(e.target.value))}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                    aria-label="Kecepatan baca audio"
                  >
                    <option value={0.8}>0.8× (Pelan)</option>
                    <option value={1.0}>1.0× (Normal)</option>
                    <option value={1.25}>1.25× (Cepat)</option>
                    <option value={1.5}>1.5× (Sangat Cepat)</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center gap-1" role="group" aria-label="Ukuran huruf">
                {(['normal', 'large', 'xlarge'] as const).map((sz, i) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontScale(sz)}
                    className={`min-h-[34px] min-w-[34px] cursor-pointer rounded border px-2 text-xs font-bold ${
                      fontScale === sz
                        ? 'border-[#0F2942] bg-[#0F2942] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                    aria-label={`Ukuran font ${sz}`}
                  >
                    {i === 0 ? 'A' : i === 1 ? 'A+' : 'A++'}
                  </button>
                ))}
              </div>
            </div>

            {/* Passage (TWK Reading) */}
            {currentQ.passage && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="mb-1.5 text-xs font-semibold text-slate-500">Teks Bacaan</p>
                <p className={`${fontClass} text-slate-800`}>
                  <MathText text={currentQ.passage} />
                </p>
              </div>
            )}

            {/* Data Table (TIU Penalaran Induktif) */}
            {currentQ.data_table && (
              <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-sm">
                  {currentQ.data_table.caption && (
                    <caption className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-left text-xs font-semibold text-slate-600">
                      {currentQ.data_table.caption}
                    </caption>
                  )}
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      {currentQ.data_table.headers.map((h) => (
                        <th key={h} className="px-4 py-2.5">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white font-mono text-xs tabular-nums">
                    {currentQ.data_table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 text-slate-800">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Stem */}
            <div className={`mt-5 whitespace-pre-line font-medium text-slate-900 ${fontClass}`}>
              <MathText text={currentQ.stem} />
            </div>

            {/* Options: Figural SVG OR Text Options (ZERO keys / ZERO weights!) */}
            <div className="mt-6">
              {currentQ.svg_spec ? (
                <FiguralQuestionDisplay
                  spec={currentQ.svg_spec}
                  idPrefix={currentQ.id}
                  selectedLetter={currentRec.selectedLetter}
                  onSelect={handleSelectOption}
                />
              ) : (
                <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
                  {currentQ.options.map((opt) => {
                    const selected = currentRec.selectedLetter === opt.letter;
                    return (
                      <button
                        key={opt.letter}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => handleSelectOption(opt.letter)}
                        className={`flex min-h-[52px] w-full cursor-pointer items-start gap-3.5 rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] ${
                          selected
                            ? 'border-[#0F2942] bg-[#0F2942]/5 ring-1 ring-[#0F2942]'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold ${
                            selected ? 'bg-[#0F2942] text-white' : 'bg-slate-100 text-[#0F2942]'
                          }`}
                        >
                          {opt.letter}
                        </span>
                        <span className={`${fontClass} text-slate-800`}>
                          <MathText text={opt.text} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Navigation Controls */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </button>

              <button
                type="button"
                onClick={handleToggleFlag}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                  currentRec.isFlagged
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                {currentRec.isFlagged ? 'Ditandai Ragu-ragu' : 'Ragu-ragu'}
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F2942] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173A5C]"
                >
                  Simpan &amp; Lanjut
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmFinishOpen(true)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Selesai Ujian
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Right: Desktop 1-110 Navigation Grid */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-sm font-bold text-[#0F2942]">
                Navigasi Nomor (1–{questions.length})
              </h2>
              <button
                type="button"
                onClick={onCancelExam}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:text-red-700"
              >
                Batal
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600">
              <span>Hijau: Dijawab ({answeredCount})</span>
              <span>·</span>
              <span>Kuning: Ragu ({flaggedCount})</span>
              <span>·</span>
              <span>Abu: Kosong ({questions.length - answeredCount})</span>
            </div>

            <div className="mt-4 grid max-h-[56vh] grid-cols-6 gap-1.5 overflow-y-auto p-1">
              {questions.map((q, idx) => {
                const rec = answers[q.id];
                const isActive = idx === currentIndex;
                const isFlagged = Boolean(rec?.isFlagged);
                const isAnswered = Boolean(rec?.selectedLetter);

                let cls = 'border-slate-200 bg-slate-100 text-slate-600';
                if (isFlagged) cls = 'border-amber-500 bg-amber-100 text-amber-900';
                else if (isAnswered) cls = 'border-emerald-600 bg-emerald-600 text-white';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`min-h-[38px] cursor-pointer rounded-md border font-mono text-xs font-semibold tabular-nums transition-transform ${cls} ${
                      isActive ? 'ring-2 ring-[#0F2942] ring-offset-1' : ''
                    }`}
                    aria-label={`Nomor ${idx + 1} ${isFlagged ? 'ragu-ragu' : isAnswered ? 'dijawab' : 'belum dijawab'}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Floating Grid Button */}
      <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 lg:hidden">
        <button
          type="button"
          onClick={() => setShowGridDrawer(true)}
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#0F2942] shadow-lg"
        >
          <Grid className="h-4 w-4" aria-hidden="true" />
          Daftar Soal ({answeredCount}/{questions.length})
        </button>
      </div>

      {/* Mobile Grid Bottom Sheet */}
      {showGridDrawer && (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-900/50 lg:hidden">
          <div className="max-h-[75vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-bold text-[#0F2942]">
                Navigasi Soal (1–{questions.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowGridDrawer(false)}
                aria-label="Tutup daftar soal"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-6 gap-2 sm:grid-cols-8">
              {questions.map((q, idx) => {
                const rec = answers[q.id];
                const isFlagged = Boolean(rec?.isFlagged);
                const isAnswered = Boolean(rec?.selectedLetter);
                let cls = 'border-slate-200 bg-slate-100 text-slate-600';
                if (isFlagged) cls = 'border-amber-500 bg-amber-100 text-amber-900';
                else if (isAnswered) cls = 'border-emerald-600 bg-emerald-600 text-white';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowGridDrawer(false);
                    }}
                    className={`min-h-[42px] cursor-pointer rounded-lg border font-mono text-xs font-semibold tabular-nums ${cls} ${
                      idx === currentIndex ? 'ring-2 ring-[#0F2942]' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Finish Modal */}
      {confirmFinishOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finish-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="finish-dialog-title" className="font-display text-lg font-bold text-[#0F2942]">
              Akhiri Ujian CAT Sekarang?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Setelah selesai, aplikasi akan menampilkan <strong>Rapor Nilai Resmi &amp; Ranking P/L</strong> terlebih dahulu sebelum Anda membuka kunci jawaban dan pembahasan.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs tabular-nums">
              <div>
                <p className="font-mono text-base font-bold text-emerald-700">{answeredCount}</p>
                <p className="text-slate-500">Dijawab</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-amber-700">{flaggedCount}</p>
                <p className="text-slate-500">Ragu-ragu</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-slate-700">
                  {questions.length - answeredCount}
                </p>
                <p className="text-slate-500">Kosong</p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="min-h-[42px] cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Lanjutkan Ujian
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmFinishOpen(false);
                  finishSafely();
                }}
                className="min-h-[42px] cursor-pointer rounded-lg bg-[#0F2942] px-5 py-2 text-sm font-bold text-white hover:bg-[#173A5C]"
              >
                Selesai &amp; Hitung Skor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
