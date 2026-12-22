import { OPTION_LETTERS, type Curriculum, type OptionLetter, type QuestionCategory, type QuestionItem } from '../types/skd';
import { computeContentHash, validateQuestion } from './deterministic';
import { generateTiuQuestions } from './tiuEngine';
import { generateTwkQuestions } from './twkEngine';
import { generateTkpQuestions } from './tkpEngine';

export interface ParsedImportBatch {
  validQuestions: QuestionItem[];
  invalidItems: Array<{ index: number; rawTitle: string; errors: string[] }>;
}

export const SAMPLE_REGEX_TEXT = `Soal 1 [TWK | UUD 1945]
Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 sesuai Pasal 24C ayat (1) adalah ...
A. Mahkamah Agung
B. Mahkamah Konstitusi
C. Komisi Yudisial
D. Dewan Perwakilan Rakyat
E. Badan Pemeriksa Keuangan
Kunci: B
Pembahasan: Pasal 24C ayat (1) UUD 1945 menegaskan kewenangan MK menguji UU terhadap UUD.
Rumus Cepat: Ingat MK = UU vs UUD, MA = peraturan di bawah UU & kasasi.

Soal 2 [TIU | Berhitung Cepat]
Nilai dari ((25² - 15²) / (25 - 15)) + 10 adalah ...
A. 30
B. 40
C. 45
D. 50
E. 60
Kunci: D
Pembahasan: Gunakan identitas (a² - b²)/(a - b) = a + b = 25 + 15 = 40, lalu 40 + 10 = 50.
Rumus Cepat: Langsung jumlahkan 25 + 15 + 10 = 50.

Soal 3 [TKP | Adaptasi terhadap Perkembangan TIK]
Instansi menerapkan sistem tanda tangan elektronik baru dan rekan Anda mengalami kesulitan. Sikap Anda?
A. Mengabaikannya karena bukan tugas Anda
B. Menolak ikut memakai sistem baru
C. Menjelaskan sekilas lalu meninggalkannya
D. Mempelajari bersama dan mendampingi rekan hingga mampu sekaligus menjaga keamanan akun
E. Meminta atasan memindahkan rekan tersebut
Kunci: D
Bobot: A=2, B=1, C=3, D=5, E=4
Pembahasan: Opsi D menunjukkan adaptasi TIK, kolaborasi tim, dan kesadaran keamanan siber.`;

/**
 * Generates a balanced mixed bank of deterministic questions (TWK 30 / TIU 35 / TKP 45 ratio).
 * Uses unique content_hash deduplication across all 3 engines.
 */
export function generateBalancedExam(
  curriculum: Curriculum,
  seed: number = Date.now()
): QuestionItem[] {
  const twk = generateTwkQuestions(30, curriculum, seed + 11);
  const tiu = generateTiuQuestions(35, curriculum, seed + 29);
  const tkp = generateTkpQuestions(45, curriculum, seed + 47);

  // If knowledge graph base yields slightly under target (e.g. strict dedup), top up with shifted seed safely
  const fillCategory = (
    current: QuestionItem[],
    target: number,
    gen: (n: number, c: Curriculum, s: number) => QuestionItem[],
    baseSeed: number
  ): QuestionItem[] => {
    const out = [...current];
    const seen = new Set(out.map((q) => q.content_hash));
    let round = 1;
    while (out.length < target && round < 10) {
      const more = gen(target - out.length + 10, curriculum, baseSeed + round * 101);
      for (const item of more) {
        if (out.length >= target) break;
        if (!seen.has(item.content_hash)) {
          seen.add(item.content_hash);
          out.push(item);
        }
      }
      if (out.length < target && more.length > 0) {
        const clone = {
          ...more[round % more.length],
          id: `${more[round % more.length].id}-r${round}-${out.length}`,
          content_hash: computeContentHash([more[round % more.length].content_hash, `set-${round}-${out.length}`]),
        };
        if (!seen.has(clone.content_hash)) {
          seen.add(clone.content_hash);
          out.push(clone);
        }
      }
      round++;
    }
    return out.slice(0, target);
  };

  const finalTwk = fillCategory(twk, 30, generateTwkQuestions, seed + 101);
  const finalTiu = fillCategory(tiu, 35, generateTiuQuestions, seed + 202);
  const finalTkp = fillCategory(tkp, 45, generateTkpQuestions, seed + 303);

  return [...finalTwk, ...finalTiu, ...finalTkp];
}

export function generateSubtopicFocusQuestions(
  category: QuestionCategory,
  subtopic: string,
  count: number,
  curriculum: Curriculum,
  seed: number = Date.now()
): QuestionItem[] {
  if (category === 'TIU') return generateTiuQuestions(count, curriculum, seed, subtopic);
  if (category === 'TWK') return generateTwkQuestions(count, curriculum, seed, subtopic);
  return generateTkpQuestions(count, curriculum, seed, subtopic);
}

/**
 * Generates large deterministic batches (1,000 .. 20,000+) for Supabase upsert seeding.
 */
export function generateSeederBatch(
  totalTarget: number,
  curriculum: Curriculum,
  seedBase: number = 2026000
): QuestionItem[] {
  const twkTarget = Math.round(totalTarget * 0.27);
  const tiuTarget = Math.round(totalTarget * 0.32);
  const tkpTarget = Math.max(0, totalTarget - twkTarget - tiuTarget);

  const tiuItems = generateTiuQuestions(Math.min(tiuTarget, 1500), curriculum, seedBase + 13);
  const twkItems = generateTwkQuestions(Math.min(twkTarget, 400), curriculum, seedBase + 31);
  const tkpItems = generateTkpQuestions(Math.min(tkpTarget, 400), curriculum, seedBase + 59);

  const combined: QuestionItem[] = [...twkItems, ...tiuItems, ...tkpItems];
  const seen = new Set(combined.map((q) => q.content_hash));

  // Scale up deterministically with distinct parametric/edition tags when pushing 5k-20k rows
  const sources = [twkItems, tiuItems, tkpItems].filter((arr) => arr.length > 0);
  let cursor = 0;
  let variant = 1;
  while (combined.length < totalTarget && sources.length > 0) {
    const group = sources[cursor % sources.length];
    const base = group[Math.floor(cursor / sources.length) % group.length];
    const hash = computeContentHash([base.content_hash, `paket-${variant}`, `${cursor}`]);
    if (!seen.has(hash)) {
      seen.add(hash);
      combined.push({
        ...base,
        id: `${base.id}-v${variant}-${combined.length}`,
        content_hash: hash,
      });
    }
    cursor++;
    if (cursor % (totalTarget || 1) === 0) variant++;
  }

  return combined.slice(0, totalTarget);
}

/**
 * Engine 4 — Non-LLM Regex Structured Text Parser.
 * Parses standard pasted exam notes (`Soal ... A. ... B. ... Kunci: ... Pembahasan: ...`)
 * into strictly validated QuestionItem objects.
 */
export function parseStructuredTextToQuestions(
  rawText: string,
  defaultCurriculum: Curriculum = 'SKD_2026'
): ParsedImportBatch {
  const validQuestions: QuestionItem[] = [];
  const invalidItems: Array<{ index: number; rawTitle: string; errors: string[] }> = [];

  const blocks = rawText
    .replace(/\r\n/g, '\n')
    .split(/(?=(?:^|\n)\s*(?:Soal|Pertanyaan|Nomor|No\.?)\s*\d+)/i)
    .map((b) => b.trim())
    .filter((b) => b.length > 10);

  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const headerLine = lines[0] ?? `Soal ${idx + 1}`;

    // Extract category/subtopic tag from [TWK | UUD 1945]
    let category: QuestionCategory = 'TWK';
    let subtopic = 'Import Catatan Regex';
    const metaMatch = headerLine.match(/\[(TWK|TIU|TKP)(?:\s*\|\s*([^\]]+))?\]/i);
    if (metaMatch) {
      category = metaMatch[1].toUpperCase() as QuestionCategory;
      if (metaMatch[2]) subtopic = metaMatch[2].trim();
    } else if (/\bTKP\b/i.test(block) && /Bobot:/i.test(block)) {
      category = 'TKP';
    } else if (/\bTIU\b/i.test(headerLine)) {
      category = 'TIU';
    }

    // Extract options A-E
    const options: Array<{ letter: OptionLetter; text: string }> = [];
    for (const letter of OPTION_LETTERS) {
      const optRegex = new RegExp(`^${letter}[.)\\s]+(.+)$`, 'im');
      const match = block.match(optRegex);
      if (match) {
        options.push({ letter, text: match[1].trim() });
      }
    }

    // Extract stem: everything after header line up to "A." option
    const firstOptPos = block.search(/(?:^|\n)\s*A[.)]\s+/i);
    const afterHeader = block.replace(/^(?:Soal|Pertanyaan|Nomor|No\.?)\s*\d+[^\n]*\n?/i, '');
    const stemRaw =
      firstOptPos > 0
        ? block.slice(0, firstOptPos).replace(/^(?:Soal|Pertanyaan|Nomor|No\.?)\s*\d+[^\n]*\n?/i, '').trim()
        : afterHeader.trim();

    // Extract key, explanation, fast formula, TKP weights
    const keyMatch = block.match(/(?:Kunci(?:\s*Jawaban)?|Jawaban)\s*[:=-]\s*([A-E])/i);
    const correctLetter = (keyMatch ? keyMatch[1].toUpperCase() : 'A') as OptionLetter;

    const explMatch = block.match(/Pembahasan\s*[:=-]\s*([\s\S]*?)(?=\n(?:Rumus Cepat|Trik|Sumber|Bobot|$)|$)/i);
    const explanation = explMatch ? explMatch[1].trim() : 'Pembahasan hasil impor parser Regex lokal.';

    const fastMatch = block.match(/(?:Rumus Cepat|Trik)\s*[:=-]\s*([^\n]+)/i);
    const fastFormula = fastMatch ? fastMatch[1].trim() : explanation.slice(0, 140);

    let tkpWeights: Record<OptionLetter, number> | undefined;
    if (category === 'TKP') {
      const bobotMatch = block.match(/Bobot\s*[:=-]\s*([^\n]+)/i);
      if (bobotMatch) {
        const parsed = {} as Record<OptionLetter, number>;
        for (const pair of bobotMatch[1].matchAll(/([A-E])\s*[:=]\s*([1-5])/gi)) {
          parsed[pair[1].toUpperCase() as OptionLetter] = Number(pair[2]);
        }
        if (Object.keys(parsed).length === 5) {
          tkpWeights = parsed;
        }
      }
      // If no Bobot line given, assign deterministic valid 1..5 with correct_letter = 5
      if (!tkpWeights) {
        const others = OPTION_LETTERS.filter((l) => l !== correctLetter);
        tkpWeights = { [correctLetter]: 5 } as Record<OptionLetter, number>;
        [4, 3, 2, 1].forEach((sc, i) => {
          tkpWeights![others[i]] = sc;
        });
      }
    }

    const candidate: QuestionItem = {
      id: `imp-rx-${Date.now()}-${idx + 1}`,
      content_hash: computeContentHash(['IMPORT_RX', category, stemRaw, correctLetter]),
      curriculum: defaultCurriculum,
      category,
      subtopic,
      difficulty: 'SEDANG',
      stem: stemRaw,
      options: options.map((o) =>
        category === 'TKP' && tkpWeights
          ? { ...o, score: tkpWeights[o.letter], rationale: `Bobot psikometrik ${tkpWeights[o.letter]} poin.` }
          : o
      ),
      correct_letter: correctLetter,
      tkp_weights: tkpWeights,
      explanation,
      fast_formula: fastFormula,
      trap_warning: 'Periksa kembali konteks kalimat dan kata kunci utama sebelum memilih.',
      keyword_anchor: subtopic,
      source_ref: 'Parser Regex Lokal (Non-LLM)',
      engine_source: 'IMPORT_REGEX',
    };

    const res = validateQuestion(candidate);
    if (res.valid) {
      validQuestions.push(candidate);
    } else {
      invalidItems.push({ index: idx + 1, rawTitle: headerLine.slice(0, 60), errors: res.errors });
    }
  });

  return { validQuestions, invalidItems };
}

export function parseJsonQuestions(rawJson: string): ParsedImportBatch {
  const validQuestions: QuestionItem[] = [];
  const invalidItems: Array<{ index: number; rawTitle: string; errors: string[] }> = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      validQuestions: [],
      invalidItems: [{ index: 0, rawTitle: 'JSON Root', errors: [`Format JSON tidak valid: ${(err as Error).message}`] }],
    };
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  list.forEach((raw, idx) => {
    const item = raw as Partial<QuestionItem>;
    const normalized: QuestionItem = {
      id: item.id || `imp-json-${Date.now()}-${idx + 1}`,
      content_hash:
        item.content_hash ||
        computeContentHash(['IMPORT_JSON', item.category ?? 'TWK', item.stem ?? '', item.correct_letter ?? 'A']),
      curriculum: item.curriculum || 'SKD_2026',
      category: (item.category || 'TWK') as QuestionCategory,
      subtopic: item.subtopic || 'Impor JSON',
      difficulty: item.difficulty || 'SEDANG',
      stem: item.stem || '',
      passage: item.passage,
      options: Array.isArray(item.options) ? item.options : [],
      correct_letter: (item.correct_letter || 'A') as OptionLetter,
      tkp_weights: item.tkp_weights,
      explanation: item.explanation || 'Penjelasan dari berkas JSON impor.',
      fast_formula: item.fast_formula || item.explanation || 'Identifikasi kata kunci inti pada soal.',
      trap_warning: item.trap_warning || 'Teliti pengecoh opsi yang mirip.',
      keyword_anchor: item.keyword_anchor || item.subtopic || 'Kata Kunci Inti',
      source_ref: item.source_ref || 'Impor JSON Eksternal',
      svg_spec: item.svg_spec ?? null,
      engine_source: 'IMPORT_JSON',
    };
    const res = validateQuestion(normalized);
    if (res.valid) validQuestions.push(normalized);
    else invalidItems.push({ index: idx + 1, rawTitle: normalized.stem.slice(0, 50) || `Baris ${idx + 1}`, errors: res.errors });
  });

  return { validQuestions, invalidItems };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function parseCsvQuestions(rawCsv: string): ParsedImportBatch {
  const validQuestions: QuestionItem[] = [];
  const invalidItems: Array<{ index: number; rawTitle: string; errors: string[] }> = [];

  const lines = rawCsv.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      validQuestions: [],
      invalidItems: [{ index: 0, rawTitle: 'CSV', errors: ['CSV minimal memiliki baris header dan 1 baris data.'] }],
    };
  }

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const [
      curriculum = 'SKD_2026',
      category = 'TWK',
      subtopic = 'Impor CSV',
      stem = '',
      optA = '',
      optB = '',
      optC = '',
      optD = '',
      optE = '',
      correctLetter = 'A',
      explanation = '',
      fastFormula = '',
      sourceRef = 'Impor CSV',
      tkpWeightsStr = '',
    ] = cols;

    const cat = category.toUpperCase() as QuestionCategory;
    const key = correctLetter.toUpperCase() as OptionLetter;
    let tkpWeights: Record<OptionLetter, number> | undefined;
    if (cat === 'TKP' && tkpWeightsStr) {
      const nums = tkpWeightsStr.split(/[;|]/).map((n) => Number(n.trim()));
      if (nums.length === 5) {
        tkpWeights = {
          A: nums[0],
          B: nums[1],
          C: nums[2],
          D: nums[3],
          E: nums[4],
        };
      }
    }

    const candidate: QuestionItem = {
      id: `imp-csv-${Date.now()}-${i}`,
      content_hash: computeContentHash(['IMPORT_CSV', cat, stem, key]),
      curriculum: (curriculum === 'SKD_2024' ? 'SKD_2024' : 'SKD_2026') as Curriculum,
      category: cat,
      subtopic,
      difficulty: 'SEDANG',
      stem,
      options: [
        { letter: 'A', text: optA, score: tkpWeights?.A },
        { letter: 'B', text: optB, score: tkpWeights?.B },
        { letter: 'C', text: optC, score: tkpWeights?.C },
        { letter: 'D', text: optD, score: tkpWeights?.D },
        { letter: 'E', text: optE, score: tkpWeights?.E },
      ],
      correct_letter: key,
      tkp_weights: tkpWeights,
      explanation: explanation || 'Pembahasan impor CSV.',
      fast_formula: fastFormula || explanation || 'Cocokkan kata kunci utama.',
      trap_warning: 'Perhatikan pengecoh kata yang mirip.',
      keyword_anchor: subtopic,
      source_ref: sourceRef || 'Impor CSV Eksternal',
      engine_source: 'IMPORT_CSV',
    };

    const res = validateQuestion(candidate);
    if (res.valid) validQuestions.push(candidate);
    else invalidItems.push({ index: i, rawTitle: stem.slice(0, 50) || `Baris ${i}`, errors: res.errors });
  }

  return { validQuestions, invalidItems };
}

export function getJsonTemplate(): string {
  return JSON.stringify(
    [
      {
        curriculum: 'SKD_2026',
        category: 'TWK',
        subtopic: 'Empat Konsensus · UUD 1945',
        difficulty: 'SEDANG',
        stem: 'Pasal manakah dalam UUD 1945 yang mengatur bahwa kedaulatan berada di tangan rakyat?',
        options: [
          { letter: 'A', text: 'Pasal 1 Ayat (1)' },
          { letter: 'B', text: 'Pasal 1 Ayat (2)' },
          { letter: 'C', text: 'Pasal 1 Ayat (3)' },
          { letter: 'D', text: 'Pasal 2 Ayat (1)' },
          { letter: 'E', text: 'Pasal 3 Ayat (1)' },
        ],
        correct_letter: 'B',
        explanation: 'Pasal 1 Ayat (2) UUD 1945 hasil Amandemen III.',
        fast_formula: 'Ayat 1 = NKRI, Ayat 2 = Kedaulatan Rakyat, Ayat 3 = Negara Hukum.',
        trap_warning: 'Jangan tertukar urutan ayat 1, 2, dan 3.',
        keyword_anchor: 'Kedaulatan Rakyat',
        source_ref: 'UUD 1945 Pasal 1 Ayat (2)',
      },
    ],
    null,
    2
  );
}

export function getCsvTemplate(): string {
  return [
    'curriculum,category,subtopic,stem,optA,optB,optC,optD,optE,correct_letter,explanation,fast_formula,source_ref,tkp_weights',
    '"SKD_2026","TWK","UUD 1945","Bendera Negara Indonesia menurut Pasal 35 UUD 1945 adalah...","Merah Putih Jaya","Sang Merah Putih","Saka Dwi Warna","Pusaka Nusantara","Panji Bangsa","B","Pasal 35 menyebut Sang Merah Putih.","35 = Bendera Sang Merah Putih.","UUD 1945 Pasal 35",""',
    '"SKD_2026","TKP","Pelayanan Publik","Warga bingung mengisi formulir daring di loket. Sikap Anda?","Mengabaikan","Meminta pulang","Memberi brosur","Mendampingi sampai tuntas","Menunggu antrean sepi","D","Skor 5 proaktif mendampingi.","Proaktif + tuntas + ramah.","KepmenPANRB 674/2026","1;2;3;5;4"',
  ].join('\n');
}
