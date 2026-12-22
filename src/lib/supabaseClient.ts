import { createClient, type Session, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  BankStats,
  Curriculum,
  ExamScoreReport,
  QuestionItem,
  RemediationItem,
  SupabaseSettings,
  UserProfile,
  UserRole,
} from '../types/skd';
import {
  isValidSafeExternalUrl,
  validateSupabaseAnonKey,
  validateSupabaseUrl,
} from './authValidation';

const STORAGE_KEYS = {
  PROFILE_KEY: 'skd_master_profile_key',
  SUPABASE_CFG: 'skd_master_supabase_cfg',
  LOCAL_BANK: 'skd_master_local_bank_v1',
  ATTEMPTS: 'skd_master_attempts_v1',
  REMEDIATION: 'skd_master_remediation_v1',
  MENTOR: 'skd_master_mentor',
};

function getEnvVar(keys: string[]): string {
  try {
    const metaEnv =
      typeof import.meta !== 'undefined'
        ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        : undefined;
    if (metaEnv) {
      for (const k of keys) {
        const v = metaEnv[k];
        if (typeof v === 'string' && v.trim().length > 0) return v.trim();
      }
    }
  } catch {
    // ignore
  }
  try {
    if (typeof process !== 'undefined' && process.env) {
      for (const k of keys) {
        const v = process.env[k];
        if (typeof v === 'string' && v.trim().length > 0) return v.trim();
      }
    }
  } catch {
    // ignore
  }
  return '';
}

export function loadSupabaseSettings(): SupabaseSettings {
  const envUrl = getEnvVar(['VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
  const envKey = getEnvVar([
    'VITE_SUPABASE_ANON_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ]);

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPABASE_CFG);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseSettings>;
      if (parsed.enabled === false) {
        return { url: envUrl, anonKey: envKey, enabled: false };
      }
      if (parsed.url && parsed.anonKey) {
        const urlCheck = validateSupabaseUrl(parsed.url);
        const keyCheck = validateSupabaseAnonKey(parsed.anonKey);
        if (urlCheck.valid && urlCheck.normalized && keyCheck.valid) {
          return {
            url: urlCheck.normalized,
            anonKey: parsed.anonKey.trim(),
            enabled: true,
          };
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  const envUrlCheck = validateSupabaseUrl(envUrl);
  const envKeyCheck = validateSupabaseAnonKey(envKey);
  return {
    url: envUrlCheck.valid && envUrlCheck.normalized ? envUrlCheck.normalized : '',
    anonKey: envKeyCheck.valid ? envKey : '',
    enabled: Boolean(envUrlCheck.valid && envKeyCheck.valid),
  };
}

export function saveSupabaseSettings(settings: SupabaseSettings): { ok: boolean; error?: string } {
  const cleanUrl = settings.url.trim();
  const cleanKey = settings.anonKey.trim();

  if (settings.enabled || cleanUrl || cleanKey) {
    const urlCheck = validateSupabaseUrl(cleanUrl);
    if (!urlCheck.valid) {
      return { ok: false, error: urlCheck.error };
    }
    const keyCheck = validateSupabaseAnonKey(cleanKey);
    if (!keyCheck.valid) {
      return { ok: false, error: keyCheck.error };
    }
    try {
      localStorage.setItem(
        STORAGE_KEYS.SUPABASE_CFG,
        JSON.stringify({
          url: urlCheck.normalized,
          anonKey: cleanKey,
          enabled: settings.enabled,
        })
      );
      cachedClient = null;
      cachedSignature = '';
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal menyimpan konfigurasi ke penyimpanan perangkat.' };
    }
  }

  try {
    localStorage.setItem(
      STORAGE_KEYS.SUPABASE_CFG,
      JSON.stringify({ url: '', anonKey: '', enabled: false })
    );
    cachedClient = null;
    cachedSignature = '';
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal memperbarui konfigurasi.' };
  }
}

export function hasEnvSupabaseConfig(): boolean {
  const envUrl = getEnvVar(['VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
  const envKey = getEnvVar([
    'VITE_SUPABASE_ANON_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ]);
  return Boolean(
    validateSupabaseUrl(envUrl).valid && validateSupabaseAnonKey(envKey).valid
  );
}

export function isSupabaseConfigured(): boolean {
  const cfg = loadSupabaseSettings();
  return Boolean(
    cfg.enabled &&
      validateSupabaseUrl(cfg.url).valid &&
      validateSupabaseAnonKey(cfg.anonKey).valid
  );
}

/**
 * Re-fetches the currently authenticated user's profile and authoritative role
 * directly from `public.user_profiles`. Never relies on localStorage.
 */
export async function refreshCurrentUserProfile(): Promise<UserProfile | null> {
  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) return null;
  try {
    const {
      data: { user },
      error,
    } = await client.auth.getUser();
    if (error || !user) return null;
    return await fetchUserProfile(user);
  } catch {
    return null;
  }
}

/**
 * Safe storage wrapper for Supabase PKCE code verifier & session persistence.
 * Falls back to in-memory storage if localStorage is blocked or throws (e.g. restricted WebView).
 */
const memoryAuthStorage = new Map<string, string>();
const safeAuthStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // fall through to memory fallback
    }
    return memoryAuthStorage.get(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch {
      // fall through to memory fallback
    }
    memoryAuthStorage.set(key, value);
  },
  removeItem: (key: string): void => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
    } catch {
      // fall through to memory fallback
    }
    memoryAuthStorage.delete(key);
  },
};

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

/**
 * Returns the single shared Supabase client instance (never recreated on React re-renders).
 */
export function getSupabaseClient(): SupabaseClient | null {
  const cfg = loadSupabaseSettings();
  if (!cfg.enabled || !cfg.url || !cfg.anonKey) return null;

  const urlCheck = validateSupabaseUrl(cfg.url);
  if (!urlCheck.valid || !urlCheck.normalized) return null;
  if (!validateSupabaseAnonKey(cfg.anonKey).valid) return null;

  const sig = `${urlCheck.normalized}|${cfg.anonKey}`;
  if (cachedClient && cachedSignature === sig) return cachedClient;

  try {
    cachedClient = createClient(urlCheck.normalized, cfg.anonKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        storage: safeAuthStorage,
      },
    });
    cachedSignature = sig;
    return cachedClient;
  } catch {
    return null;
  }
}

/**
 * Module-level singleton instance initialized once at startup.
 */
export const supabase: SupabaseClient | null = getSupabaseClient();

/**
 * Synchronously builds a temporary default profile (strictly role: 'student')
 * from the verified Supabase Auth session user so the UI can enter LOBBY
 * immediately without waiting on database RPCs.
 */
export function buildDefaultProfileFromUser(user: User): UserProfile {
  const fallbackName =
    (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
    (user.email ? user.email.split('@')[0] : 'Peserta SKD');
  const rawAvatar =
    typeof user.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : undefined;
  const safeAvatar = rawAvatar && isValidSafeExternalUrl(rawAvatar) ? rawAvatar : undefined;

  return {
    id: user.id,
    email: user.email ?? '',
    fullName: fallbackName,
    role: 'student',
    avatarUrl: safeAvatar,
  };
}

/**
 * Fetches authenticated user's profile and authoritative role (`student` | `admin`)
 * strictly from `public.user_profiles`. Never caches or reads `role` from localStorage!
 */
export async function fetchUserProfile(user: User): Promise<UserProfile> {
  const defaultProfile = buildDefaultProfileFromUser(user);
  const fallbackName = defaultProfile.fullName;
  const safeAvatar = defaultProfile.avatarUrl;

  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return defaultProfile;
  }

  try {
    const { data, error } = await client
      .from('user_profiles')
      .select('id, email, full_name, role, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    if (!error && data) {
      const serverRole: UserRole = data.role === 'admin' ? 'admin' : 'student';
      const dbAvatar =
        typeof data.avatar_url === 'string' && isValidSafeExternalUrl(data.avatar_url)
          ? data.avatar_url
          : safeAvatar;
      return {
        id: user.id,
        email: typeof data.email === 'string' ? data.email : defaultProfile.email,
        fullName:
          typeof data.full_name === 'string' && data.full_name.trim()
            ? data.full_name.trim()
            : fallbackName,
        role: serverRole,
        avatarUrl: dbAvatar,
      };
    }

    // Attempt to bootstrap the user's own `student` row if missing (RLS ensures role = 'student')
    if (!data && !error) {
      await client.from('user_profiles').upsert(
        {
          id: user.id,
          email: user.email ?? '',
          full_name: fallbackName,
          role: 'student',
          avatar_url: safeAvatar ?? null,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
    }
  } catch {
    // Always fail closed to 'student' role
  }

  return defaultProfile;
}

export async function signInWithGooglePkce(): Promise<{ error?: unknown }> {
  const client = getSupabaseClient();
  if (!client) {
    return { error: new Error('Supabase belum dikonfigurasi.') };
  }
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  return { error };
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ user?: User; session?: Session; error?: unknown }> {
  const client = getSupabaseClient();
  if (!client) {
    return { error: new Error('Supabase belum dikonfigurasi.') };
  }
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  return { user: data.user ?? undefined, session: data.session ?? undefined, error };
}

export async function signUpWithEmailPassword(
  email: string,
  password: string
): Promise<{ error?: unknown }> {
  const client = getSupabaseClient();
  if (!client) {
    return { error: new Error('Supabase belum dikonfigurasi.') };
  }
  const { error } = await client.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin,
    },
  });
  return { error };
}

export async function sendPasswordResetEmail(email: string): Promise<{ error?: unknown }> {
  const client = getSupabaseClient();
  if (!client) {
    return { error: new Error('Supabase belum dikonfigurasi.') };
  }
  const { error } = await client.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  return { error };
}

/**
 * Signs out of Supabase Auth and clears all user-specific local cache entries.
 * Preserves only the Supabase project connection config so users don't lose URL setup.
 */
export async function signOutAndClearUserCache(): Promise<void> {
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.auth.signOut();
    } catch {
      // Proceed with local cleanup even if network call fails
    }
  }
  try {
    localStorage.removeItem(STORAGE_KEYS.PROFILE_KEY);
    localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.REMEDIATION);
    localStorage.removeItem(STORAGE_KEYS.LOCAL_BANK);
    localStorage.removeItem(STORAGE_KEYS.MENTOR);
  } catch {
    // ignore storage errors
  }
}

export function loadLocalBank(): QuestionItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCAL_BANK);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalBank(items: QuestionItem[]): number {
  const existing = loadLocalBank();
  const map = new Map<string, QuestionItem>();
  for (const q of existing) map.set(q.content_hash, q);
  for (const q of items) map.set(q.content_hash, q);
  const merged = Array.from(map.values());
  try {
    localStorage.setItem(STORAGE_KEYS.LOCAL_BANK, JSON.stringify(merged.slice(0, 4000)));
  } catch {
    try {
      localStorage.setItem(STORAGE_KEYS.LOCAL_BANK, JSON.stringify(merged.slice(0, 500)));
    } catch {
      // ignore quota limits gracefully
    }
  }
  return merged.length;
}

export function loadAttemptsHistory(): ExamScoreReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveExamAttempt(
  report: ExamScoreReport,
  isCloudAuthenticated: boolean
): Promise<void> {
  try {
    const history = loadAttemptsHistory();
    const updated = [report, ...history].slice(0, 20);
    localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }

  if (!isCloudAuthenticated) return;
  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) return;

  try {
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return;
    await client.from('exam_attempts').insert({
      user_id: user.id,
      curriculum: report.curriculum,
      formation_path: report.formationId,
      twk_score: report.twkScore,
      tiu_score: report.tiuScore,
      tkp_score: report.tkpScore,
      total_score: report.totalScore,
      passed_pg: report.overallPassed,
      time_used_seconds: report.timeUsedSeconds,
      completed_at: report.completedAt,
    });
  } catch {
    // Graceful offline resilience
  }
}

export function loadRemediationDeck(): RemediationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REMEDIATION);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function mergeRemediationDeck(
  newItems: RemediationItem[],
  isCloudAuthenticated: boolean
): Promise<RemediationItem[]> {
  const existing = loadRemediationDeck();
  const byHash = new Map<string, RemediationItem>();
  for (const item of existing) byHash.set(item.question.content_hash, item);
  for (const item of newItems) {
    const prev = byHash.get(item.question.content_hash);
    if (prev) {
      byHash.set(item.question.content_hash, {
        ...item,
        attempts: prev.attempts + 1,
      });
    } else {
      byHash.set(item.question.content_hash, item);
    }
  }
  const merged = Array.from(byHash.values()).slice(0, 250);
  try {
    localStorage.setItem(STORAGE_KEYS.REMEDIATION, JSON.stringify(merged));
  } catch {
    // ignore
  }

  if (!isCloudAuthenticated || newItems.length === 0) return merged;
  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) return merged;

  try {
    const {
      data: { user },
    } = await client.auth.getUser();
    if (!user) return merged;
    const rows = newItems.slice(0, 50).map((it) => ({
      user_id: user.id,
      content_hash: it.question.content_hash,
      category: it.question.category,
      subtopic: it.question.subtopic,
      reason: it.reason,
      last_time_seconds: it.lastTimeSeconds,
      payload: it.question,
    }));
    await client.from('remediation_deck').upsert(rows, { onConflict: 'user_id,content_hash' });
  } catch {
    // resilient offline fallback
  }
  return merged;
}

export function clearRemediationItem(contentHash: string): RemediationItem[] {
  const next = loadRemediationDeck().filter((it) => it.question.content_hash !== contentHash);
  try {
    localStorage.setItem(STORAGE_KEYS.REMEDIATION, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

/**
 * Fetches question bank stats via RPC `get_bank_stats` (only in authenticated cloud mode).
 * Falls back cleanly to local stats otherwise.
 */
export async function fetchBankStats(
  isCloudAuthenticated: boolean,
  options?: { allowEnvCheck?: boolean }
): Promise<BankStats> {
  const client =
    isCloudAuthenticated || options?.allowEnvCheck ? getSupabaseClient() : null;
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  if (client && isOnline) {
    try {
      const { data, error } = await client.rpc('get_bank_stats');
      if (!error && data !== null && data !== undefined) {
        const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
        if (row && typeof row === 'object' && 'total' in row) {
          return {
            total: Number(row.total) || 0,
            twk: Number(row.twk) || 0,
            tiu: Number(row.tiu) || 0,
            tkp: Number(row.tkp) || 0,
            skd2026: Number(row.skd_2026 ?? row.skd2026) || 0,
            skd2024: Number(row.skd_2024 ?? row.skd2024) || 0,
            source: 'supabase',
          };
        }
      }
      // If user is authenticated & online with valid Supabase config, try exact head count
      if (isCloudAuthenticated) {
        const { count, error: cntErr } = await client
          .from('skd_questions')
          .select('*', { count: 'exact', head: true });
        if (!cntErr) {
          return {
            total: Number(count) || 0,
            twk: 0,
            tiu: 0,
            tkp: 0,
            skd2026: 0,
            skd2024: 0,
            source: 'supabase',
          };
        }
      }
    } catch {
      // Fall back to local stats below
    }
  }

  const local = loadLocalBank();
  const twk = local.filter((q) => q.category === 'TWK').length;
  const tiu = local.filter((q) => q.category === 'TIU').length;
  const tkp = local.filter((q) => q.category === 'TKP').length;
  const skd2026 = local.filter((q) => q.curriculum === 'SKD_2026' || q.curriculum === 'BOTH').length;
  const skd2024 = local.filter((q) => q.curriculum === 'SKD_2024' || q.curriculum === 'BOTH').length;

  return {
    total: local.length,
    twk,
    tiu,
    tkp,
    skd2026,
    skd2024,
    source: 'local',
  };
}

/**
 * Pulls exact balanced 110 questions via Supabase RPC `get_balanced_skd_exam`.
 * Never called in Guest Offline mode.
 */
export async function fetchBalancedExamFromSupabase(
  curriculum: Curriculum,
  isCloudAuthenticated: boolean,
  twkLimit = 30,
  tiuLimit = 35,
  tkpLimit = 45
): Promise<QuestionItem[] | null> {
  if (!isCloudAuthenticated) return null;
  const client = getSupabaseClient();
  if (!client || (typeof navigator !== 'undefined' && !navigator.onLine)) return null;

  try {
    const { data, error } = await client.rpc('get_balanced_skd_exam', {
      p_curriculum: curriculum,
      p_twk_limit: twkLimit,
      p_tiu_limit: tiuLimit,
      p_tkp_limit: tkpLimit,
    });
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data as QuestionItem[];
  } catch {
    return null;
  }
}

/**
 * Admin-only batch upsert to Supabase in chunks of 200 with `onConflict: 'content_hash'`
 * and automatic retry with backoff (up to 2 retries per batch).
 */
export async function upsertQuestionsBatch(
  questions: QuestionItem[],
  onProgress?: (done: number, total: number, mode: 'supabase' | 'local') => void
): Promise<{ uploaded: number; mode: 'supabase' | 'local'; error?: string }> {
  saveLocalBank(questions);
  const client = getSupabaseClient();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  if (!client || !isOnline) {
    onProgress?.(questions.length, questions.length, 'local');
    return {
      uploaded: questions.length,
      mode: 'local',
      error: !client
        ? 'Supabase belum dikonfigurasi — bank soal disimpan ke penyimpanan lokal offline.'
        : 'Perangkat offline — bank soal disimpan ke penyimpanan lokal.',
    };
  }

  const chunkSize = 200;
  let uploaded = 0;

  try {
    for (let i = 0; i < questions.length; i += chunkSize) {
      const chunk = questions.slice(i, i + chunkSize).map((q) => ({
        content_hash: q.content_hash,
        curriculum: q.curriculum,
        category: q.category,
        subtopic: q.subtopic,
        difficulty: q.difficulty,
        stem: q.stem,
        passage: q.passage ?? null,
        options: q.options,
        correct_letter: q.correct_letter,
        tkp_weights: q.tkp_weights ?? null,
        explanation: q.explanation,
        fast_formula: q.fast_formula,
        trap_warning: q.trap_warning,
        keyword_anchor: q.keyword_anchor,
        source_ref: q.source_ref,
        svg_spec: q.svg_spec ?? null,
        data_table: q.data_table ?? null,
        engine_source: q.engine_source,
      }));

      let lastErr: string | undefined;
      let succeeded = false;
      for (let attempt = 0; attempt <= 2; attempt++) {
        const { error } = await client
          .from('skd_questions')
          .upsert(chunk, { onConflict: 'content_hash' });
        if (!error) {
          succeeded = true;
          break;
        }
        lastErr = error.message;
        // Do not retry permission/RLS errors
        if (/permission|policy|row-level security|jwt|401|403/i.test(lastErr)) {
          break;
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        }
      }

      if (!succeeded) {
        return {
          uploaded,
          mode: 'local',
          error: `Gagal upsert batch ${Math.floor(i / chunkSize) + 1}: ${lastErr ?? 'ditolak oleh kebijakan server'}. Pastikan akun Anda memiliki role admin di public.user_profiles.`,
        };
      }
      uploaded += chunk.length;
      onProgress?.(uploaded, questions.length, 'supabase');
    }
    return { uploaded, mode: 'supabase' };
  } catch (err) {
    return {
      uploaded,
      mode: 'local',
      error: `Koneksi Supabase terputus: ${(err as Error).message}. Data tetap tersimpan lokal.`,
    };
  }
}

/**
 * Admin-only helper to delete all questions for a specific category (`TWK` | `TIU` | `TKP`)
 * from Supabase (`skd_questions`) and local cache.
 */
export async function deleteQuestionsByCategory(
  category: 'TWK' | 'TIU' | 'TKP'
): Promise<{ ok: boolean; mode: 'supabase' | 'local'; error?: string }> {
  try {
    const remaining = loadLocalBank().filter((q) => q.category !== category);
    localStorage.setItem(STORAGE_KEYS.LOCAL_BANK, JSON.stringify(remaining));
  } catch {
    // ignore storage errors
  }

  const client = getSupabaseClient();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!client || !isOnline) {
    return {
      ok: true,
      mode: 'local',
      error: !client
        ? `Soal ${category} di penyimpanan lokal telah dihapus (Supabase belum aktif).`
        : `Perangkat offline — soal ${category} lokal telah dihapus.`,
    };
  }

  try {
    const { error } = await client.from('skd_questions').delete().eq('category', category);
    if (error) {
      return {
        ok: false,
        mode: 'local',
        error: `Gagal menghapus soal ${category} di server: ${error.message}. Pastikan akun Anda memiliki role admin.`,
      };
    }
    return { ok: true, mode: 'supabase' };
  } catch (err) {
    return {
      ok: false,
      mode: 'local',
      error: `Koneksi terputus saat menghapus soal ${category}: ${(err as Error).message}`,
    };
  }
}

/**
 * Admin-only helper to wipe the entire `skd_questions` table in Supabase and local cache
 * before rebuilding a fresh BKN-standard bank.
 */
export async function deleteAllQuestions(): Promise<{
  ok: boolean;
  mode: 'supabase' | 'local';
  error?: string;
}> {
  try {
    localStorage.removeItem(STORAGE_KEYS.LOCAL_BANK);
  } catch {
    // ignore storage errors
  }

  const client = getSupabaseClient();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!client || !isOnline) {
    return {
      ok: true,
      mode: 'local',
      error: !client
        ? 'Bank soal lokal telah dikosongkan (Supabase belum aktif).'
        : 'Perangkat offline — bank soal lokal telah dikosongkan.',
    };
  }

  try {
    const { error } = await client.from('skd_questions').delete().not('id', 'is', null);
    if (error) {
      return {
        ok: false,
        mode: 'local',
        error: `Gagal mengosongkan bank soal di server: ${error.message}. Pastikan akun Anda memiliki role admin.`,
      };
    }
    return { ok: true, mode: 'supabase' };
  } catch (err) {
    return {
      ok: false,
      mode: 'local',
      error: `Koneksi terputus saat mengosongkan bank soal: ${(err as Error).message}`,
    };
  }
}

export const SUPABASE_SQL_SCHEMA = `-- SKD MASTER 2026 — SECURE CLOUD EDITION (PKCE + RLS + 20.000+ Soal)
create table if not exists public.user_profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  avatar_url text,
  created_at timestamptz default now()
);

alter table public.user_profiles enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "users_read_own_profile" on public.user_profiles;
create policy "users_read_own_profile" on public.user_profiles
  for select using (auth.uid() = id);

drop policy if exists "users_insert_own_student_profile" on public.user_profiles;
create policy "users_insert_own_student_profile" on public.user_profiles
  for insert with check (auth.uid() = id and role = 'student');

drop policy if exists "users_update_own_profile_no_role_change" on public.user_profiles;
create policy "users_update_own_profile_no_role_change" on public.user_profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.user_profiles where id = auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_profiles (id, email, full_name, role, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'Peserta'), '@', 1)),
    'student',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.skd_questions (
  id uuid default gen_random_uuid() primary key,
  content_hash text unique not null,
  curriculum text not null default 'BOTH',
  category text not null check (category in ('TWK', 'TIU', 'TKP')),
  subtopic text not null,
  difficulty text not null default 'SEDANG',
  stem text not null,
  passage text,
  options jsonb not null,
  correct_letter text not null,
  tkp_weights jsonb,
  explanation text not null,
  fast_formula text not null,
  trap_warning text,
  keyword_anchor text,
  source_ref text,
  svg_spec jsonb,
  data_table jsonb,
  engine_source text,
  created_at timestamptz default now()
);

create index if not exists idx_skd_cat_curr on public.skd_questions(category, curriculum);
alter table public.skd_questions enable row level security;

drop policy if exists "authenticated_read_questions" on public.skd_questions;
create policy "authenticated_read_questions" on public.skd_questions
  for select using (auth.role() = 'authenticated');

drop policy if exists "admin_manage_questions" on public.skd_questions;
create policy "admin_manage_questions" on public.skd_questions
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.exam_attempts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  curriculum text not null,
  formation_path text not null,
  twk_score int not null,
  tiu_score int not null,
  tkp_score int not null,
  total_score int not null,
  passed_pg boolean not null,
  time_used_seconds int not null,
  completed_at timestamptz default now()
);

alter table public.exam_attempts enable row level security;
drop policy if exists "users_own_attempts" on public.exam_attempts;
create policy "users_own_attempts" on public.exam_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.remediation_deck (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade default auth.uid() not null,
  content_hash text not null,
  category text not null,
  subtopic text not null,
  reason text not null,
  last_time_seconds int default 0,
  payload jsonb not null,
  unique(user_id, content_hash)
);

alter table public.remediation_deck enable row level security;
drop policy if exists "users_own_remediation" on public.remediation_deck;
create policy "users_own_remediation" on public.remediation_deck
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.get_bank_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total', count(*),
    'twk', count(*) filter (where category = 'TWK'),
    'tiu', count(*) filter (where category = 'TIU'),
    'tkp', count(*) filter (where category = 'TKP'),
    'skd_2026', count(*) filter (where curriculum in ('SKD_2026', 'BOTH')),
    'skd_2024', count(*) filter (where curriculum in ('SKD_2024', 'BOTH'))
  ) from public.skd_questions;
$$;

create or replace function public.get_balanced_skd_exam(
  p_curriculum text default 'SKD_2026',
  p_twk_limit int default 30,
  p_tiu_limit int default 35,
  p_tkp_limit int default 45
)
returns setof public.skd_questions language sql stable security definer set search_path = public as $$
  (select * from public.skd_questions where category = 'TWK' and curriculum in (p_curriculum, 'BOTH') order by random() limit least(p_twk_limit, 40))
  union all
  (select * from public.skd_questions where category = 'TIU' and curriculum in (p_curriculum, 'BOTH') order by random() limit least(p_tiu_limit, 45))
  union all
  (select * from public.skd_questions where category = 'TKP' and curriculum in (p_curriculum, 'BOTH') order by random() limit least(p_tkp_limit, 55));
$$;`;
