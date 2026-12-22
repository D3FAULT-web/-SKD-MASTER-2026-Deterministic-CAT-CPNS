import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  mapSafeAuthError,
  validateEmail,
  validateStrongPassword,
} from '../lib/authValidation';
import {
  isSupabaseConfigured,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signInWithGooglePkce,
  signUpWithEmailPassword,
} from '../lib/supabaseClient';

import type { Session } from '@supabase/supabase-js';

interface AuthViewProps {
  oauthUrlError: string | null;
  canConfigureSupabase: boolean;
  onDismissOAuthError: () => void;
  onEnterGuestOffline: () => void;
  onOpenSettings: () => void;
  onEmailAuthSuccess: (session?: Session) => void;
}

type AuthTab = 'GOOGLE' | 'EMAIL';
type EmailSubMode = 'SIGN_IN' | 'SIGN_UP' | 'RESET';

export const AuthView: React.FC<AuthViewProps> = ({
  oauthUrlError,
  canConfigureSupabase,
  onDismissOAuthError,
  onEnterGuestOffline,
  onOpenSettings,
  onEmailAuthSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('GOOGLE');
  const [emailMode, setEmailMode] = useState<EmailSubMode>('SIGN_IN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cloudReady = isSupabaseConfigured();
  const pwCheck = validateStrongPassword(password);
  const emailCheck = email ? validateEmail(email) : null;

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (oauthUrlError) onDismissOAuthError();
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    if (!cloudReady) {
      setErrorMsg(
        'Layanan masuk dengan akun belum siap saat ini. Silakan coba beberapa saat lagi atau pilih Coba Latihan Tanpa Login.'
      );
      return;
    }
    setIsSubmitting(true);
    try {
      const { error } = await signInWithGooglePkce();
      if (error) {
        setErrorMsg(mapSafeAuthError(error, 'oauth'));
      }
    } catch (err) {
      setErrorMsg(mapSafeAuthError(err, 'oauth'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!cloudReady) {
      setErrorMsg(
        'Layanan masuk dengan akun belum siap saat ini. Silakan coba beberapa saat lagi atau pilih Coba Latihan Tanpa Login.'
      );
      return;
    }

    const validEmail = validateEmail(email);
    if (!validEmail.valid) {
      setErrorMsg(validEmail.error ?? 'Format email tidak valid.');
      return;
    }

    if (emailMode === 'RESET') {
      setIsSubmitting(true);
      try {
        await sendPasswordResetEmail(validEmail.normalized);
        // Always neutral message to avoid disclosing account existence
        setSuccessMsg(mapSafeAuthError(null, 'reset'));
      } catch {
        setSuccessMsg(mapSafeAuthError(null, 'reset'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (emailMode === 'SIGN_UP') {
      const check = validateStrongPassword(password);
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Kata sandi belum memenuhi syarat keamanan.');
        return;
      }
      setIsSubmitting(true);
      try {
        await signUpWithEmailPassword(validEmail.normalized, password);
        // Always neutral verification message (never discloses whether email exists)
        setSuccessMsg(mapSafeAuthError(null, 'signup'));
        setPassword('');
      } catch {
        setSuccessMsg(mapSafeAuthError(null, 'signup'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // SIGN_IN
    if (!password) {
      setErrorMsg('Kata sandi wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    try {
      const { user, session, error } = await signInWithEmailPassword(validEmail.normalized, password);
      if (error || !user) {
        setErrorMsg(mapSafeAuthError(error, 'signin'));
        return;
      }
      setPassword('');
      onEmailAuthSuccess(session);
    } catch (err) {
      setErrorMsg(mapSafeAuthError(err, 'signin'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A]">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Institutional Brand Story */}
          <div className="space-y-5 lg:col-span-6">
            <p className="font-display text-sm font-bold tracking-wide text-[#0369A1]">
              SIMULASI CAT CPNS 2026 • ARSIP LENGKAP 2024
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F2942] sm:text-4xl lg:leading-[1.15]">
              SKD MASTER 2026
              <span className="mt-1 block text-xl font-bold text-slate-600 sm:text-2xl">
                Siap Hadapi Tes CPNS dengan Sistem CAT Resmi
              </span>
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
              Latihan soal terarah sesuai kisi-kisi resmi KepmenPANRB No. 674/2026 dan arsip SKD
              2024, lengkap dengan penilaian ambang batas serta rumus cepat pengerjaan.
            </p>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-[#0F2942]">Progres Tersimpan Otomatis</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Riwayat nilai, grafik perkembangan, dan daftar soal yang perlu diulang tersimpan
                    aman di akun Anda.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2942]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-[#0F2942]">Simulasi CAT Realistis</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Rasakan suasana ujian sesungguhnya. Nilai keluar dulu setelah selesai, baru
                    pelajari kunci &amp; trik cepatnya.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Authentication Card */}
          <div className="lg:col-span-6">
            <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F2942]">
                    Masuk ke Akun Peserta
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Masuk untuk menyimpan skor &amp; riwayat belajar Anda
                  </p>
                </div>
                {canConfigureSupabase && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#0F2942] hover:bg-slate-100"
                    aria-label="Pengaturan Awal"
                  >
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                    Setup
                  </button>
                )}
              </div>

              {/* Tab Switcher: Google OAuth vs Email Fallback */}
              <div
                className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
                role="tablist"
                aria-label="Metode autentikasi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'GOOGLE'}
                  onClick={() => {
                    setActiveTab('GOOGLE');
                    resetMessages();
                  }}
                  className={`min-h-[40px] cursor-pointer rounded-lg text-xs font-bold transition-colors ${
                    activeTab === 'GOOGLE'
                      ? 'bg-white text-[#0F2942] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  Google (Gmail)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'EMAIL'}
                  onClick={() => {
                    setActiveTab('EMAIL');
                    resetMessages();
                  }}
                  className={`min-h-[40px] cursor-pointer rounded-lg text-xs font-bold transition-colors ${
                    activeTab === 'EMAIL'
                      ? 'bg-white text-[#0F2942] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  Email &amp; Password
                </button>
              </div>

              {/* Safe Error / Success Banners */}
              {(oauthUrlError || errorMsg) && (
                <div
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                  role="alert"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{errorMsg ?? oauthUrlError}</p>
                </div>
              )}

              {successMsg && (
                <div
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
                  role="status"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>{successMsg}</p>
                </div>
              )}

              {/* Primary Google OAuth PKCE Panel */}
              {activeTab === 'GOOGLE' && (
                <div className="mt-5 space-y-4">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleGoogleSignIn}
                    className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-[#0F2942] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>
                      {isSubmitting
                        ? 'Menghubungkan ke Google...'
                        : 'Masuk / Daftar Cepat dengan Google'}
                    </span>
                  </button>
                  <p className="text-center text-[11px] leading-relaxed text-slate-500">
                    Praktis dalam satu klik. Data latihan Anda tersimpan aman dan hanya bisa diakses
                    oleh Anda.
                  </p>
                </div>
              )}

              {/* Fallback Email & Password Panel */}
              {activeTab === 'EMAIL' && (
                <form onSubmit={handleEmailSubmit} className="mt-5 space-y-4" noValidate>
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-2 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('SIGN_IN');
                        resetMessages();
                      }}
                      className={`cursor-pointer pb-1 ${
                        emailMode === 'SIGN_IN'
                          ? 'border-b-2 border-[#0F2942] text-[#0F2942]'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('SIGN_UP');
                        resetMessages();
                      }}
                      className={`cursor-pointer pb-1 ${
                        emailMode === 'SIGN_UP'
                          ? 'border-b-2 border-[#0F2942] text-[#0F2942]'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Daftar Baru
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('RESET');
                        resetMessages();
                      }}
                      className={`cursor-pointer pb-1 ${
                        emailMode === 'RESET'
                          ? 'border-b-2 border-[#0F2942] text-[#0F2942]'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Lupa Password
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="mb-1.5 block text-xs font-semibold text-slate-700"
                    >
                      Alamat Email (Disarankan @gmail.com)
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="namaanda@gmail.com"
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 pr-3 pl-9 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
                      />
                    </div>
                    {emailCheck && emailCheck.valid && !emailCheck.isGmail && (
                      <p className="mt-1 text-[11px] text-amber-700">
                        Tips: Akun <strong>@gmail.com</strong> direkomendasikan agar dapat memakai
                        login cepat Google sekaligus menerima email verifikasi lebih andal.
                      </p>
                    )}
                  </div>

                  {emailMode !== 'RESET' && (
                    <div>
                      <label
                        htmlFor="auth-password"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Kata Sandi
                      </label>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            emailMode === 'SIGN_UP' ? 'new-password' : 'current-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            emailMode === 'SIGN_UP'
                              ? 'Min. 8 karakter (A-Z, a-z, 0-9)'
                              : 'Masukkan kata sandi'
                          }
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 pr-10 pl-9 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {emailMode === 'SIGN_UP' && (
                        <ul className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
                          <li className={pwCheck.minLength ? 'text-emerald-700' : 'text-slate-500'}>
                            {pwCheck.minLength ? '✓' : '·'} Min. 8 karakter
                          </li>
                          <li className={pwCheck.hasUpper ? 'text-emerald-700' : 'text-slate-500'}>
                            {pwCheck.hasUpper ? '✓' : '·'} Huruf besar (A–Z)
                          </li>
                          <li className={pwCheck.hasLower ? 'text-emerald-700' : 'text-slate-500'}>
                            {pwCheck.hasLower ? '✓' : '·'} Huruf kecil (a–z)
                          </li>
                          <li className={pwCheck.hasDigit ? 'text-emerald-700' : 'text-slate-500'}>
                            {pwCheck.hasDigit ? '✓' : '·'} Angka (0–9)
                          </li>
                        </ul>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#0F2942] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#173A5C] disabled:bg-slate-400"
                  >
                    {isSubmitting
                      ? 'Memproses...'
                      : emailMode === 'SIGN_IN'
                      ? 'Masuk dengan Email'
                      : emailMode === 'SIGN_UP'
                      ? 'Daftar Akun Baru'
                      : 'Kirim Tautan Reset Password'}
                  </button>
                </form>
              )}

              {/* Guest Mode Fallback */}
              <div className="mt-6 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={onEnterGuestOffline}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                  Coba Latihan Tanpa Login
                </button>
                <p className="mt-2 text-center text-[11px] text-slate-500">
                  Langsung berlatih tanpa masuk akun. Hasil tryout pada mode ini tidak tersimpan ke
                  riwayat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
