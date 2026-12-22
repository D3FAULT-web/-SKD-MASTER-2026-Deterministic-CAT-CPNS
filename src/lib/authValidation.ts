export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB strict limit

/**
 * Validates that a Supabase URL is strictly https://*.supabase.co or http://localhost[:port].
 * Rejects embedded credentials, unusual schemes (javascript:, data:, ftp:), query strings, or hashes.
 */
export function validateSupabaseUrl(raw: string): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL Supabase wajib diisi.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Format URL tidak valid. Gunakan https://xxxxx.supabase.co' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URL tidak boleh mengandung kredensial tersemat.' };
  }
  if (parsed.search || parsed.hash) {
    return { valid: false, error: 'URL tidak boleh menyertakan parameter query atau fragment.' };
  }

  const host = parsed.hostname.toLowerCase();
  const isSupabaseHost =
    parsed.protocol === 'https:' &&
    /^[a-z0-9-]+\.supabase\.co$/i.test(host) &&
    parsed.port === '';
  const isLocalHost =
    parsed.protocol === 'http:' &&
    (host === 'localhost' || host === '127.0.0.1');

  if (!isSupabaseHost && !isLocalHost) {
    return {
      valid: false,
      error: 'URL wajib menggunakan https://*.supabase.co atau http://localhost.',
    };
  }

  return {
    valid: true,
    normalized: `${parsed.origin}`,
  };
}

export function validateSupabaseAnonKey(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 20) {
    return { valid: false, error: 'Publishable / Anon Key Supabase tidak valid atau terlalu pendek.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: 'Key tidak boleh mengandung spasi.' };
  }
  return { valid: true };
}

export function validateEmail(raw: string): {
  valid: boolean;
  isGmail: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toLowerCase();
  const strictEmailRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
  if (!normalized || normalized.length > 254 || !strictEmailRegex.test(normalized)) {
    return {
      valid: false,
      isGmail: false,
      normalized,
      error: 'Format alamat email tidak valid. Contoh: namaanda@gmail.com',
    };
  }
  const isGmail = normalized.endsWith('@gmail.com') || normalized.endsWith('@googlemail.com');
  return { valid: true, isGmail, normalized };
}

export interface PasswordValidation {
  valid: boolean;
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasDigit: boolean;
  error?: string;
}

export function validateStrongPassword(password: string): PasswordValidation {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const valid = minLength && hasUpper && hasLower && hasDigit;

  let error: string | undefined;
  if (!minLength) error = 'Password minimal 8 karakter.';
  else if (!hasUpper) error = 'Password wajib mengandung minimal 1 huruf besar (A–Z).';
  else if (!hasLower) error = 'Password wajib mengandung minimal 1 huruf kecil (a–z).';
  else if (!hasDigit) error = 'Password wajib mengandung minimal 1 angka (0–9).';

  return { valid, minLength, hasUpper, hasLower, hasDigit, error };
}

/**
 * Rejects HTML tags, script blocks, inline event handlers, and javascript:/vbscript:/data:text/html URIs.
 */
export function containsUnsafeHtml(input: string): boolean {
  if (!input) return false;
  return (
    /<\/?[a-z][a-z0-9-]*(?:\s+[^<>]*)?\/?>/i.test(input) ||
    /<!--|<!doctype\b/i.test(input) ||
    /\b(?:javascript|vbscript)\s*:/i.test(input) ||
    /\bdata\s*:\s*text\/html/i.test(input) ||
    /\bon(?:error|load|click|mouseover|focus|submit|change|input)\s*=/i.test(input)
  );
}

/**
 * Maps Supabase auth error codes/messages into safe Indonesian user-facing messages.
 * Never leaks stack traces or raw account-existence details on signup/reset.
 */
export function mapSafeAuthError(
  error: unknown,
  context: 'oauth' | 'signin' | 'signup' | 'reset'
): string {
  if (context === 'signup') {
    return 'Permintaan pendaftaran diproses. Jika email valid dan belum aktif, silakan periksa kotak masuk atau folder spam Anda untuk tautan verifikasi.';
  }
  if (context === 'reset') {
    return 'Jika alamat email tersebut terdaftar, tautan pengaturan ulang kata sandi telah dikirim ke kotak masuk Anda.';
  }

  const rawMsg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '').toLowerCase()
      : String(error ?? '').toLowerCase();

  if (rawMsg.includes('invalid login') || rawMsg.includes('invalid credentials')) {
    return 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
  }
  if (rawMsg.includes('email not confirmed')) {
    return 'Email belum terverifikasi. Silakan buka tautan verifikasi di kotak masuk Anda.';
  }
  if (rawMsg.includes('rate limit') || rawMsg.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Mohon tunggu beberapa saat sebelum mencoba lagi.';
  }
  if (rawMsg.includes('network') || rawMsg.includes('fetch')) {
    return 'Koneksi ke server autentikasi terganggu. Pastikan internet aktif atau gunakan Mode Tamu Offline.';
  }
  if (rawMsg.includes('access_denied') || rawMsg.includes('cancel')) {
    return 'Proses masuk dengan Google dibatalkan. Anda dapat mencoba lagi kapan saja.';
  }
  if (rawMsg.includes('bad_oauth_state') || rawMsg.includes('flow state')) {
    return 'Sesi masuk Google sudah kedaluwarsa atau dibuka di tab berbeda. Silakan ulangi proses masuk dengan Google.';
  }
  if (rawMsg.includes('code verifier') || rawMsg.includes('pkce')) {
    return 'Sesi verifikasi peramban belum cocok. Pastikan data situs tidak diblokir lalu coba masuk dengan Google kembali.';
  }
  if (rawMsg.includes('redirect_uri_mismatch') || rawMsg.includes('redirect url')) {
    return 'Alamat pengembalian login Google belum aktif. Silakan hubungi pengelola aplikasi.';
  }
  if (rawMsg.includes('unable to exchange') || rawMsg.includes('server_error')) {
    return 'Proses masuk dengan Google belum berhasil tersambung. Silakan coba kembali beberapa saat lagi.';
  }
  if (rawMsg.includes('signup_disabled')) {
    return 'Pendaftaran akun baru sedang ditutup sementara.';
  }
  if (rawMsg.includes('provider') && rawMsg.includes('not enabled')) {
    return 'Layanan masuk dengan Google sedang belum aktif. Anda dapat masuk dengan email atau mencoba latihan tanpa login.';
  }
  if (context === 'oauth') {
    return 'Proses masuk dengan Google belum berhasil diselesaikan. Silakan coba lagi atau masuk dengan email dan kata sandi.';
  }
  return 'Permintaan masuk belum berhasil diproses. Silakan coba kembali beberapa saat lagi.';
}

/**
 * Extracts OAuth error codes from URL query or hash fragment safely without exposing raw error text.
 */
export function extractSafeOAuthErrorFromUrl(search: string, hash: string): string | null {
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean.includes('=') ? hashClean : '');

  const errCode = searchParams.get('error') || hashParams.get('error');
  const errDesc = searchParams.get('error_description') || hashParams.get('error_description');

  if (!errCode && !errDesc) return null;
  return mapSafeAuthError(`${errCode ?? ''} ${errDesc ?? ''}`, 'oauth');
}

export function isValidSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatCloudStatusLabel(params: {
  isCloudAuthenticated: boolean;
  isSupabaseConfigured: boolean;
  isOnline: boolean;
  source: 'supabase' | 'local';
  total: number;
  compact?: boolean;
}): string {
  const { isCloudAuthenticated, isSupabaseConfigured, isOnline, source, total, compact } = params;
  if (!isCloudAuthenticated) {
    return compact ? 'Tamu Offline' : 'Mode Tamu Offline';
  }
  if (!isOnline) {
    return 'Mode Lokal Offline';
  }
  if (source === 'supabase') {
    if (total === 0) {
      return compact
        ? 'Cloud Terhubung (0 Soal)'
        : 'Cloud Terhubung (0 Soal — Menunggu Admin Mengisi Bank Soal)';
    }
    return compact
      ? `Cloud: ${total.toLocaleString('id-ID')} Soal`
      : `Cloud Terhubung (${total.toLocaleString('id-ID')} Soal)`;
  }
  if (isSupabaseConfigured) {
    return compact
      ? 'Cloud Terhubung (0 Soal)'
      : 'Cloud Terhubung (0 Soal — Menunggu Admin Mengisi Bank Soal)';
  }
  return 'Mode Lokal Offline';
}

