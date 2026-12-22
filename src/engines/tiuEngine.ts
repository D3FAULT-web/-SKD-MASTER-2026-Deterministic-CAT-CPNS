import {
  OPTION_LETTERS,
  type Curriculum,
  type FiguralCellSpec,
  type OptionLetter,
  type QuestionItem,
  type SvgShapePrimitive,
  type SvgSpec,
} from '../types/skd';
import {
  computeContentHash,
  formatFraction,
  formatMixedFraction,
  formatRupiah,
  gcd,
  mulberry32,
  pickOne,
  randInt,
  shuffleDeterministic,
} from './deterministic';

function buildUniqueNumericOptions(
  rng: () => number,
  correctVal: number,
  formatter: (n: number) => string,
  deltas: number[]
): { options: { letter: OptionLetter; text: string }[]; correctLetter: OptionLetter } {
  const uniqueVals = new Set<number>([correctVal]);
  const poolDeltas = shuffleDeterministic(rng, deltas);
  for (const d of poolDeltas) {
    if (uniqueVals.size >= 5) break;
    const candidate = correctVal + d;
    if (candidate !== correctVal && !uniqueVals.has(candidate)) {
      uniqueVals.add(candidate);
    }
  }
  let step = 1;
  while (uniqueVals.size < 5) {
    uniqueVals.add(correctVal + step * 3);
    step++;
  }
  const ordered = shuffleDeterministic(rng, Array.from(uniqueVals));
  const correctIdx = ordered.indexOf(correctVal);
  return {
    options: ordered.map((v, idx) => ({
      letter: OPTION_LETTERS[idx],
      text: formatter(v),
    })),
    correctLetter: OPTION_LETTERS[correctIdx],
  };
}

function buildUniqueStringOptions(
  rng: () => number,
  correctText: string,
  distractors: string[]
): { options: { letter: OptionLetter; text: string }[]; correctLetter: OptionLetter } {
  const unique = new Set<string>([correctText]);
  for (const d of distractors) {
    if (unique.size >= 5) break;
    if (d && d !== correctText) unique.add(d);
  }
  const fallbacks = [
    'Informasi tidak cukup untuk menentukan hubungan.',
    'Tidak dapat ditarik simpulan yang pasti.',
    'Seluruh pernyataan saling bertentangan.',
    'Hubungan kedua variabel bersifat tetap.',
  ];
  for (const f of fallbacks) {
    if (unique.size >= 5) break;
    unique.add(f);
  }
  const ordered = shuffleDeterministic(rng, Array.from(unique).slice(0, 5));
  return {
    options: ordered.map((text, i) => ({ letter: OPTION_LETTERS[i], text })),
    correctLetter: OPTION_LETTERS[ordered.indexOf(correctText)],
  };
}

// ------------------------------------------------------------------
// 1. TIU NUMERIK: BERHITUNG CEPAT (BKN TEXTBOOK STANDARD)
// ------------------------------------------------------------------
const BKN_SPECIAL_PERCENTAGES: Array<{
  label: string;
  fracNum: number;
  fracDen: number;
  fracLabel: string;
}> = [
  { label: '12,5%', fracNum: 1, fracDen: 8, fracLabel: '\\frac{1}{8}' },
  { label: '25%', fracNum: 1, fracDen: 4, fracLabel: '\\frac{1}{4}' },
  { label: '37,5%', fracNum: 3, fracDen: 8, fracLabel: '\\frac{3}{8}' },
  { label: '62,5%', fracNum: 5, fracDen: 8, fracLabel: '\\frac{5}{8}' },
  { label: '75%', fracNum: 3, fracDen: 4, fracLabel: '\\frac{3}{4}' },
  { label: '87,5%', fracNum: 7, fracDen: 8, fracLabel: '\\frac{7}{8}' },
  { label: '33\\frac{1}{3}%', fracNum: 1, fracDen: 3, fracLabel: '\\frac{1}{3}' },
  { label: '66\\frac{2}{3}%', fracNum: 2, fracDen: 3, fracLabel: '\\frac{2}{3}' },
  { label: '16\\frac{2}{3}%', fracNum: 1, fracDen: 6, fracLabel: '\\frac{1}{6}' },
  { label: '20%', fracNum: 1, fracDen: 5, fracLabel: '\\frac{1}{5}' },
  { label: '40%', fracNum: 2, fracDen: 5, fracLabel: '\\frac{2}{5}' },
];

const BKN_DENOMINATORS = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 20, 25] as const;

function buildFractionDistractors(
  rng: () => number,
  ansNum: number,
  ansDen: number,
  mode: 'mixed' | 'proper' = 'mixed'
): { options: { letter: OptionLetter; text: string }[]; correctLetter: OptionLetter } {
  const fmt = mode === 'mixed' ? formatMixedFraction : formatFraction;
  const g0 = gcd(ansNum, ansDen);
  const sNum = ansNum / g0;
  const sDen = ansDen / g0;
  const correctText = fmt(sNum, sDen);

  const rawCandidates = [
    fmt(sNum + sDen, sDen),
    fmt(Math.max(1, sNum - sDen), sDen),
    fmt(sNum + 1, sDen),
    fmt(Math.max(1, sNum - 1), sDen),
    fmt(sNum + 2, sDen),
    fmt(Math.max(1, sNum - 2), sDen),
    fmt(sNum, sDen + 1),
    fmt(sNum + sDen + 1, sDen),
    fmt(Math.max(1, sNum + 1), Math.max(2, sDen - 1)),
  ];
  return buildUniqueStringOptions(rng, correctText, rawCandidates);
}

function genBerhitungCepat(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const mode = seedIndex % 5;

  if (mode === 0) {
    // Aljabar identitas selisih kuadrat (termasuk pola tahun 2026² - 2024²)
    const isYearPattern = seedIndex % 10 === 0;
    const b = isYearPattern ? pickOne(rng, [2020, 2022, 2023, 2024, 2025]) : randInt(rng, 14, 98);
    const diff = isYearPattern ? pickOne(rng, [1, 2, 3, 4]) : randInt(rng, 3, 24);
    const a = b + diff;
    const c = randInt(rng, 12, 95);

    if (isYearPattern && seedIndex % 20 === 0) {
      // Bentuk langsung (a² - b²) + c atau (a² - b²)/(a - b) - c
      const ans = (a - b) * (a + b);
      const { options, correctLetter } = buildUniqueNumericOptions(
        rng,
        ans,
        (v) => v.toLocaleString('id-ID'),
        [a + b - ans, -2 * diff, 2 * diff, 4, -4, 10, -10, diff * 10]
      );
      const stem = `Tanpa menghitung kuadrat secara manual, tentukan nilai eksak dari ${a}^{2} − ${b}^{2} = ...`;
      return {
        id: `tiu-alg-${curriculum}-${seedIndex}`,
        content_hash: computeContentHash(['TIU', 'BERHITUNG_ALG_DIFF', `${a}`, `${b}`]),
        curriculum: 'BOTH',
        category: 'TIU',
        subtopic: 'TIU Numerik · Berhitung Cepat',
        difficulty: 'SEDANG',
        stem,
        options,
        correct_letter: correctLetter,
        explanation: `Gunakan identitas selisih kuadrat: a^{2} − b^{2} = (a − b) \\times (a + b). Diperoleh (${a} − ${b}) \\times (${a} + ${b}) = ${diff} \\times ${(a + b).toLocaleString('id-ID')} = ${ans.toLocaleString('id-ID')}.`,
        fast_formula: `a^{2} − b^{2} = (a − b) \\times (a + b) = ${diff} \\times ${(a + b).toLocaleString('id-ID')} = ${ans.toLocaleString('id-ID')}.`,
        trap_warning: `Jangan menguadratkan ${a}^{2} dan ${b}^{2} secara manual karena rawan salah hitung dan menyita waktu.`,
        keyword_anchor: 'Pola Selisih Kuadrat a^{2} − b^{2}',
        source_ref: 'Aljabar Eksak · Kisi-Kisi TIU Resmi',
        engine_source: 'TIU_ENGINE',
      };
    }

    const ans = a + b + c;
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      ans,
      (v) => v.toLocaleString('id-ID'),
      [-2 * diff, -diff, -10, 10, diff, 2, -2, 12, -12]
    );
    const stem = `Hitunglah nilai dari \\frac{${a}^{2} − ${b}^{2}}{${a} − ${b}} + ${c} = ...`;
    return {
      id: `tiu-alg-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'BERHITUNG_ALG', `${a}`, `${b}`, `${c}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Berhitung Cepat',
      difficulty: 'MUDAH',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Uraikan pembilang dengan identitas a^{2} − b^{2} = (a − b)(a + b). Suku (${a} − ${b}) saling meniadakan sehingga \\frac{${a}^{2} − ${b}^{2}}{${a} − ${b}} = ${a} + ${b} = ${(a + b).toLocaleString('id-ID')}. Ditambah ${c} menghasilkan ${ans.toLocaleString('id-ID')}.`,
      fast_formula: `\\frac{a^{2} − b^{2}}{a − b} langsung menjadi a + b = ${a} + ${b} = ${(a + b).toLocaleString('id-ID')}, lalu + ${c} = ${ans.toLocaleString('id-ID')}.`,
      trap_warning: `Jangan menguadratkan ${a}^{2} dan ${b}^{2} satu per satu; langsung coret faktor (${a} − ${b}).`,
      keyword_anchor: 'Identitas \\frac{a^{2} − b^{2}}{a − b} = a + b',
      source_ref: 'Aljabar Eksak · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 1) {
    // Pecahan campuran dengan penyebut resmi BKN & penyederhanaan FPB
    const d1 = pickOne(rng, BKN_DENOMINATORS.slice(0, 8)); // 2,3,4,5,6,8,9,10
    const d2 = pickOne(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 20, 25].filter((d) => d !== d1 || d1 <= 6));
    const n1 = randInt(rng, 1, d1 - 1);
    const n2 = randInt(rng, 1, d2 - 1);
    const w1 = randInt(rng, 1, 6);
    const w2 = randInt(rng, 1, 5);
    const commonDen = (d1 * d2) / gcd(d1, d2);
    const val1 = (w1 * d1 + n1) * (commonDen / d1);
    const val2 = (w2 * d2 + n2) * (commonDen / d2);

    const trySub = seedIndex % 10 === 6 && val1 > val2;
    const op = trySub ? '−' : '+';
    const resNum = trySub ? val1 - val2 : val1 + val2;
    const g = gcd(resNum, commonDen);
    const ansText = formatMixedFraction(resNum / g, commonDen / g);
    const { options, correctLetter } = buildFractionDistractors(rng, resNum, commonDen, 'mixed');

    const term1 = `\\mix{${w1}}{${n1}}{${d1}}`;
    const term2 = `\\mix{${w2}}{${n2}}{${d2}}`;
    const stem = `Hasil paling sederhana dari ${term1} ${op} ${term2} adalah ...`;
    return {
      id: `tiu-pec-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'PECAHAN', op, `${w1}`, `${n1}`, `${d1}`, `${w2}`, `${n2}`, `${d2}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Berhitung Cepat',
      difficulty: 'SEDANG',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Ubah ke penyebut persekutuan terkecil (KPK = ${commonDen}): \\frac{${val1}}{${commonDen}} ${op} \\frac{${val2}}{${commonDen}} = \\frac{${resNum}}{${commonDen}}. Sederhanakan dengan FPB ${g} diperoleh ${ansText}.`,
      fast_formula: `Pisahkan bilangan bulat (${w1} ${op} ${w2}), lalu hitung pecahan dengan KPK ${commonDen} dan sederhanakan memakai FPB ${g}.`,
      trap_warning: 'Jangan langsung menjumlahkan atau mengurangkan pembilang tanpa menyamakan penyebut terlebih dahulu.',
      keyword_anchor: 'Pecahan Campuran & Penyederhanaan FPB',
      source_ref: 'Aritmetika Pecahan · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 2) {
    // Persentase istimewa BKN (12,5%, 37,5%, 62,5%, 33 1/3%, dll.) — hasil PASTI bulat!
    const sp = pickOne(rng, BKN_SPECIAL_PERCENTAGES);
    const multiplier = randInt(rng, 6, 38);
    const step = sp.fracDen * (rng() < 0.5 ? 2 : 5);
    const base = step * multiplier;
    const ans = (base * sp.fracNum) / sp.fracDen;
    const secondPct = pickOne(rng, [20, 25, 40, 50]);
    const useChained = seedIndex % 10 === 2 && ans % (100 / gcd(100, secondPct)) === 0;

    if (useChained) {
      const chainedAns = (ans * secondPct) / 100;
      const { options, correctLetter } = buildUniqueNumericOptions(
        rng,
        chainedAns,
        (v) => v.toLocaleString('id-ID'),
        [ans - chainedAns, 6, -6, 12, -12, 8, -8, 15, -15]
      );
      const stem = `Berapakah nilai dari ${sp.label} dari ${secondPct}% dari ${base.toLocaleString('id-ID')}?`;
      return {
        id: `tiu-pct-${curriculum}-${seedIndex}`,
        content_hash: computeContentHash(['TIU', 'PERSEN_IST', sp.label, `${secondPct}`, `${base}`]),
        curriculum: 'BOTH',
        category: 'TIU',
        subtopic: 'TIU Numerik · Berhitung Cepat',
        difficulty: 'SEDANG',
        stem,
        options,
        correct_letter: correctLetter,
        explanation: `Ubah persen istimewa ke pecahan sederhana: ${sp.label} = ${sp.fracLabel} dan ${secondPct}% = ${formatFraction(secondPct, 100)}. Sehingga ${sp.fracLabel} \\times ${formatFraction(secondPct, 100)} \\times ${base.toLocaleString('id-ID')} = ${chainedAns.toLocaleString('id-ID')}.`,
        fast_formula: `Ganti ${sp.label} menjadi ${sp.fracLabel}, lalu bagi langsung ${base.toLocaleString('id-ID')} sebelum dikalikan ${formatFraction(secondPct, 100)}.`,
        trap_warning: 'Kata "dari" selalu berarti perkalian (×), bukan penjumlahan persentase.',
        keyword_anchor: `Pecahan Istimewa: ${sp.label} = ${sp.fracLabel}`,
        source_ref: 'Persentase Istimewa · Kisi-Kisi TIU Resmi',
        engine_source: 'TIU_ENGINE',
      };
    }

    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      ans,
      (v) => v.toLocaleString('id-ID'),
      [Math.round(base / sp.fracDen), -Math.round(base / sp.fracDen), 10, -10, 15, -15, 20, -20]
    );
    const stem = `Nilai eksak dari ${sp.label} \\times ${base.toLocaleString('id-ID')} adalah ...`;
    return {
      id: `tiu-pct-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'PERSEN_SINGLE', sp.label, `${base}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Berhitung Cepat',
      difficulty: 'MUDAH',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Konversi persen istimewa ${sp.label} = ${sp.fracLabel}. Maka ${sp.fracLabel} \\times ${base.toLocaleString('id-ID')} = ${sp.fracNum} \\times ${(base / sp.fracDen).toLocaleString('id-ID')} = ${ans.toLocaleString('id-ID')}.`,
      fast_formula: `Hafalkan konversi: ${sp.label} = ${sp.fracLabel}. Bagi ${base.toLocaleString('id-ID')} dengan ${sp.fracDen}, lalu kalikan ${sp.fracNum}.`,
      trap_warning: 'Hindari perkalian desimal panjang seperti 0,3333... atau 0,125 secara manual.',
      keyword_anchor: `${sp.label} = ${sp.fracLabel}`,
      source_ref: 'Persentase Istimewa · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 3) {
    // Perkalian & pembagian pecahan tepat (simplified via gcd, zero floating decimals)
    const d1 = pickOne(rng, [2, 3, 4, 5, 6, 8, 9, 10, 12]);
    const n1 = randInt(rng, 1, d1 - 1);
    const d2 = pickOne(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15]);
    const n2 = randInt(rng, 1, d2 - 1);
    const w1 = randInt(rng, 1, 3);
    const isDiv = seedIndex % 2 === 0;
    const rawNum = isDiv ? (w1 * d1 + n1) * d2 : (w1 * d1 + n1) * n2;
    const rawDen = isDiv ? d1 * n2 : d1 * d2;
    const g = gcd(rawNum, rawDen);
    const ansText = formatMixedFraction(rawNum / g, rawDen / g);
    const { options, correctLetter } = buildFractionDistractors(rng, rawNum, rawDen, 'mixed');
    const opSym = isDiv ? '\\div' : '\\times';
    const stem = `Bentuk paling sederhana dari \\mix{${w1}}{${n1}}{${d1}} ${opSym} \\frac{${n2}}{${d2}} adalah ...`;
    return {
      id: `tiu-mul-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'PECAHAN_OP', isDiv ? 'DIV' : 'MUL', `${w1}`, `${n1}`, `${d1}`, `${n2}`, `${d2}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Berhitung Cepat',
      difficulty: 'SEDANG',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: isDiv
        ? `Ubah pecahan campuran menjadi \\frac{${w1 * d1 + n1}}{${d1}}, lalu balik pembagi: \\frac{${w1 * d1 + n1}}{${d1}} \\times \\frac{${d2}}{${n2}} = \\frac{${rawNum}}{${rawDen}}. Bagi FPB ${g} diperoleh ${ansText}.`
        : `Ubah pecahan campuran menjadi \\frac{${w1 * d1 + n1}}{${d1}}. Kalikan langsung: \\frac{${w1 * d1 + n1}}{${d1}} \\times \\frac{${n2}}{${d2}} = \\frac{${rawNum}}{${rawDen}}. Bagi FPB ${g} diperoleh ${ansText}.`,
      fast_formula: isDiv
        ? `Pecahan pembagi dibalik lalu dikalikan silang (coret faktor sama sebelum mengalikan).`
        : `Ubah ke pecahan biasa lalu coret pembilang-penyebut yang sefaktor sebelum mengalikan.`,
      trap_warning: 'Pada pembagian pecahan, jangan lupa membalik pembilang dan penyebut pecahan kedua.',
      keyword_anchor: isDiv ? 'Pembagian Pecahan = Kali Kebalikan' : 'Perkalian Pecahan & Coret Faktor',
      source_ref: 'Aritmetika Pecahan · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  // Mode 4: Akar & Eksponen eksak
  const baseA = randInt(rng, 2, 5);
  const exp1 = randInt(rng, 2, 4);
  const valSq = Math.pow(baseA, 2);
  const k = randInt(rng, 3, 15);
  const rootVal = k * k;
  const powVal = Math.pow(baseA, exp1);
  const ans = powVal + k - baseA;
  const { options, correctLetter } = buildUniqueNumericOptions(
    rng,
    ans,
    (v) => v.toLocaleString('id-ID'),
    [-baseA, baseA, k, -k, 2, -2, 6, -4, 9]
  );
  const stem = `Nilai dari ${baseA}^{${exp1}} + \\sqrt{${rootVal}} − \\sqrt{${valSq}} adalah ...`;
  return {
    id: `tiu-exp-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'AKAR_EXP', `${baseA}`, `${exp1}`, `${rootVal}`]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Numerik · Berhitung Cepat',
    difficulty: 'MUDAH',
    stem,
    options,
    correct_letter: correctLetter,
    explanation: `Hitung tiap suku: ${baseA}^{${exp1}} = ${powVal}, \\sqrt{${rootVal}} = ${k}, dan \\sqrt{${valSq}} = ${baseA}. Maka ${powVal} + ${k} − ${baseA} = ${ans}.`,
    fast_formula: `Uraikan langsung: ${powVal} + ${k} − ${baseA} = ${ans}.`,
    trap_warning: 'Periksa kembali tanda tambah dan kurang pada setiap suku akar kuadrat.',
    keyword_anchor: 'Eksponen & Akar Kuadrat Eksak',
    source_ref: 'Aritmetika Eksponen · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 2. TIU NUMERIK: DERET ANGKA
// ------------------------------------------------------------------
function genDeretAngka(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const pattern = seedIndex % 6;
  let seq: number[] = [];
  let ans = 0;
  let patternName = '';
  let expl = '';
  let formula = '';

  if (pattern === 0) {
    // Aritmetika
    const start = randInt(rng, 3, 45);
    const step = randInt(rng, 4, 17);
    for (let i = 0; i < 6; i++) seq.push(start + i * step);
    ans = start + 6 * step;
    patternName = 'Aritmetika Konstan';
    expl = `Selisih antarsuku tetap +${step}. Maka suku berikutnya ${seq[5]} + ${step} = ${ans}.`;
    formula = `Cek beda konstan (+${step}) → ${seq[5]} + ${step} = ${ans}.`;
  } else if (pattern === 1) {
    // Geometri
    const start = randInt(rng, 2, 7);
    const r = pickOne(rng, [2, 3]);
    for (let i = 0; i < 5; i++) seq.push(start * Math.pow(r, i));
    ans = start * Math.pow(r, 5);
    patternName = 'Geometri Rasio Tetap';
    expl = `Setiap suku dikalikan ${r}. Maka ${seq[4]} × ${r} = ${ans}.`;
    formula = `Lonjakan angka cepat menandakan rasio ×${r} → ${seq[4]} × ${r} = ${ans}.`;
  } else if (pattern === 2) {
    // Selisih bertingkat 2
    let cur = randInt(rng, 2, 18);
    let diff = randInt(rng, 2, 6);
    const d2 = randInt(rng, 2, 5);
    for (let i = 0; i < 6; i++) {
      seq.push(cur);
      cur += diff;
      diff += d2;
    }
    ans = cur;
    patternName = 'Selisih Bertingkat Dua';
    expl = `Beda tingkat pertama bertambah +${d2} tiap langkah sehingga beda terakhir menjadi ${diff - d2}. Suku berikutnya ${seq[5]} + ${diff - d2} = ${ans}.`;
    formula = `Tulis selisih lapis-1 lalu lapis-2 (+${d2} tetap). Tambahkan ke ${seq[5]}.`;
  } else if (pattern === 3) {
    // Larik 2 (interleaved)
    const a0 = randInt(rng, 4, 20);
    const da = randInt(rng, 3, 9);
    const b0 = randInt(rng, 30, 80);
    const db = -randInt(rng, 2, 7);
    for (let i = 0; i < 7; i++) {
      seq.push(i % 2 === 0 ? a0 + (i / 2) * da : b0 + ((i - 1) / 2) * db);
    }
    ans = b0 + 3 * db;
    patternName = 'Dua Larik (Lompat 1)';
    expl = `Larik ganjil bertambah +${da}; larik genap (${seq[1]}, ${seq[3]}, ${seq[5]}) berkurang ${Math.abs(db)}. Suku ke-8 = ${seq[5]} ${db} = ${ans}.`;
    formula = `Pisahkan posisi genap: ${seq[1]} → ${seq[3]} → ${seq[5]} (${db}) → ${ans}.`;
  } else if (pattern === 4) {
    // Larik 3
    const a0 = randInt(rng, 5, 15);
    const b0 = randInt(rng, 20, 35);
    const c0 = randInt(rng, 50, 70);
    const da = randInt(rng, 2, 6);
    const db = randInt(rng, 3, 7);
    const dc = -randInt(rng, 2, 5);
    for (let i = 0; i < 6; i++) {
      if (i % 3 === 0) seq.push(a0 + Math.floor(i / 3) * da);
      else if (i % 3 === 1) seq.push(b0 + Math.floor(i / 3) * db);
      else seq.push(c0 + Math.floor(i / 3) * dc);
    }
    seq.push(a0 + 2 * da);
    ans = b0 + 2 * db;
    patternName = 'Tiga Larik (Lompat 2)';
    expl = `Perhatikan pola 3 larik: posisi ke-2 (${seq[1]}), ke-5 (${seq[4]}) memiliki beda +${db}. Suku ke-8 = ${seq[4]} + ${db} = ${ans}.`;
    formula = `Lompat 3 langkah pada larik ke-2: ${seq[1]} → ${seq[4]} (+${db}) → ${ans}.`;
  } else {
    // Fibonacci modifikasi
    const f0 = randInt(rng, 2, 7);
    const f1 = randInt(rng, 3, 9);
    const bonus = pickOne(rng, [0, 1, 2]);
    seq = [f0, f1];
    for (let i = 2; i < 6; i++) {
      seq.push(seq[i - 1] + seq[i - 2] + bonus);
    }
    ans = seq[5] + seq[4] + bonus;
    patternName = bonus === 0 ? 'Fibonacci Klasik' : `Fibonacci Modifikasi (+${bonus})`;
    expl = `Setiap suku adalah jumlah dua suku sebelumnya${bonus ? ` ditambah ${bonus}` : ''}. Maka ${seq[4]} + ${seq[5]}${bonus ? ` + ${bonus}` : ''} = ${ans}.`;
    formula = `Uₙ = Uₙ₋₁ + Uₙ₋₂${bonus ? ` + ${bonus}` : ''} → ${seq[4]} + ${seq[5]}${bonus ? ` + ${bonus}` : ''} = ${ans}.`;
  }

  const { options, correctLetter } = buildUniqueNumericOptions(
    rng,
    ans,
    (v) => String(v),
    [-8, -4, -2, -1, 1, 2, 4, 6, 9, 12]
  );

  return {
    id: `tiu-deret-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'DERET', patternName, seq.join(',')]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Numerik · Deret Angka',
    difficulty: pattern >= 3 ? 'HOTS' : 'SEDANG',
    stem: `Tentukan bilangan yang tepat untuk melanjutkan deret berikut: ${seq.join(', ')}, ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Pola teridentifikasi sebagai ${patternName}. ${expl}`,
    fast_formula: formula,
    trap_warning: 'Jika selisih satu tingkat tampak acak, segera cek kemungkinan pola larik 2, larik 3, atau Fibonacci.',
    keyword_anchor: patternName,
    source_ref: 'Pola Deret Angka · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 3. TIU NUMERIK: PERBANDINGAN KUANTITATIF (2 VAR SKD 2024 & 3 VAR SKD 2026)
// ------------------------------------------------------------------
function genPerbandinganKuantitatif(
  rng: () => number,
  seedIndex: number,
  curriculum: Curriculum
): QuestionItem {
  const useThreeVars = curriculum === 'SKD_2026' && seedIndex % 2 === 0;

  if (useThreeVars) {
    const x = randInt(rng, 4, 18);
    const y = randInt(rng, 3, 14);
    const pVal = x * 3 + y;
    const qVal = x * 2 + y * 2 + randInt(rng, -5, 6);
    const rVal = pVal + randInt(rng, -4, 4);
    const sorted = [
      { k: 'P', v: pVal },
      { k: 'Q', v: qVal },
      { k: 'R', v: rVal },
    ].sort((a, b) => a.v - b.v);

    const hasTie = pVal === qVal || qVal === rVal || pVal === rVal;
    let relation = '';
    if (!hasTie) {
      relation = `${sorted[0].k} < ${sorted[1].k} < ${sorted[2].k}`;
    } else if (pVal === rVal && pVal > qVal) {
      relation = 'Q < P = R';
    } else if (pVal === rVal && pVal < qVal) {
      relation = 'P = R < Q';
    } else if (pVal === qVal && pVal < rVal) {
      relation = 'P = Q < R';
    } else if (pVal === qVal && pVal > rVal) {
      relation = 'R < P = Q';
    } else if (qVal === rVal && qVal < pVal) {
      relation = 'Q = R < P';
    } else if (qVal === rVal && qVal > pVal) {
      relation = 'P < Q = R';
    } else {
      relation = 'P = Q = R';
    }

    const distractors = [
      'P < Q < R',
      'R < Q < P',
      'Q < P < R',
      'P < R < Q',
      'Q < R < P',
      'R < P < Q',
      'P = Q = R',
      'P = R < Q',
      'Q < P = R',
    ].filter((s) => s !== relation);

    const { options, correctLetter } = buildUniqueStringOptions(rng, relation, distractors);
    const stem = `Diketahui x = ${x} dan y = ${y}. Bandingkan nilai tiga variabel berikut:\nP = 3x + y\nQ = 2x + 2y ${qVal - (2 * x + 2 * y) >= 0 ? '+' : '−'} ${Math.abs(qVal - (2 * x + 2 * y))}\nR = ${rVal}\nHubungan yang tepat antara P, Q, dan R adalah ...`;
    return {
      id: `tiu-pk3-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'PK3', `${x}`, `${y}`, `${pVal}`, `${qVal}`, `${rVal}`]),
      curriculum: 'SKD_2026',
      category: 'TIU',
      subtopic: 'TIU Numerik · Perbandingan Kuantitatif 3 Variabel',
      difficulty: 'HOTS',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Hitung eksak: P = 3(${x}) + ${y} = ${pVal}; Q = ${qVal}; R = ${rVal}. Urutan dari terkecil ke terbesar adalah ${relation}.`,
      fast_formula: `Substitusi langsung: P = ${pVal}, Q = ${qVal}, R = ${rVal} → urutkan cepat → ${relation}.`,
      trap_warning: 'Periksa urutan tanda (< vs >) dengan cermat; jangan tertukar antara terkecil-ke-terbesar dan terbesar-ke-terkecil.',
      keyword_anchor: 'Perbandingan 3 Variabel (P, Q, R)',
      source_ref: 'KepmenPANRB 674/2026 · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  // 2-variable (P vs Q) SKD 2024 & 2026
  const a = randInt(rng, 2, 16);
  const b = randInt(rng, 2, 15);
  const variant = seedIndex % 3;
  let pExpr = '';
  let qExpr = '';
  let pVal = 0;
  let qVal = 0;

  if (variant === 0) {
    pVal = a * b + 12;
    qVal = (a + 2) * b;
    pExpr = `${a} \\times ${b} + 12`;
    qExpr = `${a + 2} \\times ${b}`;
  } else if (variant === 1) {
    pVal = Math.round((a / 4) * 100);
    qVal = b * 20;
    pExpr = `\\frac{${a}}{4} \\times 100`;
    qExpr = `20% \\times ${(b * 100).toLocaleString('id-ID')}`;
  } else {
    pVal = a * a - b;
    qVal = a * (a - 1) + randInt(rng, -5, 10);
    pExpr = `${a}^{2} − ${b}`;
    qExpr = `${a}(${a - 1}) ${qVal - a * (a - 1) >= 0 ? '+' : '−'} ${Math.abs(qVal - a * (a - 1))}`;
  }

  const correctText = pVal > qVal ? 'P > Q' : pVal < qVal ? 'P < Q' : 'P = Q';
  const distractors = [
    'P > Q',
    'P < Q',
    'P = Q',
    '2P = Q',
    'Informasi yang diberikan tidak cukup untuk memutuskan hubungan P dan Q.',
  ].filter((t) => t !== correctText);

  const { options, correctLetter } = buildUniqueStringOptions(rng, correctText, distractors);
  return {
    id: `tiu-pk2-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'PK2', pExpr, qExpr]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Numerik · Perbandingan Kuantitatif',
    difficulty: 'SEDANG',
    stem: `Berdasarkan informasi berikut, manakah hubungan yang benar antara kuantitas P dan Q?\nP = ${pExpr}\nQ = ${qExpr}`,
    options,
    correct_letter: correctLetter,
    explanation: `Evaluasi eksak: P = ${pVal} dan Q = ${qVal}. Sehingga hubungan yang benar adalah ${correctText}.`,
    fast_formula: `Eliminasi suku sama di P & Q; sisa perbandingan langsung menunjukkan P = ${pVal} vs Q = ${qVal} → ${correctText}.`,
    trap_warning: 'Jangan memilih "informasi tidak cukup" bila kedua kuantitas bernilai konstan yang dapat dihitung eksak.',
    keyword_anchor: 'Selisih P − Q & Eliminasi Suku Sama',
    source_ref: 'Perbandingan Kuantitatif · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 4. TIU NUMERIK: SOAL CERITA
// ------------------------------------------------------------------
function genSoalCerita(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const type = seedIndex % 6;

  if (type === 0) {
    // Kecepatan-Jarak-Waktu (papasan)
    const v1 = randInt(rng, 40, 70);
    const v2 = randInt(rng, 30, 60);
    const tHours = pickOne(rng, [2, 3, 4]);
    const dist = (v1 + v2) * tHours;
    const ans = tHours * 60;
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      ans,
      (v) => `${v} menit`,
      [-60, -30, 30, 45, 60, -15, 15, 90]
    );
    return {
      id: `tiu-sc-jkw-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SC_JKW', `${v1}`, `${v2}`, `${dist}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Soal Cerita',
      difficulty: 'SEDANG',
      stem: `Kota A dan Kota B berjarak ${dist} km. Andi berangkat dari A menuju B dengan kecepatan ${v1} km/jam, dan pada saat yang sama Budi berangkat dari B menuju A dengan kecepatan ${v2} km/jam. Setelah berapa menit mereka berpapasan?`,
      options,
      correct_letter: correctLetter,
      explanation: `Berpapasan (berlawanan arah): t = Jarak / (v₁ + v₂) = ${dist} / (${v1} + ${v2}) = ${dist} / ${v1 + v2} = ${tHours} jam = ${ans} menit.`,
      fast_formula: `Papasan = JUMLAH kecepatan → ${dist} ÷ ${v1 + v2} = ${tHours} jam = ${ans} menit.`,
      trap_warning: 'Jangan lupa mengonversi satuan jam ke menit (× 60) sesuai permintaan soal.',
      keyword_anchor: 't_papasan = J / (v₁ + v₂)',
      source_ref: 'Kinematika Dasar · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (type === 1) {
    // Pekerja vs Hari (berbalik nilai)
    const p1 = pickOne(rng, [6, 8, 9, 10, 12, 15, 18, 20]);
    const d1 = pickOne(rng, [10, 12, 15, 16, 20, 24, 30]);
    const totalManDays = p1 * d1;
    const candidates = [4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 30].filter(
      (c) => c !== p1 && totalManDays % c === 0 && totalManDays / c >= 3
    );
    const p2 = pickOne(rng, candidates.length ? candidates : [p1 * 2]);
    const ans = totalManDays / p2;
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      ans,
      (v) => `${v} hari`,
      [-4, -2, -1, 1, 2, 3, 5, 6, 8]
    );
    return {
      id: `tiu-sc-pkj-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SC_PKJ', `${p1}`, `${d1}`, `${p2}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Soal Cerita',
      difficulty: 'SEDANG',
      stem: `Suatu proyek perbaikan jalan dapat diselesaikan oleh ${p1} pekerja dalam waktu ${d1} hari. Jika proyek ingin dikerjakan oleh ${p2} pekerja dengan kemampuan sama, berapa hari proyek tersebut akan selesai?`,
      options,
      correct_letter: correctLetter,
      explanation: `Perbandingan berbalik nilai: P₁ × H₁ = P₂ × H₂ → ${p1} × ${d1} = ${p2} × H₂ → H₂ = ${totalManDays} / ${p2} = ${ans} hari.`,
      fast_formula: `Total beban kerja = ${p1} × ${d1} = ${totalManDays}. Bagi dengan ${p2} pekerja = ${ans} hari.`,
      trap_warning: 'Semakin banyak pekerja maka hari semakin sedikit (berbalik nilai, jangan pakai kali silang senilai).',
      keyword_anchor: 'P₁ × H₁ = P₂ × H₂',
      source_ref: 'Perbandingan Berbalik Nilai · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (type === 2) {
    // Diskon ganda
    const harga = pickOne(rng, [200000, 250000, 300000, 400000, 500000, 600000, 800000]);
    const d1 = pickOne(rng, [20, 25, 30, 40, 50]);
    const d2 = pickOne(rng, [10, 20, 25]);
    const bayar = Math.round(harga * (1 - d1 / 100) * (1 - d2 / 100));
    const naive = Math.round(harga * (1 - (d1 + d2) / 100));
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      bayar,
      (v) => formatRupiah(v),
      [naive - bayar, 10000, -10000, 20000, -20000, 25000, -15000, 50000]
    );
    return {
      id: `tiu-sc-dsk-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SC_DSK', `${harga}`, `${d1}`, `${d2}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Soal Cerita',
      difficulty: 'SEDANG',
      stem: `Sebuah tas kerja berharga ${formatRupiah(harga)} mendapat diskon ganda ${d1}% + ${d2}%. Berapa harga yang harus dibayar pembeli?`,
      options,
      correct_letter: correctLetter,
      explanation: `Setelah diskon ${d1}%: ${formatRupiah(harga * (1 - d1 / 100))}. Diskon kedua ${d2}% dari sisa: ${formatRupiah(bayar)}.`,
      fast_formula: `Kalikan sisa bayar: ${formatRupiah(harga)} × ${100 - d1}% × ${100 - d2}% = ${formatRupiah(bayar)}.`,
      trap_warning: `Diskon ${d1}% + ${d2}% TIDAK sama dengan ${d1 + d2}% (jebakan klasik = ${formatRupiah(naive)}).`,
      keyword_anchor: 'Diskon Ganda = Kali Sisa Bayar',
      source_ref: 'Aritmetika Sosial · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (type === 3) {
    // Perbandingan Senilai (rasio)
    const unitPrice = pickOne(rng, [8000, 12000, 15000, 18000, 24000, 25000]);
    const qty1 = randInt(rng, 3, 9);
    const qty2 = qty1 + randInt(rng, 4, 11);
    const total1 = unitPrice * qty1;
    const ans = unitPrice * qty2;
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      ans,
      (v) => formatRupiah(v),
      [-unitPrice, unitPrice, 2 * unitPrice, -10000, 15000, 25000, -15000]
    );
    return {
      id: `tiu-sc-snl-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SC_SNL', `${unitPrice}`, `${qty1}`, `${qty2}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Soal Cerita',
      difficulty: 'MUDAH',
      stem: `Harga ${qty1} liter bahan bakar khusus adalah ${formatRupiah(total1)}. Jika seorang kurir membeli ${qty2} liter dengan harga satuan yang sama, berapa total biaya yang harus dibayar?`,
      options,
      correct_letter: correctLetter,
      explanation: `Harga per liter = ${formatRupiah(total1)} / ${qty1} = ${formatRupiah(unitPrice)}. Maka untuk ${qty2} liter = ${qty2} × ${formatRupiah(unitPrice)} = ${formatRupiah(ans)}.`,
      fast_formula: `Cari satuan: ${formatRupiah(total1)} ÷ ${qty1} = ${formatRupiah(unitPrice)}, lalu × ${qty2} = ${formatRupiah(ans)}.`,
      trap_warning: 'Pastikan satuan yang dibandingkan sama sebelum mengalikan.',
      keyword_anchor: 'Perbandingan Senilai (Harga Satuan)',
      source_ref: 'Proporsi Senilai · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (type === 4) {
    // Himpunan (Diagram Venn 2 kelompok)
    const total = randInt(rng, 40, 80);
    const both = randInt(rng, 6, 18);
    const onlyA = randInt(rng, 10, 25);
    const onlyB = randInt(rng, 8, 22);
    const sumAB = onlyA + onlyB + both;
    const realTotal = Math.max(total, sumAB + randInt(rng, 3, 12));
    const neither = realTotal - sumAB;
    const aCount = onlyA + both;
    const bCount = onlyB + both;
    const { options, correctLetter } = buildUniqueNumericOptions(
      rng,
      neither,
      (v) => `${v} peserta`,
      [-4, -2, -1, 1, 2, 3, 5, both]
    );
    return {
      id: `tiu-sc-hmp-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SC_HMP', `${realTotal}`, `${aCount}`, `${bCount}`, `${both}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Numerik · Soal Cerita',
      difficulty: 'SEDANG',
      stem: `Dari ${realTotal} peserta pelatihan ASN, ${aCount} peserta mengikuti kelas Excel, ${bCount} peserta mengikuti kelas Visualisasi Data, dan ${both} peserta mengikuti keduanya. Berapa peserta yang tidak mengikuti kedua kelas tersebut?`,
      options,
      correct_letter: correctLetter,
      explanation: `Rumus S = A + B − (A ∩ B) + Tidak keduanya → ${realTotal} = ${aCount} + ${bCount} − ${both} + x → x = ${realTotal} − ${sumAB} = ${neither}.`,
      fast_formula: `Total − (A + B − Irisan) = ${realTotal} − (${aCount} + ${bCount} − ${both}) = ${neither} peserta.`,
      trap_warning: 'Ingat rumus "S + I = A + B + T" (Semesta + Irisan = A + B + Tidak keduanya).',
      keyword_anchor: 'Rumus S + I = A + B + T',
      source_ref: 'Teori Himpunan · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  // Peluang sederhana (bola dalam kotak)
  const merah = randInt(rng, 3, 9);
  const biru = randInt(rng, 3, 9);
  const hijau = randInt(rng, 2, 6);
  const totalBola = merah + biru + hijau;
  const g = gcd(merah, totalBola);
  const ansText = formatFraction(merah / g, totalBola / g);
  const distractors = [
    formatFraction(biru, totalBola),
    formatFraction(hijau, totalBola),
    formatFraction(merah, biru + hijau),
    formatFraction(Math.max(1, merah - 1), totalBola),
    formatFraction(merah + 1, totalBola),
  ];
  const { options, correctLetter } = buildUniqueStringOptions(rng, ansText, distractors);
  return {
    id: `tiu-sc-plg-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'SC_PLG', `${merah}`, `${biru}`, `${hijau}`]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Numerik · Soal Cerita',
    difficulty: 'MUDAH',
    stem: `Di dalam sebuah kotak terdapat ${merah} bola merah, ${biru} bola biru, dan ${hijau} bola hijau. Jika diambil satu bola secara acak, berapakah peluang terambilnya bola merah dalam bentuk pecahan paling sederhana?`,
    options,
    correct_letter: correctLetter,
    explanation: `Total ruang sampel n(S) = ${merah} + ${biru} + ${hijau} = ${totalBola}. Peluang bola merah = \\frac{${merah}}{${totalBola}} = ${ansText}.`,
    fast_formula: `\\frac{n(A)}{n(S)} = \\frac{${merah}}{${totalBola}}, bagi FPB ${g} menjadi ${ansText}.`,
    trap_warning: 'Penyebut harus jumlah SELURUH bola, bukan hanya bola warna lain.',
    keyword_anchor: 'P(A) = \\frac{n(A)}{n(S)}',
    source_ref: 'Peluang Diskrit · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 5. TIU FIGURAL SVG ENGINE (5 UNIQUE SIGNATURES GUARANTEED!)
// ------------------------------------------------------------------
function makeShapeSig(shapes: SvgShapePrimitive[]): string {
  return shapes
    .map(
      (s) =>
        `${s.kind}@${Math.round(s.x)},${Math.round(s.y)}:sz${s.size}:r${((s.rotation ?? 0) % 360 + 360) % 360}:f${s.fill ?? 'none'}:sd${s.sides ?? 0}:c${s.count ?? 0}:fx${s.flipX ? 1 : 0}`
    )
    .sort()
    .join(';');
}

function makeCell(shapes: SvgShapePrimitive[], label?: string, isQuestionMark?: boolean): FiguralCellSpec {
  return {
    shapes,
    label,
    isQuestionMark,
    signature: isQuestionMark ? 'QUESTION_MARK' : makeShapeSig(shapes),
  };
}

function genFiguralSvg(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const shapesPool: SvgShapePrimitive['kind'][] = [
    'triangle',
    'arrow',
    'star',
    'diamond',
    'cross',
    'polygon',
  ];
  const fillCycle: Array<'none' | 'solid' | 'striped' | 'accent'> = ['none', 'solid', 'striped', 'accent'];

  // SKD 2026 emphasizes MATRIX_3X3 + SERIAL + ANALOGY; SKD 2024 includes ODD_ONE_OUT
  const modePick =
    curriculum === 'SKD_2026'
      ? (['MATRIX_3X3', 'SERIAL', 'ANALOGY', 'MATRIX_3X3'] as const)[seedIndex % 4]
      : (['ODD_ONE_OUT', 'SERIAL', 'ANALOGY', 'ODD_ONE_OUT'] as const)[seedIndex % 4];

  if (modePick === 'MATRIX_3X3') {
    const baseKind = pickOne(rng, ['arrow', 'triangle', 'diamond', 'cross', 'star'] as const);
    const rotStart = pickOne(rng, [0, 45, 90]);
    const rotStepCol = pickOne(rng, [45, 90]);
    const rotStepRow = pickOne(rng, [45, 90]);
    const useDotAdd = seedIndex % 2 === 0;
    const baseDots = randInt(rng, 1, 2);

    const buildMatrixCell = (r: number, c: number): FiguralCellSpec => {
      const rotation = (rotStart + c * rotStepCol + r * rotStepRow) % 360;
      const fill = fillCycle[(r + c) % fillCycle.length];
      const shapes: SvgShapePrimitive[] = [
        {
          kind: baseKind,
          x: 60,
          y: useDotAdd ? 52 : 60,
          size: 28,
          rotation,
          fill,
        },
      ];
      if (useDotAdd) {
        const dotCount = baseDots + c;
        shapes.push({
          kind: 'dot_cluster',
          x: 60,
          y: 94,
          size: 5,
          count: dotCount,
          fill: 'solid',
        });
      }
      return makeCell(shapes);
    };

    const promptCells: FiguralCellSpec[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) {
          promptCells.push(makeCell([], '?', true));
        } else {
          promptCells.push(buildMatrixCell(r, c));
        }
      }
    }

    const targetCell = buildMatrixCell(2, 2);
    const distractors: FiguralCellSpec[] = [];
    const seen = new Set<string>([targetCell.signature]);

    const candidates: Array<{ rotDelta: number; fillShift: number; dotDelta: number }> = [
      { rotDelta: 90, fillShift: 0, dotDelta: 0 },
      { rotDelta: 180, fillShift: 1, dotDelta: 0 },
      { rotDelta: 45, fillShift: 2, dotDelta: 0 },
      { rotDelta: 0, fillShift: 1, dotDelta: 0 },
      { rotDelta: 0, fillShift: 2, dotDelta: 1 },
      { rotDelta: 270, fillShift: 3, dotDelta: 0 },
      { rotDelta: 135, fillShift: 0, dotDelta: 1 },
    ];
    for (const cand of candidates) {
      if (distractors.length >= 4) break;
      const baseRot = (rotStart + 2 * rotStepCol + 2 * rotStepRow + cand.rotDelta) % 360;
      const f = fillCycle[(4 + cand.fillShift) % fillCycle.length];
      const sh: SvgShapePrimitive[] = [
        { kind: baseKind, x: 60, y: useDotAdd ? 52 : 60, size: 28, rotation: baseRot, fill: f },
      ];
      if (useDotAdd) {
        sh.push({
          kind: 'dot_cluster',
          x: 60,
          y: 94,
          size: 5,
          count: Math.max(1, baseDots + 2 + cand.dotDelta),
          fill: 'solid',
        });
      }
      const cell = makeCell(sh);
      if (!seen.has(cell.signature)) {
        seen.add(cell.signature);
        distractors.push(cell);
      }
    }

    // Safety guarantee: ensure exact 5 unique signatures
    let pad = 1;
    while (distractors.length < 4) {
      const sh: SvgShapePrimitive[] = [
        { kind: baseKind, x: 60, y: 52, size: 22 + pad * 2, rotation: (pad * 30) % 360, fill: fillCycle[pad % 4] },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: pad, fill: 'solid' },
      ];
      const cell = makeCell(sh);
      if (!seen.has(cell.signature)) {
        seen.add(cell.signature);
        distractors.push(cell);
      }
      pad++;
    }

    const ordered = shuffleDeterministic(rng, [targetCell, ...distractors]);
    const correctLetter = OPTION_LETTERS[ordered.findIndex((c) => c.signature === targetCell.signature)];
    const optMap = {} as Record<OptionLetter, FiguralCellSpec>;
    OPTION_LETTERS.forEach((l, i) => {
      optMap[l] = ordered[i];
    });

    const svg_spec: SvgSpec = {
      type: 'MATRIX_3X3',
      promptCells,
      options: optMap,
      ruleSummary: `Rotasi kolom +${rotStepCol}°, baris +${rotStepRow}°, arsiran siklis${useDotAdd ? ', titik +1 ke kanan' : ''}.`,
    };

    return {
      id: `tiu-fig-mtx-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'FIG_MTX', baseKind, `${rotStart}`, `${rotStepCol}`, `${rotStepRow}`, `${useDotAdd}`, `${baseDots}`]),
      curriculum: 'SKD_2026',
      category: 'TIU',
      subtopic: 'TIU Figural · Penalaran Matriks 3×3',
      difficulty: 'HOTS',
      stem: 'Perhatikan pola perubahan gambar pada matriks 3×3 berikut. Tentukan gambar yang paling tepat untuk mengisi sel tanda tanya (?)!',
      options: OPTION_LETTERS.map((letter) => ({ letter, text: `Gambar Opsi ${letter}` })),
      correct_letter: correctLetter,
      explanation: `Pada setiap baris, bentuk utama berotasi +${rotStepCol}° ke kanan dan jenis arsiran bergeser satu tahap; ke bawah berotasi +${rotStepRow}°.${useDotAdd ? ' Jumlah titik bertambah +1 tiap kolom.' : ''} Sel (3,3) cocok dengan opsi ${correctLetter}.`,
      fast_formula: `Cek 3 fitur terpisah: (1) arah rotasi (+${rotStepCol}°), (2) jenis arsiran, (3) ${useDotAdd ? 'jumlah titik = ' + (baseDots + 2) : 'bentuk pusat'}.`,
      trap_warning: 'Jangan hanya melihat rotasi! Pastikan jenis arsiran dan jumlah titik sesuai pola baris & kolom.',
      keyword_anchor: 'Pola Matriks 3×3 (Rotasi + Arsiran + Elemen)',
      source_ref: 'Figural Resmi · SKD 2026',
      svg_spec,
      engine_source: 'TIU_ENGINE',
    };
  }

  if (modePick === 'ODD_ONE_OUT') {
    const baseKind = pickOne(rng, ['arrow', 'triangle', 'polygon'] as const);
    const sides = randInt(rng, 4, 6);
    const baseRot = pickOne(rng, [0, 90, 180, 270]);
    const oddIdxFill = pickOne(rng, ['solid', 'striped'] as const);
    const commonFill = oddIdxFill === 'solid' ? 'none' : 'solid';
    const dotCommon = randInt(rng, 2, 4);

    const cells: FiguralCellSpec[] = [];
    for (let i = 0; i < 4; i++) {
      cells.push(
        makeCell([
          { kind: baseKind, x: 60, y: 54, size: 28, rotation: (baseRot + i * 90) % 360, fill: commonFill, sides },
          { kind: 'dot_cluster', x: 60, y: 95, size: 5, count: dotCommon, fill: 'solid' },
        ])
      );
    }
    const oddCell = makeCell([
      { kind: baseKind, x: 60, y: 54, size: 28, rotation: (baseRot + 45) % 360, fill: oddIdxFill, sides },
      { kind: 'dot_cluster', x: 60, y: 95, size: 5, count: dotCommon + 1, fill: 'solid' },
    ]);

    const ordered = shuffleDeterministic(rng, [...cells, oddCell]);
    const correctLetter = OPTION_LETTERS[ordered.findIndex((c) => c.signature === oddCell.signature)];
    const optMap = {} as Record<OptionLetter, FiguralCellSpec>;
    OPTION_LETTERS.forEach((l, i) => {
      optMap[l] = ordered[i];
    });

    const svg_spec: SvgSpec = {
      type: 'ODD_ONE_OUT',
      promptCells: [],
      options: optMap,
      ruleSummary: `4 opsi memiliki ${dotCommon} titik & arsiran ${commonFill}; 1 opsi berbeda.`,
    };

    return {
      id: `tiu-fig-odd-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'FIG_ODD', baseKind, `${baseRot}`, commonFill, `${dotCommon}`, `${sides}`]),
      curriculum: 'SKD_2024',
      category: 'TIU',
      subtopic: 'TIU Figural · Ketidaksamaan Gambar',
      difficulty: 'MUDAH',
      stem: 'Manakah satu gambar di antara opsi A–E yang memiliki pola BERBEDA (tidak sekelompok) dengan empat gambar lainnya?',
      options: OPTION_LETTERS.map((letter) => ({ letter, text: `Gambar Opsi ${letter}` })),
      correct_letter: correctLetter,
      explanation: `Empat gambar lainnya hanyalah hasil rotasi 90° dengan arsiran ${commonFill} dan ${dotCommon} titik. Hanya opsi ${correctLetter} yang berbeda arsiran (${oddIdxFill}), jumlah titik (${dotCommon + 1}), dan sudut rotasi miring.`,
      fast_formula: `Hitung elemen konstan (arsiran & jumlah titik): 4 gambar punya ${dotCommon} titik, hanya ${correctLetter} yang berbeda.`,
      trap_warning: 'Rotasi 90°/180° bukan alasan ketidaksamaan; fokus pada pencerminan, arsiran, atau jumlah titik.',
      keyword_anchor: 'Invarian Rotasi vs Perubahan Elemen',
      source_ref: 'Arsip SKD 2024 · Figural Resmi',
      svg_spec,
      engine_source: 'TIU_ENGINE',
    };
  }

  // SERIAL or ANALOGY
  const isAnalogy = modePick === 'ANALOGY';
  const kind = pickOne(rng, shapesPool);
  const startRot = pickOne(rng, [0, 45, 90, 135]);
  const rotStep = pickOne(rng, [45, 90]);
  const startDots = randInt(rng, 1, 2);

  if (isAnalogy) {
    const p1 = makeCell([
      { kind, x: 60, y: 54, size: 28, rotation: startRot, fill: 'none', sides: 5 },
      { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots, fill: 'solid' },
    ]);
    const p2 = makeCell([
      { kind, x: 60, y: 54, size: 28, rotation: (startRot + rotStep) % 360, fill: 'solid', sides: 5 },
      { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 1, fill: 'solid' },
    ]);
    const p3Kind = pickOne(rng, shapesPool.filter((k) => k !== kind));
    const p3 = makeCell([
      { kind: p3Kind, x: 60, y: 54, size: 28, rotation: startRot, fill: 'none', sides: 6 },
      { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 1, fill: 'solid' },
    ]);
    const target = makeCell([
      { kind: p3Kind, x: 60, y: 54, size: 28, rotation: (startRot + rotStep) % 360, fill: 'solid', sides: 6 },
      { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 2, fill: 'solid' },
    ]);

    const distractors: FiguralCellSpec[] = [
      makeCell([
        { kind: p3Kind, x: 60, y: 54, size: 28, rotation: (startRot + rotStep + 90) % 360, fill: 'solid', sides: 6 },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 2, fill: 'solid' },
      ]),
      makeCell([
        { kind: p3Kind, x: 60, y: 54, size: 28, rotation: (startRot + rotStep) % 360, fill: 'none', sides: 6 },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 2, fill: 'solid' },
      ]),
      makeCell([
        { kind: p3Kind, x: 60, y: 54, size: 28, rotation: (startRot + rotStep) % 360, fill: 'striped', sides: 6 },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 1, fill: 'solid' },
      ]),
      makeCell([
        { kind: p3Kind, x: 60, y: 54, size: 28, rotation: startRot, fill: 'solid', sides: 6 },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: startDots + 3, fill: 'solid' },
      ]),
    ];

    const ordered = shuffleDeterministic(rng, [target, ...distractors]);
    const correctLetter = OPTION_LETTERS[ordered.findIndex((c) => c.signature === target.signature)];
    const optMap = {} as Record<OptionLetter, FiguralCellSpec>;
    OPTION_LETTERS.forEach((l, i) => {
      optMap[l] = ordered[i];
    });

    return {
      id: `tiu-fig-ana-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'FIG_ANA', kind, p3Kind, `${startRot}`, `${rotStep}`, `${startDots}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Figural · Analogi Gambar',
      difficulty: 'SEDANG',
      stem: 'Gambar (1) berubah menjadi (2) mengikuti aturan tertentu. Terapkan aturan yang sama pada Gambar (3) untuk menentukan Gambar (4)!',
      options: OPTION_LETTERS.map((letter) => ({ letter, text: `Gambar Opsi ${letter}` })),
      correct_letter: correctLetter,
      explanation: `Transformasi (1)→(2): rotasi searah jarum jam +${rotStep}°, isian berubah dari kosong ke penuh, dan titik bertambah +1. Diterapkan pada (3) menghasilkan opsi ${correctLetter}.`,
      fast_formula: `Daftar 3 transformasi: rotasi +${rotStep}° · fill solid · titik +1 → cocokkan ke opsi ${correctLetter}.`,
      trap_warning: 'Jangan memilih opsi yang hanya benar rotasinya tetapi lupa menambah 1 titik.',
      keyword_anchor: 'Transformasi Analogi 3-Fitur',
      source_ref: 'Figural Resmi · Analogi',
      svg_spec: {
        type: 'ANALOGY',
        promptCells: [p1, p2, p3, makeCell([], '?', true)],
        options: optMap,
        ruleSummary: `Rotasi +${rotStep}°, kosong→penuh, titik +1.`,
      },
      engine_source: 'TIU_ENGINE',
    };
  }

  // SERIAL (4 cells -> ?)
  const promptCells: FiguralCellSpec[] = [];
  for (let i = 0; i < 4; i++) {
    promptCells.push(
      makeCell([
        {
          kind,
          x: 60,
          y: 54,
          size: 28,
          rotation: (startRot + i * rotStep) % 360,
          fill: fillCycle[i % fillCycle.length],
          sides: 5,
        },
        { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: ((startDots + i - 1) % 4) + 1, fill: 'solid' },
      ])
    );
  }
  const target = makeCell([
    {
      kind,
      x: 60,
      y: 54,
      size: 28,
      rotation: (startRot + 4 * rotStep) % 360,
      fill: fillCycle[0],
      sides: 5,
    },
    { kind: 'dot_cluster', x: 60, y: 94, size: 5, count: ((startDots + 3) % 4) + 1, fill: 'solid' },
  ]);

  const distractors: FiguralCellSpec[] = [];
  const usedSigs = new Set<string>([target.signature]);
  for (const offset of [1, 2, 3, 5, 6, 7, 8, 9, 10]) {
    if (distractors.length >= 4) break;
    const c = makeCell([
      {
        kind,
        x: 60,
        y: 54,
        size: 28,
        rotation: (startRot + (4 + offset) * rotStep) % 360,
        fill: fillCycle[offset % fillCycle.length],
        sides: 5,
      },
      {
        kind: 'dot_cluster',
        x: 60,
        y: 94,
        size: 5,
        count: ((startDots + 3 + (offset % 3) + 1) % 4) + 1,
        fill: 'solid',
      },
    ]);
    if (!usedSigs.has(c.signature)) {
      usedSigs.add(c.signature);
      distractors.push(c);
    }
  }
  let pad = 1;
  while (distractors.length < 4) {
    const c = makeCell([
      {
        kind,
        x: 60,
        y: 54,
        size: 26,
        rotation: (startRot + pad * 35) % 360,
        fill: fillCycle[pad % fillCycle.length],
        sides: 5,
      },
      {
        kind: 'dot_cluster',
        x: 60,
        y: 94,
        size: 5,
        count: (pad % 4) + 1,
        fill: 'solid',
      },
    ]);
    if (!usedSigs.has(c.signature)) {
      usedSigs.add(c.signature);
      distractors.push(c);
    }
    pad++;
  }

  const ordered = shuffleDeterministic(rng, [target, ...distractors]);
  const correctLetter = OPTION_LETTERS[ordered.findIndex((c) => c.signature === target.signature)];
  const optMap = {} as Record<OptionLetter, FiguralCellSpec>;
  OPTION_LETTERS.forEach((l, i) => {
    optMap[l] = ordered[i];
  });

  return {
    id: `tiu-fig-ser-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'FIG_SER', kind, `${startRot}`, `${rotStep}`, `${startDots}`]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Figural · Serial Gambar',
    difficulty: 'SEDANG',
    stem: 'Amati urutan perubahan empat gambar berikut. Pilihlah gambar ke-5 yang paling tepat untuk melanjutkan pola serial!',
    options: OPTION_LETTERS.map((letter) => ({ letter, text: `Gambar Opsi ${letter}` })),
    correct_letter: correctLetter,
    explanation: `Setiap langkah objek berotasi +${rotStep}° searah jarum jam, pola isian berulang setiap 4 langkah (kembali ke kosong pada langkah ke-5), dan jumlah titik berputar siklis 1–4. Jawaban tepat: ${correctLetter}.`,
    fast_formula: `Cek rotasi +${rotStep}° terlebih dulu untuk membuang 3 opsi salah, lalu konfirmasi arsiran & titik.`,
    trap_warning: 'Siklus 4 arsiran akan kembali ke arsiran langkah pertama pada gambar ke-5.',
    keyword_anchor: `Serial Rotasi +${rotStep}° & Siklus Arsiran`,
    source_ref: 'Figural Resmi · Serial',
    svg_spec: {
      type: 'SERIAL',
      promptCells,
      options: optMap,
      ruleSummary: `Rotasi +${rotStep}°/langkah, arsiran siklis 4 tahap, titik siklis 1–4.`,
    },
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 6. TIU VERBAL: SILOGISME FORMAL
// ------------------------------------------------------------------
const SILOGISME_TERMS = [
  ['pegawai teladan', 'mengikuti apel tepat waktu', 'mendapat apresiasi kinerja'],
  ['peserta lulus ambang batas', 'mengikuti ujian dengan jujur', 'berhak melaju ke tahap SKB'],
  ['peneliti muda', 'memvalidasi data lapangan', 'menyusun laporan berbasis bukti'],
  ['pengelola arsip digital', 'mencadangkan dokumen berkala', 'mencegah kehilangan data instansi'],
  ['dokter puskesmas', 'mengutamakan pasien darurat', 'menjaga keselamatan nyawa warga'],
  ['analis kebijakan', 'mengkaji regulasi terbaru', 'menghasilkan rekomendasi akurat'],
  ['auditor internal', 'memeriksa bukti transaksi asli', 'menjamin akuntabilitas anggaran'],
  ['guru daerah terpencil', 'mengembangkan modul kreatif', 'meningkatkan literasi siswa'],
];

function genSilogisme(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const [subjek, premA, premB] = pickOne(rng, SILOGISME_TERMS);
  const nama = pickOne(rng, ['Raka', 'Dina', 'Farhan', 'Salsa', 'Bima', 'Nayla']);
  const instansi = pickOne(rng, ['kantor pelayanan daerah', 'unit layanan terpadu', 'dinas teknis', 'satuan kerja pusat']);
  const mode = seedIndex % 5;

  if (mode === 0) {
    // Modus Ponens — narasi kontekstual alami
    const stem = `Dalam evaluasi kinerja di sebuah ${instansi}, berlaku ketentuan bahwa setiap ${subjek} yang ${premA} dipastikan akan ${premB}. Pada triwulan ini, ${nama} tercatat sebagai seorang ${subjek} yang ${premA}. Simpulan yang paling sah berdasarkan informasi tersebut adalah ...`;
    const correct = `${nama} akan ${premB}.`;
    const { options, correctLetter } = buildUniqueStringOptions(rng, correct, [
      `${nama} tidak akan ${premB}.`,
      `Seluruh pihak yang ${premB} adalah ${nama}.`,
      `${nama} berpeluang tidak ${premA} pada triwulan berikutnya.`,
      `Tidak dapat ditarik simpulan yang pasti dari ketentuan tersebut.`,
    ]);
    return {
      id: `tiu-sil-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SIL_MP', subjek, premA, premB, nama]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Silogisme Formal',
      difficulty: 'MUDAH',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Struktur logika berbentuk Modus Ponens (P → Q, diketahui P, maka pasti Q). Karena ${nama} memenuhi syarat "${premA}", akibatnya pasti "${premB}".`,
      fast_formula: 'Modus Ponens: P → Q, diketahui P ⇒ pasti Q.',
      trap_warning: 'Jangan membalik implikasi (akibat Q tidak otomatis membuktikan sebab P).',
      keyword_anchor: 'Modus Ponens (P → Q, P ⇒ Q)',
      source_ref: 'Logika Proposisional · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 1) {
    // Modus Tollens — narasi kontekstual alami
    const stem = `Pada pedoman operasional ${instansi}, ditetapkan aturan bahwa apabila seseorang ${premA}, maka ia akan ${premB}. Berdasarkan berita acara pemantauan pekan ini, diketahui bahwa ${nama} ternyata tidak ${premB}. Simpulan yang sah adalah ...`;
    const correct = `${nama} tidak ${premA}.`;
    const { options, correctLetter } = buildUniqueStringOptions(rng, correct, [
      `${nama} tetap ${premA} meskipun dengan syarat khusus.`,
      `Sebagian pihak yang tidak ${premB} tetap ${premA}.`,
      `${nama} tidak termasuk dalam lingkup ${subjek}.`,
      `Tidak dapat disimpulkan secara pasti.`,
    ]);
    return {
      id: `tiu-sil-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SIL_MT', subjek, premA, premB, nama]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Silogisme Formal',
      difficulty: 'SEDANG',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Struktur logika berbentuk Modus Tollens (P → Q, diketahui ~Q, maka pasti ~P). Karena akibat "${premB}" tidak terjadi pada ${nama}, maka syarat "${premA}" juga tidak terpenuhi.`,
      fast_formula: 'Modus Tollens: P → Q, diketahui ~Q ⇒ pasti ~P.',
      trap_warning: 'Jangan memilih "tidak dapat disimpulkan"; ingkaran akibat selalu mengingkari syarat!',
      keyword_anchor: 'Modus Tollens (P → Q, ~Q ⇒ ~P)',
      source_ref: 'Logika Proposisional · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 2) {
    // Silogisme Hipotetis — konteks kerja nyata
    const stem = `Seluruh ${subjek} di lingkungan ${instansi} diketahui ${premA}. Selain itu, kebijakan pimpinan menegaskan bahwa setiap pihak yang ${premA} akan ${premB}. Simpulan yang paling tepat dari kedua pernyataan tersebut adalah ...`;
    const correct = `Semua ${subjek} akan ${premB}.`;
    const { options, correctLetter } = buildUniqueStringOptions(rng, correct, [
      `Sebagian ${subjek} tidak ${premB}.`,
      `Semua pihak yang ${premB} adalah ${subjek}.`,
      `Tidak ada ${subjek} yang ${premB}.`,
      `Sebagian pihak yang tidak ${premA} adalah ${subjek}.`,
    ]);
    return {
      id: `tiu-sil-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SIL_SH', subjek, premA, premB]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Silogisme Formal',
      difficulty: 'MUDAH',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Hukum transitif: coret penghubung tengah ("${premA}"). Dari A → B dan B → C diperoleh simpulan sah A → C, yakni semua ${subjek} akan ${premB}.`,
      fast_formula: 'Coret frasa perantara yang sama di kedua premis, lalu gabungkan awal ke akhir.',
      trap_warning: 'Hindari pembalikan kalimat ("Semua C adalah A") karena tidak sah secara logika.',
      keyword_anchor: 'Silogisme Hipotetis (A → B, B → C ⇒ A → C)',
      source_ref: 'Logika Kuantor · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (mode === 3) {
    // Hukum De Morgan — skenario negasi majemuk
    const stem = `Dalam rapat koordinasi ${instansi}, ketua tim menyatakan syarat kelulusan berkas: "Seseorang akan ${premA} dan ${premB}." Negasi (ingkaran) yang paling sah secara logika dari pernyataan tersebut adalah ...`;
    const correct = `Seseorang tidak ${premA} atau tidak ${premB}.`;
    const { options, correctLetter } = buildUniqueStringOptions(rng, correct, [
      `Seseorang tidak ${premA} dan tidak ${premB}.`,
      `Seseorang tetap ${premA} tetapi tidak ${premB}.`,
      `Jika seseorang ${premA}, maka ia tidak ${premB}.`,
      `Semua pihak ${premA} atau ${premB}.`,
    ]);
    return {
      id: `tiu-sil-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'SIL_DM', subjek, premA, premB]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Silogisme Formal',
      difficulty: 'HOTS',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Berdasarkan Hukum De Morgan, ingkaran dari "P dan Q" adalah "tidak P atau tidak Q". Kata hubung "dan" wajib berubah menjadi "atau" serta kedua klausa diingkari.`,
      fast_formula: 'De Morgan kilat: ingkar(P DAN Q) = (~P) ATAU (~Q).',
      trap_warning: 'Jebakan tersering: lupa mengubah kata hubung "dan" menjadi "atau".',
      keyword_anchor: 'Hukum De Morgan ~(P ∧ Q) ≡ ~P ∨ ~Q',
      source_ref: 'Logika Formal · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  // Kuantor Semua / Sebagian
  const stem = `Hasil audit internal di ${instansi} menunjukkan bahwa semua ${subjek} ${premA}. Namun, laporan yang sama mencatat bahwa sebagian ${subjek} tidak ${premB}. Berdasarkan dua temuan tersebut, simpulan yang pasti benar adalah ...`;
  const correct = `Sebagian pihak yang ${premA} tidak ${premB}.`;
  const { options, correctLetter } = buildUniqueStringOptions(rng, correct, [
    `Semua pihak yang ${premA} tidak ${premB}.`,
    `Semua pihak yang ${premB} merupakan ${subjek}.`,
    `Tidak ada ${subjek} yang ${premA}.`,
    `Semua ${subjek} dipastikan ${premB}.`,
  ]);
  return {
    id: `tiu-sil-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'SIL_KT', subjek, premA, premB]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Verbal · Silogisme Formal',
    difficulty: 'SEDANG',
    stem,
    options,
    correct_letter: correctLetter,
    explanation: `Karena seluruh ${subjek} termasuk dalam kelompok "${premA}", maka sebagian ${subjek} yang tidak ${premB} otomatis merupakan bagian dari kelompok "${premA}" yang tidak ${premB}.`,
    fast_formula: 'Kombinasi premis "Semua + Sebagian" selalu menghasilkan simpulan berkuantor "Sebagian".',
    trap_warning: 'Jangan memilih opsi "Semua" atau "Tidak ada" apabila salah satu premis memuat kata "Sebagian".',
    keyword_anchor: 'Semua + Sebagian ⇒ Sebagian',
    source_ref: 'Silogisme Kuantor · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 7. TIU VERBAL: ANALITIS CONSTRAINT-SOLVER (EXACT PERMUTATION SOLVER)
// ------------------------------------------------------------------
function permute<T>(arr: T[]): T[][] {
  if (arr.length <= 1) return [arr];
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permute(rest)) {
      result.push([arr[i], ...p]);
    }
  }
  return result;
}

const PERSON_SETS = [
  ['Adi', 'Budi', 'Citra', 'Dina', 'Eka'],
  ['Fajar', 'Gita', 'Hadi', 'Intan', 'Joko'],
  ['Kiki', 'Laras', 'Miko', 'Nadia', 'Oki'],
  ['Putra', 'Qori', 'Rama', 'Sinta', 'Tio'],
];

function genAnalitis(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const names = shuffleDeterministic(rng, pickOne(rng, PERSON_SETS));
  const [n0, n1, n2, n3, n4] = names;
  const variant = seedIndex % 3;

  if (variant === 1) {
    // Duduk di meja bundar (5 kursi bernomor melingkar, posisi n0 dipatok sebagai acuan)
    const restPerms = permute([n1, n2, n3, n4]);
    const valid = restPerms.filter((r) => {
      const circle = [n0, ...r];
      const idx = (x: string) => circle.indexOf(x);
      const isAdjacent = (a: string, b: string) => {
        const d = Math.abs(idx(a) - idx(b));
        return d === 1 || d === 4;
      };
      // Syarat: n1 tepat di sebelah kanan n0 (index 1), n2 tidak bersebelahan dengan n0, n3 bersebelahan dengan n2, n4 bukan tepat di sebelah kiri n0
      return idx(n1) === 1 && !isAdjacent(n2, n0) && isAdjacent(n3, n2) && idx(n4) !== 4;
    });
    const chosen = valid.length > 0 ? [n0, ...valid[0]] : [n0, n1, n3, n2, n4];
    const oppositeIdx = 2; // 2 langkah searah jarum jam dari n0
    const correctPerson = chosen[oppositeIdx];
    const { options, correctLetter } = buildUniqueStringOptions(
      rng,
      correctPerson,
      names.filter((n) => n !== correctPerson)
    );
    const stem = `Lima pimpinan unit (${[...names].sort().join(', ')}) duduk mengelilingi sebuah meja bundar untuk rapat koordinasi dengan ketentuan:\n1. ${n1} duduk tepat satu kursi di samping ${n0} (searah jarum jam).\n2. ${n2} tidak duduk bersebelahan dengan ${n0}.\n3. ${n3} duduk bersebelahan langsung dengan ${n2}.\n4. ${n4} tidak duduk di sebelah berlawanan arah jarum jam dari ${n0}.\nBerdasarkan susunan yang memenuhi syarat, siapakah yang duduk dua kursi searah jarum jam dari ${n0}?`;
    return {
      id: `tiu-anl-rnd-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'ANALITIS_ROUND', names.join(',')]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Analitis',
      difficulty: 'HOTS',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Kunci posisi ${n0} di urutan 1 dan ${n1} di urutan 2 (searah jarum jam). Berdasarkan penelusuran urutan eksak (${valid.length} susunan valid), urutan melingkarnya adalah ${chosen.join(' → ')} → kembali ke ${n0}. Maka dua kursi searah jarum jam dari ${n0} ditempati ${correctPerson}.`,
      fast_formula: `Tetapkan ${n0} sebagai jangkar di jam 12, tempatkan ${n1} tepat di kanannya, lalu eliminasi kursi yang melanggar syarat tidak bersebelahan.`,
      trap_warning: 'Pada meja bundar, kursi pertama dan kursi terakhir saling bersebelahan.',
      keyword_anchor: 'Analisis Syarat Meja Bundar & Jangkar Posisi',
      source_ref: 'Penalaran Analitis · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  if (variant === 2) {
    // Antrean layanan / ranking skor (linear 5 posisi)
    const slots = ['ke-1', 'ke-2', 'ke-3', 'ke-4', 'ke-5'];
    const allPerms = permute(names);
    const valid = allPerms.filter((p) => {
      const i0 = p.indexOf(n0);
      const i1 = p.indexOf(n1);
      const i2 = p.indexOf(n2);
      const i3 = p.indexOf(n3);
      const i4 = p.indexOf(n4);
      return i2 === 2 && i0 < i1 && i1 < i2 && i3 > i2 && i4 > i3;
    });
    const sol = valid.length > 0 ? valid[0] : [n0, n1, n2, n3, n4];
    const askIdx = pickOne(rng, [0, 1, 3, 4]);
    const correctPerson = sol[askIdx];
    const { options, correctLetter } = buildUniqueStringOptions(
      rng,
      correctPerson,
      names.filter((n) => n !== correctPerson)
    );
    const stem = `Lima pemohon layanan (${[...names].sort().join(', ')}) mengantre dalam satu baris lurus dari nomor urut 1 sampai 5 dengan aturan:\n1. ${n2} berdiri tepat di posisi tengah (nomor urut 3).\n2. ${n0} berada di depan ${n1}, dan keduanya berada di depan ${n2}.\n3. ${n3} berada tepat setelah ${n2} atau di belakangnya, tetapi tetap di depan ${n4}.\nSiapakah yang PASTI berada pada nomor urut ${slots[askIdx]}?`;
    return {
      id: `tiu-anl-q-${curriculum}-${seedIndex}`,
      content_hash: computeContentHash(['TIU', 'ANALITIS_QUEUE', names.join(','), `${askIdx}`]),
      curriculum: 'BOTH',
      category: 'TIU',
      subtopic: 'TIU Verbal · Analitis',
      difficulty: 'SEDANG',
      stem,
      options,
      correct_letter: correctLetter,
      explanation: `Dengan posisi ${n2} dikunci di tengah (ke-3), pasangan (${n0}, ${n1}) wajib menempati urutan 1–2, sedangkan (${n3}, ${n4}) menempati urutan 4–5. Susunan tunggal yang sah: ${sol.map((n, i) => `${i + 1}=${n}`).join(', ')}. Posisi ${slots[askIdx]} ditempati ${correctPerson}.`,
      fast_formula: `Belah antrean di jangkar tengah (${n2}=3): depan = ${n0}, ${n1}; belakang = ${n3}, ${n4}.`,
      trap_warning: 'Pastikan membaca arah urutan dengan teliti: "di depan" berarti nomor urut lebih kecil.',
      keyword_anchor: 'Belah Antrean & Jangkar Tengah',
      source_ref: 'Penalaran Analitis · Kisi-Kisi TIU Resmi',
      engine_source: 'TIU_ENGINE',
    };
  }

  // Variant 0: Penjadwalan Senin–Jumat
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const allPerms = permute(names);
  const validPerms = allPerms.filter((p) => {
    const i0 = p.indexOf(n0);
    const i1 = p.indexOf(n1);
    const i2 = p.indexOf(n2);
    const i3 = p.indexOf(n3);
    const i4 = p.indexOf(n4);
    return i0 < i1 && Math.abs(i1 - i2) === 1 && i3 === 0 && i4 > i2 && i1 < i4;
  });

  const solution = validPerms.length > 0 ? validPerms[0] : [n3, n0, n1, n2, n4];
  const fixedIndices: number[] = [];
  for (let idx = 0; idx < 5; idx++) {
    if (validPerms.length > 0 && validPerms.every((p) => p[idx] === solution[idx])) {
      fixedIndices.push(idx);
    }
  }
  const askIdx = fixedIndices.length > 0 ? pickOne(rng, fixedIndices) : 0;
  const correctPerson = solution[askIdx];

  const { options, correctLetter } = buildUniqueStringOptions(
    rng,
    correctPerson,
    names.filter((n) => n !== correctPerson)
  );

  const stem = `Lima peserta (${[...names].sort().join(', ')}) dijadwalkan presentasi pada hari Senin sampai Jumat (masing-masing satu orang per hari) dengan syarat:\n1. ${n3} mendapat jadwal paling awal (Senin).\n2. ${n0} presentasi sebelum ${n1}.\n3. ${n1} dan ${n2} harus berurutan tanpa jeda hari.\n4. ${n4} presentasi setelah ${n2} dan setelah ${n1}.\nSiapakah yang PASTI presentasi pada hari ${days[askIdx]}?`;

  return {
    id: `tiu-anl-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'ANALITIS', names.join(','), `${askIdx}`]),
    curriculum: 'BOTH',
    category: 'TIU',
    subtopic: 'TIU Verbal · Analitis',
    difficulty: 'HOTS',
    stem,
    options,
    correct_letter: correctLetter,
    explanation: `Berdasarkan penelusuran urutan eksak (${validPerms.length} susunan valid), posisi ${days[askIdx]} selalu ditempati oleh ${correctPerson}. Salah satu susunan valid: ${solution.map((n, i) => `${days[i]}=${n}`).join(', ')}.`,
    fast_formula: `Kunci jangkar dulu (${n3}=Senin). Cek blok berurutan (${n1}–${n2}) dan syarat "${n0} sebelum ${n1}, ${n4} paling belakang".`,
    trap_warning: 'Selalu masukkan syarat mutlak posisi tetap (jangkar) pertama kali agar ruang kemungkinan menyusut drastis.',
    keyword_anchor: 'Analisis Syarat & Jangkar Posisi',
    source_ref: 'Penalaran Analitis · Kisi-Kisi TIU Resmi',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 8. TIU VERBAL: ANALOGI KATA (SKD 2024)
// ------------------------------------------------------------------
const ANALOGY_PAIRS: Array<{ a: string; b: string; rel: string; pool: Array<[string, string]> }> = [
  {
    a: 'Kompas',
    b: 'Arah',
    rel: 'alat penunjuk',
    pool: [
      ['Termometer', 'Suhu'],
      ['Barometer', 'Tekanan'],
      ['Altimeter', 'Ketinggian'],
      ['Speedometer', 'Kecepatan'],
      ['Jam', 'Waktu'],
      ['Neraca', 'Massa'],
    ],
  },
  {
    a: 'Hakim',
    b: 'Palu',
    rel: 'profesi dan alat kerjanya',
    pool: [
      ['Pelukis', 'Kuas'],
      ['Dokter', 'Stetoskop'],
      ['Petani', 'Cangkul'],
      ['Astronom', 'Teleskop'],
      ['Koki', 'Spatula'],
      ['Konduktor', 'Tongkat'],
    ],
  },
  {
    a: 'Daun',
    b: 'Pohon',
    rel: 'bagian dari keseluruhan',
    pool: [
      ['Kelopak', 'Bunga'],
      ['Halaman', 'Buku'],
      ['Jari', 'Tangan'],
      ['Kamar', 'Rumah'],
      ['Bab', 'Novel'],
      ['Roda', 'Sepeda'],
    ],
  },
  {
    a: 'Kekeringan',
    b: 'Gagal Panen',
    rel: 'sebab dan akibat',
    pool: [
      ['Hujan Lebat', 'Banjir'],
      ['Kecerobohan', 'Kecelakaan'],
      ['Polusi', 'Sesak Napas'],
      ['Inflasi', 'Penurunan Daya Beli'],
      ['Korupsi', 'Kerugian Negara'],
    ],
  },
  {
    a: 'Optimis',
    b: 'Pesimis',
    rel: 'antonim (lawan kata)',
    pool: [
      ['Transparan', 'Tertutup'],
      ['Dinamis', 'Statis'],
      ['Efektif', 'Mubazir'],
      ['Kreatif', 'Monoton'],
      ['Absolut', 'Relatif'],
    ],
  },
];

function genAnalogiKata(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const group = pickOne(rng, ANALOGY_PAIRS);
  const shuffledPool = shuffleDeterministic(rng, group.pool);
  const [ansA, ansB] = shuffledPool[0];
  const otherGroups = ANALOGY_PAIRS.filter((g) => g.rel !== group.rel);
  const distractors: string[] = [];
  for (const og of shuffleDeterministic(rng, otherGroups)) {
    const [dA, dB] = pickOne(rng, og.pool);
    distractors.push(`${dA} : ${dB}`);
  }
  const correctText = `${ansA} : ${ansB}`;
  const { options, correctLetter } = buildUniqueStringOptions(rng, correctText, distractors);

  return {
    id: `tiu-ank-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'ANALOGI_KATA', group.a, group.b, ansA, ansB]),
    curriculum: 'SKD_2024',
    category: 'TIU',
    subtopic: 'TIU Verbal · Analogi Kata',
    difficulty: 'MUDAH',
    stem: `${group.a.toUpperCase()} : ${group.b.toUpperCase()} = ... : ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Hubungan antara ${group.a} dan ${group.b} adalah "${group.rel}". Pasangan yang memiliki relasi identik adalah ${correctText}.`,
    fast_formula: `Buat kalimat jembatan singkat: "${group.a} adalah ${group.rel} ${group.b}". Uji cepat ke tiap opsi.`,
    trap_warning: 'Pastikan ARAH relasi tidak terbalik (kiri ke kanan harus sama persis).',
    keyword_anchor: `Relasi: ${group.rel}`,
    source_ref: 'KBBI & Relasi Semantik · SKD 2024',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// 9. TIU VERBAL: PENALARAN INDUKTIF (SKD 2026 DATA TABLE)
// ------------------------------------------------------------------
function genPenalaranInduktif(rng: () => number, seedIndex: number, curriculum: Curriculum): QuestionItem {
  const sectors = [
    { name: 'Layanan Perizinan Daring', unit: 'berkas' },
    { name: 'Pengaduan Warga Terpadu', unit: 'laporan' },
    { name: 'Transaksi Pembayaran Digital', unit: 'transaksi' },
    { name: 'Pengajuan Sertifikasi UMKM', unit: 'permohonan' },
  ];
  const sec = pickOne(rng, sectors);
  const startYear = pickOne(rng, [2021, 2022]);
  const v0 = randInt(rng, 120, 260);
  const inc1 = randInt(rng, 25, 65);
  const inc2 = inc1 + randInt(rng, 10, 40);
  const inc3 = inc2 + randInt(rng, 10, 35);
  const vals = [v0, v0 + inc1, v0 + inc1 + inc2, v0 + inc1 + inc2 + inc3];
  const years = [startYear, startYear + 1, startYear + 2, startYear + 3];
  const totalDelta = vals[3] - vals[0];
  const maxYear = years[3];
  const pctIncrease = Math.round(((vals[3] - vals[0]) / vals[0]) * 100);

  const correct = `Terjadi tren kenaikan konsisten setiap tahun dengan total peningkatan ${totalDelta} ${sec.unit} (${pctIncrease}%) dari ${years[0]} ke ${maxYear}.`;
  const distractors = [
    `Volume ${sec.name.toLowerCase()} mengalami penurunan tajam pada tahun ${years[2]}.`,
    `Laju pertumbuhan tahunan bersifat konstan tanpa percepatan sejak ${years[0]}.`,
    `Capaian tahun ${years[1]} lebih tinggi dibandingkan tahun ${maxYear}.`,
    `Tidak terdapat pola perubahan yang jelas selama periode ${years[0]}–${maxYear}.`,
  ];
  const { options, correctLetter } = buildUniqueStringOptions(rng, correct, distractors);

  const passage = `Pemerintah daerah terus mendorong digitalisasi pada sektor ${sec.name.toLowerCase()} guna mempercepat pelayanan masyarakat. Laporan tahunan mencatat perubahan volume ${sec.unit} selama periode ${years[0]} hingga ${maxYear} sebagaimana tercantum pada tabel berikut.`;

  return {
    id: `tiu-ind-${curriculum}-${seedIndex}`,
    content_hash: computeContentHash(['TIU', 'INDUKTIF', sec.name, vals.join(',')]),
    curriculum: 'SKD_2026',
    category: 'TIU',
    subtopic: 'TIU Verbal · Penalaran Induktif',
    difficulty: 'SEDANG',
    passage,
    stem: `Berdasarkan paragraf dan tabel data historis ${sec.name} tersebut, simpulan induktif manakah yang PALING SAH?`,
    data_table: {
      caption: `Rekapitulasi Tahunan ${sec.name} (${sec.unit})`,
      headers: ['Tahun', `Volume (${sec.unit})`, 'Selisih dari Tahun Sebelumnya'],
      rows: years.map((yr, idx) => [
        String(yr),
        vals[idx].toLocaleString('id-ID'),
        idx === 0 ? '—' : `+${vals[idx] - vals[idx - 1]}`,
      ]),
    },
    options,
    correct_letter: correctLetter,
    explanation: `Setiap tahun volume selalu naik dengan selisih membesar (+${inc1}, +${inc2}, +${inc3}). Total kenaikan = ${vals[3]} − ${vals[0]} = ${totalDelta} ${sec.unit} atau \\frac{${totalDelta}}{${vals[0]}} \\times 100% ≈ ${pctIncrease}% dibanding ${years[0]}.`,
    fast_formula: `Cek arah tren kolom terakhir (semua positif → naik konsisten) dan hitung ujung-ke-ujung: ${vals[3]} − ${vals[0]} = ${totalDelta}.`,
    trap_warning: 'Jangan memilih opsi yang mengklaim kenaikan "konstan" bila selisih tahunannya terus membesar.',
    keyword_anchor: 'Tren Monoton Naik & Persentase Perubahan',
    source_ref: 'Statistik Deskriptif · SKD 2026',
    engine_source: 'TIU_ENGINE',
  };
}

// ------------------------------------------------------------------
// PUBLIC TIU GENERATOR
// ------------------------------------------------------------------
export function generateTiuQuestions(
  count: number,
  curriculum: Curriculum,
  seed: number = 202601,
  subtopicFilter?: string
): QuestionItem[] {
  const rng = mulberry32(seed);
  const results: QuestionItem[] = [];
  const usedHashes = new Set<string>();

  const pools2026 = [
    genBerhitungCepat,
    genDeretAngka,
    genPerbandinganKuantitatif,
    genSoalCerita,
    genFiguralSvg,
    genSilogisme,
    genAnalitis,
    genPenalaranInduktif,
  ];
  const pools2024 = [
    genBerhitungCepat,
    genDeretAngka,
    genPerbandinganKuantitatif,
    genSoalCerita,
    genFiguralSvg,
    genSilogisme,
    genAnalitis,
    genAnalogiKata,
  ];
  const generators = curriculum === 'SKD_2026' ? pools2026 : pools2024;

  let attempts = 0;
  while (results.length < count && attempts < count * 8) {
    attempts++;
    let gen = generators[attempts % generators.length];
    if (subtopicFilter) {
      const f = subtopicFilter.toLowerCase();
      if (f.includes('berhitung')) gen = genBerhitungCepat;
      else if (f.includes('deret')) gen = genDeretAngka;
      else if (f.includes('perbandingan')) gen = genPerbandinganKuantitatif;
      else if (f.includes('cerita')) gen = genSoalCerita;
      else if (f.includes('figural') || f.includes('matriks')) gen = genFiguralSvg;
      else if (f.includes('silogisme')) gen = genSilogisme;
      else if (f.includes('analitis')) gen = genAnalitis;
      else if (f.includes('analogi')) gen = genAnalogiKata;
      else if (f.includes('induktif')) gen = genPenalaranInduktif;
    }

    const q = gen(rng, attempts, curriculum);
    if (q.svg_spec) {
      const sigs = OPTION_LETTERS.map((l) => q.svg_spec?.options[l]?.signature);
      if (new Set(sigs).size !== 5) continue;
    }
    if (!usedHashes.has(q.content_hash)) {
      usedHashes.add(q.content_hash);
      results.push({ ...q, id: `${q.id}-${results.length + 1}` });
    }
  }
  return results;
}
