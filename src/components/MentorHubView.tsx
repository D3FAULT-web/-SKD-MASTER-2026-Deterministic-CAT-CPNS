import React from 'react';
import { Check, ExternalLink } from 'lucide-react';
import type { MentorStyleId } from '../types/skd';
import { formatExplanationByMentor, MENTOR_PROFILES } from '../engines/mentorTemplates';
import { generateTiuQuestions } from '../engines/tiuEngine';
import { MathText } from './MathText';

interface MentorHubViewProps {
  selectedMentor: MentorStyleId;
  onSelectMentor: (id: MentorStyleId) => void;
}

const DEMO_QUESTION = generateTiuQuestions(1, 'SKD_2026', 202699, 'berhitung')[0];

export const MentorHubView: React.FC<MentorHubViewProps> = ({
  selectedMentor,
  onSelectMentor,
}) => {
  const preview = formatExplanationByMentor(DEMO_QUESTION, selectedMentor);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-medium text-slate-500">
          Direktori Kanal Belajar • Panduan Pembahasan &amp; Rumus Cepat
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F2942]">
          Mentor Hub &amp; Gaya Rumus Cepat
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Pilih gaya penyajian pembahasan &lt; 45 detik di aplikasi dan kunjungi langsung 4 kanal YouTube edukasi CPNS rujukan.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {Object.values(MENTOR_PROFILES).map((m) => {
            const isActive = m.id === selectedMentor;
            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                  isActive ? 'border-[#0F2942] bg-slate-50 ring-1 ring-[#0F2942]' : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F2942]">{m.name}</h2>
                      <p className="font-mono text-xs text-slate-500">{m.channelHandle}</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">{m.focusLabel}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{m.toneSummary}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    <strong className="text-slate-700">Paling cocok untuk:</strong> {m.bestFor}
                  </p>
                  <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    {m.signatureSteps.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectMentor(m.id)}
                    className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#0F2942] text-white'
                        : 'border border-slate-300 bg-white text-[#0F2942] hover:bg-slate-50'
                    }`}
                  >
                    {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isActive ? 'Gaya Aktif' : 'Gunakan Gaya Ini'}
                  </button>
                  <a
                    href={m.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Kunjungi YouTube
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Preview of Deterministic Pedagogy Template */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-medium text-slate-500">Pratinjau Langsung Format Pembahasan</p>
        <h2 className="mt-1 font-display text-lg font-bold text-[#0F2942]">
          {preview.title}
        </h2>
        <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-medium leading-relaxed text-slate-800">
          Contoh Soal: <MathText text={DEMO_QUESTION.stem} />
        </p>
        <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
          <p className="text-sm font-bold leading-relaxed text-[#0F2942]">
            <MathText text={preview.headline} />
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-slate-700">
            {preview.steps.map((s) => (
              <li key={s}>
                <MathText text={s} />
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-sky-200/70 pt-2.5 text-xs font-medium leading-relaxed text-slate-600">
            <MathText text={preview.callout} />
          </p>
        </div>
      </section>
    </div>
  );
};
