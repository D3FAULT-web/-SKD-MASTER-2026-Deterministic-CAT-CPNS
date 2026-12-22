import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { FLASHCARDS_DATA } from '../data/flashcardsData';
import type { FlashcardItem } from '../types/skd';
import { MathText } from './MathText';

type FlashCategory = 'ALL' | FlashcardItem['category'];

const CATEGORY_LABELS: Record<FlashCategory, string> = {
  ALL: 'Semua',
  UUD_1945: 'Pasal UUD 1945',
  EMPAT_KONSENSUS: 'Empat Konsensus',
  EYD_V: 'EYD V & KBBI',
  CHEAT_SHEET_TIU: 'Cheat Sheet TIU',
  TKP_SKOR_5: 'Kata Kunci Skor 5 TKP',
};

export const FlashcardView: React.FC = () => {
  const [category, setCategory] = useState<FlashCategory>('ALL');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(
    () =>
      category === 'ALL'
        ? FLASHCARDS_DATA
        : FLASHCARDS_DATA.filter((f) => f.category === category),
    [category]
  );

  const safeIndex = deck.length > 0 ? index % deck.length : 0;
  const activeCard = deck[safeIndex];

  const changeCategory = (cat: FlashCategory) => {
    setCategory(cat);
    setIndex(0);
    setFlipped(false);
  };

  const goPrev = () => {
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  };

  const goNext = () => {
    setFlipped(false);
    setIndex((i) => (i + 1) % deck.length);
  };

  if (!activeCard) return null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-medium text-slate-500">
          Klinik Memori Aktif · {deck.length} Kartu Ringkas Terverifikasi
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F2942]">
          Klinik Flashcard Interaktif
        </h1>

        <div className="mt-4 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {(Object.keys(CATEGORY_LABELS) as FlashCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => changeCategory(cat)}
              className={`min-h-[38px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-white text-[#0F2942] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Interactive Flip Stage */}
        <div className="flashcard-stage mt-6">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F2942]"
            aria-label={flipped ? 'Balik ke sisi pertanyaan' : 'Balik ke sisi jawaban'}
          >
            <div className={`flashcard-inner relative h-[22rem] w-full sm:h-88 ${flipped ? 'is-flipped' : ''}`}>
              {/* Front */}
              <div className="flashcard-face absolute inset-0 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-8">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-[#0F2942]">
                    {CATEGORY_LABELS[activeCard.category]}
                  </span>
                  <span className="font-mono tabular-nums">
                    {safeIndex + 1} / {deck.length}
                  </span>
                </div>
                <div className="text-center">
                  <h2 className="font-display text-lg font-bold text-[#0F2942] sm:text-xl">
                    {activeCard.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
                    <MathText text={activeCard.frontPrompt} />
                  </p>
                </div>
                <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-sky-700">
                  <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ketuk kartu untuk melihat jawaban</span>
                </p>
              </div>

              {/* Back */}
              <div className="flashcard-face flashcard-back absolute inset-0 flex flex-col justify-between rounded-2xl border border-[#0F2942] bg-[#0F2942] p-5 text-white sm:p-8">
                <div className="flex items-start justify-between gap-2 text-[11px] text-sky-200 sm:text-xs">
                  <span className="font-semibold">{activeCard.title}</span>
                  <span className="text-right">{activeCard.sourceRef}</span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-sky-200">Jawaban Inti</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-white sm:text-base">
                    <MathText text={activeCard.backAnswer} />
                  </p>
                  <div className="mt-3 rounded-xl bg-white/10 p-3">
                    <p className="text-[11px] font-semibold text-sky-200">Jembatan Ingat Cepat</p>
                    <p className="mt-1 text-xs leading-relaxed text-white sm:text-sm">
                      <MathText text={activeCard.mnemonic} />
                    </p>
                  </div>
                </div>
                <p className="text-center text-[11px] text-sky-200 sm:text-xs">
                  Ketuk lagi untuk kembali ke pertanyaan
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Navigation Controls */}
        <div className="mt-5 grid grid-cols-3 gap-2 sm:flex sm:items-center sm:justify-between sm:gap-3">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 whitespace-nowrap sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Kembali</span>
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl bg-slate-100 px-2.5 py-2 text-xs font-bold text-[#0F2942] hover:bg-slate-200 whitespace-nowrap sm:gap-1.5 sm:px-4"
          >
            <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Putar</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#0F2942] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#173A5C] whitespace-nowrap sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">Lanjut</span>
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Quick Cheat List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-[#0F2942]">
          Daftar Cepat ({CATEGORY_LABELS[category]})
        </h2>
        <div className="mt-3 divide-y divide-slate-100">
          {deck.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIndex(i);
                setFlipped(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left text-xs transition-colors hover:bg-slate-50 sm:text-sm ${
                i === safeIndex ? 'font-bold text-[#0F2942]' : 'text-slate-700'
              }`}
            >
              <span>
                {i + 1}. {item.title}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-slate-400">
                {item.sourceRef}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
