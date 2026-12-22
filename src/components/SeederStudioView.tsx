import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileCode2,
  FileText,
  Layers,
  RefreshCw,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import type { BankStats, Curriculum, QuestionItem } from '../types/skd';
import {
  generateSeederBatch,
  getCsvTemplate,
  getJsonTemplate,
  parseCsvQuestions,
  parseJsonQuestions,
  parseStructuredTextToQuestions,
  SAMPLE_REGEX_TEXT,
  type ParsedImportBatch,
} from '../engines/importerEngine';
import { generateTiuQuestions } from '../engines/tiuEngine';
import {
  deleteAllQuestions,
  deleteQuestionsByCategory,
  upsertQuestionsBatch,
} from '../lib/supabaseClient';
import { MAX_IMPORT_BYTES } from '../lib/authValidation';

interface SeederStudioViewProps {
  curriculum: Curriculum;
  bankStats: BankStats;
  onRefreshStats: () => Promise<void>;
  onOpenSettings: () => void;
}

type StudioTab = 'GENERATOR' | 'REGEX' | 'BULK_FILE';

export const SeederStudioView: React.FC<SeederStudioViewProps> = ({
  curriculum,
  bankStats,
  onRefreshStats,
  onOpenSettings,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('GENERATOR');
  const [targetCount, setTargetCount] = useState<number>(1000);
  const [targetCurriculum, setTargetCurriculum] = useState<Curriculum>(curriculum);
  const [isSeeding, setIsSeeding] = useState(false);
  const [confirmResetMode, setConfirmResetMode] = useState<'TIU_ONLY' | 'ALL_BKN' | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number; message: string; isError?: boolean } | null>(null);

  // Regex parser state
  const [regexText, setRegexText] = useState(SAMPLE_REGEX_TEXT);
  const [regexResult, setRegexResult] = useState<ParsedImportBatch | null>(null);

  // Bulk JSON/CSV state
  const [bulkMode, setBulkMode] = useState<'JSON' | 'CSV'>('JSON');
  const [bulkText, setBulkText] = useState('');
  const [bulkResult, setBulkResult] = useState<ParsedImportBatch | null>(null);

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSeedPush = async () => {
    setIsSeeding(true);
    setProgress({ done: 0, total: targetCount, message: `Membangkitkan ${targetCount.toLocaleString('id-ID')} soal deterministik...` });

    // Defer slightly so UI renders progress bar immediately
    await new Promise((r) => setTimeout(r, 40));
    try {
      const batch = generateSeederBatch(targetCount, targetCurriculum, Date.now() % 100000);
      setProgress({
        done: 0,
        total: batch.length,
        message: `Menyimpan & upsert ${batch.length.toLocaleString('id-ID')} soal unik (batch 200 baris)...`,
      });
      const res = await upsertQuestionsBatch(batch, (done, total, mode) => {
        setProgress({
          done,
          total,
          message:
            mode === 'supabase'
              ? `Mengunggah ke Supabase: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`
              : `Tersimpan di penyimpanan lokal: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`,
        });
      });
      await onRefreshStats();
      setProgress({
        done: res.uploaded,
        total: batch.length,
        message: res.error
          ? res.error
          : `Berhasil upsert ${res.uploaded.toLocaleString('id-ID')} soal ke Supabase (onConflict: content_hash).`,
        isError: Boolean(res.error && res.mode === 'local'),
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleResetAndRebuildTiu = async () => {
    setConfirmResetMode(null);
    setIsSeeding(true);
    setProgress({ done: 0, total: 100, message: 'Menghapus soal TIU lama dari bank soal...' });
    try {
      const delRes = await deleteQuestionsByCategory('TIU');
      if (!delRes.ok) {
        setProgress({ done: 0, total: 100, message: delRes.error ?? 'Gagal menghapus soal TIU lama.', isError: true });
        return;
      }
      const tiu2026 = generateTiuQuestions(1600, 'SKD_2026', Date.now() % 100000);
      const tiu2024 = generateTiuQuestions(1600, 'SKD_2024', (Date.now() + 777) % 100000);
      const map = new Map<string, QuestionItem>();
      for (const q of [...tiu2026, ...tiu2024]) map.set(q.content_hash, q);
      const freshTiu = Array.from(map.values());

      setProgress({
        done: 0,
        total: freshTiu.length,
        message: `Mengunggah ${freshTiu.length.toLocaleString('id-ID')} soal TIU standar BKN terbaru...`,
      });
      const res = await upsertQuestionsBatch(freshTiu, (done, total, mode) => {
        setProgress({
          done,
          total,
          message:
            mode === 'supabase'
              ? `Memperbarui TIU di Supabase: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`
              : `Memperbarui TIU lokal: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`,
        });
      });
      await onRefreshStats();
      setProgress({
        done: res.uploaded,
        total: freshTiu.length,
        message: res.error
          ? res.error
          : `Berhasil menghapus TIU lama & mengunggah ${res.uploaded.toLocaleString('id-ID')} soal TIU standar BKN terbaru.`,
        isError: Boolean(res.error && res.mode === 'local'),
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleResetAndRebuildAllBkn = async () => {
    setConfirmResetMode(null);
    setIsSeeding(true);
    setProgress({ done: 0, total: 20000, message: 'Mengosongkan seluruh bank soal lama...' });
    try {
      const delRes = await deleteAllQuestions();
      if (!delRes.ok) {
        setProgress({ done: 0, total: 20000, message: delRes.error ?? 'Gagal mengosongkan bank soal.', isError: true });
        return;
      }

      await new Promise((r) => setTimeout(r, 40));
      setProgress({ done: 0, total: 20000, message: 'Membangkitkan 10.000 soal SKD 2026 & 10.000 soal Arsip SKD 2024 versi BKN...' });
      const batch2026 = generateSeederBatch(10000, 'SKD_2026', Date.now() % 100000);
      const batch2024 = generateSeederBatch(10000, 'SKD_2024', (Date.now() + 321) % 100000);
      const uniqueMap = new Map<string, QuestionItem>();
      for (const q of [...batch2026, ...batch2024]) uniqueMap.set(q.content_hash, q);
      const fullBank = Array.from(uniqueMap.values());

      setProgress({
        done: 0,
        total: fullBank.length,
        message: `Mengunggah ${fullBank.length.toLocaleString('id-ID')} soal standar BKN (batch 200 baris)...`,
      });
      const res = await upsertQuestionsBatch(fullBank, (done, total, mode) => {
        setProgress({
          done,
          total,
          message:
            mode === 'supabase'
              ? `Membangun ulang bank di Supabase: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`
              : `Membangun ulang bank lokal: ${done.toLocaleString('id-ID')} / ${total.toLocaleString('id-ID')}`,
        });
      });
      await onRefreshStats();
      setProgress({
        done: res.uploaded,
        total: fullBank.length,
        message: res.error
          ? res.error
          : `Berhasil mereset & membangun ulang ${res.uploaded.toLocaleString('id-ID')} soal (TWK + TIU + TKP) versi standar BKN.`,
        isError: Boolean(res.error && res.mode === 'local'),
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleParseRegex = () => {
    if (new Blob([regexText]).size > MAX_IMPORT_BYTES) {
      setProgress({
        done: 0,
        total: 1,
        message: 'Ukuran teks melebihi batas maksimal 5 MB.',
        isError: true,
      });
      return;
    }
    setRegexResult(parseStructuredTextToQuestions(regexText, targetCurriculum));
  };

  const handleCommitBatch = async (items: QuestionItem[], label: string) => {
    if (items.length === 0) return;
    setIsSeeding(true);
    try {
      const res = await upsertQuestionsBatch(items);
      await onRefreshStats();
      setProgress({
        done: res.uploaded,
        total: items.length,
        message: res.error
          ? `${label}: ${res.error}`
          : `${label}: Berhasil mengunggah ${res.uploaded} soal tervalidasi.`,
        isError: Boolean(res.error && res.mode === 'local'),
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleParseBulk = () => {
    if (new Blob([bulkText]).size > MAX_IMPORT_BYTES) {
      setProgress({
        done: 0,
        total: 1,
        message: 'Ukuran data JSON/CSV melebihi batas maksimal 5 MB.',
        isError: true,
      });
      return;
    }
    const parsed = bulkMode === 'JSON' ? parseJsonQuestions(bulkText) : parseCsvQuestions(bulkText);
    setBulkResult(parsed);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setProgress({
        done: 0,
        total: 1,
        message: `Berkas "${file.name}" ditolak karena melebihi batas maksimal 5 MB.`,
        isError: true,
      });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setBulkText(text);
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      setBulkMode(isCsv ? 'CSV' : 'JSON');
      setBulkResult(isCsv ? parseCsvQuestions(text) : parseJsonQuestions(text));
    };
    reader.readAsText(file);
  };

  const pct = progress && progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Engine 4 · Deduplikasi content_hash · Upsert Batch 200 Baris
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[#0F2942]">
              Seeder Studio &amp; Importer Bank Soal
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Bangkitkan 1.000 hingga 20.000 soal deterministik (TWK + TIU + TKP) atau impor catatan teks lewat Parser Regex offline tanpa LLM.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-50 whitespace-nowrap"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            {bankStats.source === 'supabase'
              ? `Supabase: ${bankStats.total.toLocaleString('id-ID')} Soal`
              : `Mode Lokal (${bankStats.total.toLocaleString('id-ID')})`}
          </button>
        </div>

        {/* Tab Bar */}
        <div className="mt-5 inline-flex w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1 sm:w-auto" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'GENERATOR'}
            onClick={() => setActiveTab('GENERATOR')}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold sm:flex-none whitespace-nowrap ${
              activeTab === 'GENERATOR' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Generator 1k–20k
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'REGEX'}
            onClick={() => setActiveTab('REGEX')}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold sm:flex-none whitespace-nowrap ${
              activeTab === 'REGEX' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Parser Regex Offline
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'BULK_FILE'}
            onClick={() => setActiveTab('BULK_FILE')}
            className={`inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold sm:flex-none whitespace-nowrap ${
              activeTab === 'BULK_FILE' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            Impor JSON / CSV
          </button>
        </div>

        {/* Global progress feedback */}
        {progress && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F2942]">
                {progress.isError ? (
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                )}
                {progress.message}
              </span>
              <span className="font-mono font-bold tabular-nums text-slate-600">{pct}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#0F2942] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        {/* TAB 1: GENERATOR BATCH */}
        {activeTab === 'GENERATOR' && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">Target Jumlah Soal</p>
                <div className="grid grid-cols-4 gap-2">
                  {[1000, 5000, 10000, 20000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTargetCount(val)}
                      className={`min-h-[44px] cursor-pointer rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors ${
                        targetCount === val
                          ? 'border-[#0F2942] bg-[#0F2942] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {(val / 1000).toLocaleString('id-ID')}k
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="seeder-curr" className="mb-2 block text-xs font-semibold text-slate-700">
                  Kurikulum Target
                </label>
                <select
                  id="seeder-curr"
                  value={targetCurriculum}
                  onChange={(e) => setTargetCurriculum(e.target.value as Curriculum)}
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800"
                >
                  <option value="SKD_2026">SKD 2026 (KepmenPANRB 674/2026)</option>
                  <option value="SKD_2024">Arsip SKD 2024 (KepmenPANRB 321/2024)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <div>
                <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                  {Math.round(targetCount * 0.27).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500">TWK (~27%)</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                  {Math.round(targetCount * 0.32).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500">TIU (~32%)</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-[#0F2942] tabular-nums">
                  {(targetCount - Math.round(targetCount * 0.27) - Math.round(targetCount * 0.32)).toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-500">TKP (~41%)</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSeedPush}
                disabled={isSeeding}
                className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#173A5C] disabled:bg-slate-400 sm:w-auto"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {isSeeding
                  ? 'Memproses Batch...'
                  : `Generate & Push ${targetCount.toLocaleString('id-ID')} Soal ke Supabase`}
              </button>
            </div>

            {/* Maintenance & Reset Controls (Admin only) */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
              <p className="text-xs font-bold text-[#0F2942]">
                Pembaruan &amp; Reset Bank Soal Versi Standar BKN
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Gunakan tombol berikut untuk mengganti soal lama dengan versi terbaru berpecahan susun buku resmi, TWK HOTS studi kasus, dan TKP opsi seimbang.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => setConfirmResetMode('TIU_ONLY')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-700 bg-white px-4 py-2.5 text-xs font-bold text-sky-900 transition-colors hover:bg-sky-50 disabled:opacity-50"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Hapus &amp; Perbarui Khusus Soal TIU
                </button>
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => setConfirmResetMode('ALL_BKN')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2.5 text-xs font-bold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Reset &amp; Bangun Ulang Seluruh Bank Soal (TWK + TIU + TKP) Versi Standar BKN
                </button>
              </div>

              {confirmResetMode && (
                <div className="mt-4 rounded-xl border border-red-200 bg-white p-4">
                  <p className="text-xs font-semibold text-red-800">
                    {confirmResetMode === 'TIU_ONLY'
                      ? 'Konfirmasi: Seluruh soal kategori TIU lama akan dihapus lalu diganti dengan batch TIU terbaru berstandar BKN.'
                      : 'Konfirmasi: Seluruh isi tabel bank soal (TWK + TIU + TKP) akan dikosongkan lalu dibangun ulang (10.000 SKD 2026 + 10.000 Arsip SKD 2024).'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isSeeding}
                      onClick={() =>
                        confirmResetMode === 'TIU_ONLY'
                          ? handleResetAndRebuildTiu()
                          : handleResetAndRebuildAllBkn()
                      }
                      className="min-h-[38px] cursor-pointer rounded-lg bg-red-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-800"
                    >
                      Ya, Lanjutkan Sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetMode(null)}
                      className="min-h-[38px] cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: REGEX OFFLINE PARSER */}
        {activeTab === 'REGEX' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="regex-input" className="text-xs font-semibold text-slate-700">
                Tempel Teks Soal Terstruktur (Format Standar Non-LLM)
              </label>
              <button
                type="button"
                onClick={() => setRegexText(SAMPLE_REGEX_TEXT)}
                className="cursor-pointer text-xs font-semibold text-sky-700 hover:underline"
              >
                Muat Contoh Format
              </button>
            </div>
            <textarea
              id="regex-input"
              rows={10}
              value={regexText}
              onChange={(e) => setRegexText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3.5 font-mono text-xs leading-relaxed text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleParseRegex}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0F2942] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173A5C]"
              >
                Parse &amp; Validasi (Regex Lokal)
              </button>
              {regexResult && regexResult.validQuestions.length > 0 && (
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => handleCommitBatch(regexResult.validQuestions, 'Parser Regex')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Simpan {regexResult.validQuestions.length} Soal Valid
                </button>
              )}
            </div>

            {regexResult && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-[#0F2942] tabular-nums">
                  Hasil Validasi: <span className="text-emerald-700">{regexResult.validQuestions.length} valid</span>
                  {' · '}
                  <span className="text-red-700">{regexResult.invalidItems.length} ditolak</span>
                </p>
                {regexResult.invalidItems.map((inv) => (
                  <p key={inv.index} className="text-xs text-red-700">
                    Blok #{inv.index} ({inv.rawTitle}): {inv.errors.join(' ')}
                  </p>
                ))}
                {regexResult.validQuestions.length > 0 && (
                  <pre className="max-h-60 overflow-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
                    {JSON.stringify(regexResult.validQuestions, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BULK JSON / CSV IMPORTER */}
        {activeTab === 'BULK_FILE' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                {(['JSON', 'CSV'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBulkMode(m)}
                    className={`min-h-[36px] cursor-pointer rounded-md px-4 text-xs font-bold ${
                      bulkMode === m ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile('template_skd_2026.json', getJsonTemplate(), 'application/json')
                  }
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Template JSON
                </button>
                <button
                  type="button"
                  onClick={() => downloadFile('template_skd_2026.csv', getCsvTemplate(), 'text/csv')}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2942] hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Template CSV
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-400 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-slate-100">
                <Upload className="h-4 w-4" aria-hidden="true" />
                Pilih Berkas .{bulkMode.toLowerCase()}
                <input
                  type="file"
                  accept=".json,.csv,text/csv,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <span className="text-xs text-slate-500">maks. 5 MB · tag HTML/skrip otomatis ditolak.</span>
            </div>

            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={bulkMode === 'JSON' ? '[{"curriculum":"SKD_2026", ...}]' : 'curriculum,category,subtopic,stem,...'}
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleParseBulk}
                className="min-h-[44px] cursor-pointer rounded-xl bg-[#0F2942] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#173A5C]"
              >
                Validasi {bulkMode}
              </button>
              {bulkResult && bulkResult.validQuestions.length > 0 && (
                <button
                  type="button"
                  disabled={isSeeding}
                  onClick={() => handleCommitBatch(bulkResult.validQuestions, `Impor ${bulkMode}`)}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Simpan {bulkResult.validQuestions.length} Soal ke Bank
                </button>
              )}
            </div>

            {bulkResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-semibold text-[#0F2942] tabular-nums">
                  Valid: <span className="text-emerald-700">{bulkResult.validQuestions.length}</span> · Ditolak:{' '}
                  <span className="text-red-700">{bulkResult.invalidItems.length}</span>
                </p>
                {bulkResult.invalidItems.map((inv) => (
                  <p key={inv.index} className="mt-1 text-red-700">
                    Baris {inv.index} ({inv.rawTitle}): {inv.errors.join(' ')}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
