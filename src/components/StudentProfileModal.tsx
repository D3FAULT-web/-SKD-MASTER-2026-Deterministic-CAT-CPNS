import React from 'react';
import { Cloud, CloudOff, LogOut, Type, User, Volume2, X } from 'lucide-react';
import type { BankStats, UserProfile } from '../types/skd';
import { formatCloudStatusLabel } from '../lib/authValidation';

interface StudentProfileModalProps {
  open: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  isCloudAuthenticated: boolean;
  isSupabaseConfigured: boolean;
  stats: BankStats;
  fontScale: 'normal' | 'large' | 'xlarge';
  onFontScaleChange: (scale: 'normal' | 'large' | 'xlarge') => void;
  audioRate: number;
  onAudioRateChange: (rate: number) => void;
  onSignOut: () => Promise<void>;
}

/**
 * Clean profile modal for `student` (and guest) users.
 * Strictly contains NO Supabase URL/Key inputs, NO SQL Schema, and NO Mode Offline switch.
 */
export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  open,
  onClose,
  userProfile,
  isCloudAuthenticated,
  isSupabaseConfigured,
  stats,
  fontScale,
  onFontScaleChange,
  audioRate,
  onAudioRateChange,
  onSignOut,
}) => {
  if (!open) return null;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const statusLabel = formatCloudStatusLabel({
    isCloudAuthenticated,
    isSupabaseConfigured,
    isOnline,
    source: stats.source,
    total: stats.total,
    compact: false,
  });

  const displayName = userProfile?.fullName ?? 'Peserta Mode Tamu';
  const displayEmail = userProfile?.email ?? 'Belum masuk dengan akun Gmail';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-profile-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            {userProfile?.avatarUrl ? (
              <img
                src={userProfile.avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F2942] font-display text-sm font-bold text-white">
                {initials || <User className="h-5 w-5" aria-hidden="true" />}
              </div>
            )}
            <div className="min-w-0">
              <h2 id="student-profile-title" className="font-display text-base font-bold text-[#0F2942]">
                Profil Peserta
              </h2>
              <p className="truncate text-xs font-medium text-slate-600">{displayName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil peserta"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Identity Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Nama Lengkap</span>
              <span className="font-semibold text-[#0F2942] text-right">{displayName}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Email Gmail</span>
              <span className="font-mono text-[11px] font-medium text-slate-800 truncate text-right">
                {displayEmail}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-slate-200/70 pt-2">
              <span className="text-slate-500 shrink-0">Status Koneksi</span>
              <span
                className={`inline-flex items-center gap-1.5 text-right font-semibold ${
                  isCloudAuthenticated && isOnline ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {isCloudAuthenticated && isOnline ? (
                  <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{statusLabel}</span>
              </span>
            </div>
          </div>

          {/* Font Scale Preference */}
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Type className="h-3.5 w-3.5" aria-hidden="true" />
              Ukuran Huruf Ujian CAT
            </p>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Preferensi ukuran huruf">
              {(
                [
                  { id: 'normal', label: 'Normal (A)' },
                  { id: 'large', label: 'Besar (A+)' },
                  { id: 'xlarge', label: 'Ekstra (A++)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFontScaleChange(opt.id)}
                  className={`min-h-[40px] cursor-pointer rounded-lg border text-xs font-semibold transition-colors ${
                    fontScale === opt.id
                      ? 'border-[#0F2942] bg-[#0F2942] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio CAT Rate Preference */}
          <div>
            <label
              htmlFor="profile-audio-rate"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Kecepatan Audio CAT (id-ID)
            </label>
            <select
              id="profile-audio-rate"
              value={audioRate}
              onChange={(e) => onAudioRateChange(Number(e.target.value))}
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-[#0F2942] focus:outline-none"
            >
              <option value={0.8}>0.8× (Pelan)</option>
              <option value={1.0}>1.0× (Normal)</option>
              <option value={1.25}>1.25× (Cepat)</option>
              <option value={1.5}>1.5× (Sangat Cepat)</option>
            </select>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={async () => {
              onClose();
              await onSignOut();
            }}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {isCloudAuthenticated ? 'Keluar / Sign Out' : 'Kembali ke Layar Masuk'}
          </button>
        </div>
      </div>
    </div>
  );
};
