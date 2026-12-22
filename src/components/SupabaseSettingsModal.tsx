import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Database, Trash2, X } from 'lucide-react';
import {
  fetchBankStats,
  loadSupabaseSettings,
  refreshCurrentUserProfile,
  saveSupabaseSettings,
  SUPABASE_SQL_SCHEMA,
} from '../lib/supabaseClient';
import { formatCloudStatusLabel } from '../lib/authValidation';
import type { BankStats, UserProfile } from '../types/skd';

interface SupabaseSettingsModalProps {
  open: boolean;
  canAccess: boolean;
  onClose: () => void;
  stats: BankStats;
  userProfile: UserProfile | null;
  onSettingsUpdated: (result?: { stats: BankStats; profile: UserProfile | null }) => Promise<void>;
}

export const SupabaseSettingsModal: React.FC<SupabaseSettingsModalProps> = ({
  open,
  canAccess,
  onClose,
  stats,
  userProfile,
  onSettingsUpdated,
}) => {
  const initial = loadSupabaseSettings();
  const [url, setUrl] = useState(initial.url);
  const [anonKey, setAnonKey] = useState(initial.anonKey);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorNotice, setErrorNotice] = useState('');
  const [testing, setTesting] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Hard security guard: NEVER render Supabase credentials or SQL schema to student/guest
  if (!open || !canAccess) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice('');
    setSavedNotice('');
    const cleanUrl = url.trim();
    const cleanKey = anonKey.trim();
    const res = saveSupabaseSettings({
      url: cleanUrl,
      anonKey: cleanKey,
      enabled: enabled && Boolean(cleanUrl && cleanKey),
    });
    if (!res.ok) {
      setErrorNotice(res.error ?? 'Konfigurasi Supabase tidak valid.');
      return;
    }
    setTesting(true);
    setSavedNotice('Memanggil get_bank_stats() & menyinkronkan peran user_profiles...');
    try {
      const [nextStats, nextProfile] = await Promise.all([
        fetchBankStats(Boolean(userProfile), { allowEnvCheck: true }),
        userProfile ? refreshCurrentUserProfile() : Promise.resolve(null),
      ]);
      await onSettingsUpdated({ stats: nextStats, profile: nextProfile });
      const label = formatCloudStatusLabel({
        isCloudAuthenticated: Boolean(nextProfile ?? userProfile),
        isSupabaseConfigured: enabled && Boolean(cleanUrl && cleanKey),
        isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
        source: nextStats.source,
        total: nextStats.total,
      });
      setSavedNotice(
        `Tes koneksi selesai · ${label}${nextProfile ? ` · Role: ${nextProfile.role}` : ''}.`
      );
    } finally {
      setTesting(false);
    }
  };

  const handleReset = async () => {
    setErrorNotice('');
    setUrl('');
    setAnonKey('');
    setEnabled(false);
    saveSupabaseSettings({ url: '', anonKey: '', enabled: false });
    setSavedNotice('Beralih ke Mode Lokal Offline.');
    await onSettingsUpdated();
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="supabase-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#0F2942]">
              <Database className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="supabase-modal-title" className="font-display text-lg font-bold text-[#0F2942]">
                Pengaturan Koneksi Supabase
              </h2>
              <p className="text-xs text-slate-500">
                Status saat ini:{' '}
                <strong className={stats.source === 'supabase' ? 'text-emerald-700' : 'text-slate-700'}>
                  {formatCloudStatusLabel({
                    isCloudAuthenticated: Boolean(userProfile),
                    isSupabaseConfigured: enabled && Boolean(url && anonKey),
                    isOnline: typeof navigator === 'undefined' ? true : navigator.onLine,
                    source: stats.source,
                    total: stats.total,
                  })}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan Supabase"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label htmlFor="sb-url" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Supabase Project URL (wajib https://*.supabase.co atau http://localhost)
            </label>
            <input
              id="sb-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxxx.supabase.co"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sb-key" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Supabase Publishable / Anon Public Key
            </label>
            <input
              id="sb-key"
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="sb_publishable_... atau eyJhbGciOi..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              Gunakan hanya kunci publik (publishable/anon), jangan pernah memasukkan service_role key ke aplikasi browser/APK.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0F2942]"
              />
              Aktifkan sinkronisasi Cloud Supabase
            </label>
            <span className="font-mono text-xs text-slate-500">
              {userProfile ? `${userProfile.role.toUpperCase()} · ${userProfile.email}` : 'Mode Tamu Offline'}
            </span>
          </div>

          {errorNotice && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errorNotice}
            </p>
          )}
          {savedNotice && (
            <p className="text-xs font-semibold text-emerald-700" role="status">{savedNotice}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Gunakan Mode Offline
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={testing}
                className="min-h-[42px] cursor-pointer rounded-lg bg-[#0F2942] px-5 py-2 text-xs font-semibold text-white hover:bg-[#173A5C] disabled:bg-slate-400"
              >
                {testing ? 'Menguji Koneksi...' : 'Simpan & Tes Koneksi'}
              </button>
            </div>
          </div>
        </form>

        {/* SQL Schema snippet */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#0F2942]">
              Skema SQL & RPC Supabase (Siap Salin)
            </h3>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedSql ? 'Disalin' : 'Salin SQL'}
            </button>
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
            {SUPABASE_SQL_SCHEMA}
          </pre>
        </div>
      </div>
    </div>
  );
};
