import type { OptionLetter, QuestionItem, SanitizedExamQuestion } from '../types/skd';
import { containsUnsafeHtml } from '../lib/authValidation';

/** Fast deterministic seeded PRNG (Mulberry32) */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pickOne<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffleDeterministic<T>(rng: () => number, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Deterministic FNV-1a dual-lane 64-bit hex hash for content deduplication */
export function computeContentHash(parts: string[]): string {
  const input = parts.join('|').trim().toLowerCase().replace(/\s+/g, ' ');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i * 31) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `skd_${part1}${part2}`;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function formatFraction(num: number, den: number): string {
  if (den === 0) return '0';
  const sign = (num < 0) !== (den < 0) ? '−' : '';
  const n = Math.abs(Math.round(num));
  const d = Math.abs(Math.round(den));
  const g = gcd(n, d);
  const sn = n / g;
  const sd = d / g;
  if (sd === 1) return `${sign}${sn}`;
  return `${sign}\\frac{${sn}}{${sd}}`;
}

export function formatMixedFraction(num: number, den: number): string {
  if (den === 0) return '0';
  const n = Math.abs(Math.round(num));
  const d = Math.abs(Math.round(den));
  const g = gcd(n, d);
  const sn = n / g;
  const sd = d / g;
  const sign = (num < 0) !== (den < 0) ? '−' : '';
  if (sd === 1) return `${sign}${sn}`;
  const whole = Math.floor(sn / sd);
  const rem = sn % sd;
  if (whole === 0) return `${sign}\\frac{${rem}}{${sd}}`;
  return `${sign}\\mix{${whole}}{${rem}}{${sd}}`;
}

export function formatDecimalId(value: number, maxFractionDigits = 2): string {
  const factor = Math.pow(10, maxFractionDigits);
  const rounded = Math.round(value * factor) / factor;
  if (Number.isInteger(rounded)) return rounded.toLocaleString('id-ID');
  return rounded.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: maxFractionDigits,
  });
}

export function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

/** Strips all answer keys, TKP weights, explanations, and formulas before entering EXAM DOM */
export function sanitizeQuestionForExam(q: QuestionItem): SanitizedExamQuestion {
  return {
    id: q.id,
    content_hash: q.content_hash,
    curriculum: q.curriculum,
    category: q.category,
    subtopic: q.subtopic,
    difficulty: q.difficulty,
    stem: q.stem,
    passage: q.passage,
    options: q.options.map((opt) => ({
      letter: opt.letter,
      text: opt.text,
    })),
    svg_spec: q.svg_spec ?? null,
    data_table: q.data_table ?? null,
  };
}

/** Strict validator used by deterministic engines, JSON/CSV importer, and Regex text parser */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateQuestion(q: Partial<QuestionItem>): ValidationResult {
  const errors: string[] = [];
  if (!q.stem || q.stem.trim().length < 5) {
    errors.push('Teks soal terlalu pendek atau kosong.');
  }
  if (!q.category || !['TWK', 'TIU', 'TKP'].includes(q.category)) {
    errors.push('Kategori harus TWK, TIU, atau TKP.');
  }
  if (!Array.isArray(q.options) || q.options.length !== 5) {
    errors.push('Harus memiliki tepat 5 opsi jawaban (A–E).');
  } else {
    const letters = q.options.map((o) => o.letter).sort().join('');
    if (letters !== 'ABCDE') {
      errors.push('Huruf opsi harus lengkap A, B, C, D, dan E.');
    }
    const emptyOpt = q.options.find((o) => !o.text || o.text.trim().length === 0);
    if (emptyOpt) {
      errors.push(`Teks opsi ${emptyOpt.letter} kosong.`);
    }
  }
  if (!q.correct_letter || !['A', 'B', 'C', 'D', 'E'].includes(q.correct_letter)) {
    errors.push('Kunci jawaban harus salah satu dari A–E.');
  }
  if (q.category === 'TKP') {
    const weights = q.tkp_weights;
    if (!weights) {
      errors.push('Soal TKP wajib memiliki bobot skor 1–5 untuk tiap opsi.');
    } else {
      const vals = (['A', 'B', 'C', 'D', 'E'] as OptionLetter[]).map((l) => weights[l]);
      const sorted = [...vals].sort((a, b) => a - b).join(',');
      const sum = vals.reduce((acc, v) => acc + (Number(v) || 0), 0);
      if (sorted !== '1,2,3,4,5' || sum !== 15) {
        errors.push(`Bobot TKP harus permutasi unik 1–5 (total = 15), ditemukan total = ${sum}.`);
      }
      if (q.correct_letter && weights[q.correct_letter] !== 5) {
        errors.push('correct_letter pada TKP harus menunjuk ke opsi berbobot 5.');
      }
    }
  }
  if (q.svg_spec) {
    const sigs = (['A', 'B', 'C', 'D', 'E'] as OptionLetter[]).map(
      (l) => q.svg_spec?.options?.[l]?.signature
    );
    if (new Set(sigs).size !== 5) {
      errors.push('Soal Figural SVG wajib memiliki 5 signature opsi gambar yang unik.');
    }
  }
  const fieldsToScan = [
    q.stem,
    q.passage,
    q.subtopic,
    q.explanation,
    q.fast_formula,
    q.trap_warning,
    q.keyword_anchor,
    q.source_ref,
    ...(Array.isArray(q.options) ? q.options.flatMap((o) => [o.text, o.rationale]) : []),
  ];
  if (fieldsToScan.some((val) => typeof val === 'string' && containsUnsafeHtml(val))) {
    errors.push('Konten mengandung tag HTML/skrip yang tidak diizinkan demi keamanan (Anti-XSS).');
  }
  return { valid: errors.length === 0, errors };
}

export function formatSecondsMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationReadable(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins === 0) return `${secs} dtk`;
  return `${mins}m ${secs}d`;
}
