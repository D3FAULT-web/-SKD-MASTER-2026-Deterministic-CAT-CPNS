import { OPTION_LETTERS, type Curriculum, type OptionLetter, type QuestionItem } from '../types/skd';
import {
  BELA_NEGARA_CASES,
  EYD_RULES,
  HISTORY_EVENTS,
  INTEGRITY_VALUES,
  PANCASILA_BUTIRS,
  READING_PASSAGES,
  STATE_INSTITUTIONS,
  UUD_ARTICLES,
} from '../data/twkKnowledgeBase';
import { computeContentHash, mulberry32, pickOne, shuffleDeterministic } from './deterministic';

function packOptions(
  rng: () => number,
  correct: string,
  distractors: string[]
): { options: { letter: OptionLetter; text: string }[]; correctLetter: OptionLetter } {
  const unique = new Set<string>([correct]);
  for (const d of distractors) {
    if (unique.size >= 5) break;
    if (d && d !== correct) unique.add(d);
  }
  const defaults = [
    'Mengutamakan kepentingan kelompok pribadi di atas aturan resmi.',
    'Menunda pelaksanaan keputusan tanpa dasar hukum yang jelas.',
    'Mengabaikan prosedur konstitusional demi percepatan sepihak.',
    'Menyerahkan sepenuhnya tanggung jawab kepada pihak eksternal.',
  ];
  for (const f of defaults) {
    if (unique.size >= 5) break;
    unique.add(f);
  }
  const ordered = shuffleDeterministic(rng, Array.from(unique).slice(0, 5));
  return {
    options: ordered.map((text, idx) => ({ letter: OPTION_LETTERS[idx], text })),
    correctLetter: OPTION_LETTERS[ordered.indexOf(correct)],
  };
}

const CONTEXT_ACTORS = ['Raka', 'Dina', 'Bima', 'Nadia', 'Fajar', 'Sinta', 'Taufik', 'Ayu', 'Hendra', 'Laras'];
const CONTEXT_UNITS = [
  'Kantor Pelayanan Terpadu',
  'Dinas Pendidikan Daerah',
  'Puskesmas Kecamatan',
  'Balai Arsip Nasional',
  'Unit Pengadaan Publik',
  'Sekretariat Daerah',
  'Inspektorat Wilayah',
];

function genUudArticleQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const fact = UUD_ARTICLES[idx % UUD_ARTICLES.length];
  const fullRef = fact.ayat ? `${fact.pasal} ${fact.ayat}` : fact.pasal;
  const actor = pickOne(rng, CONTEXT_ACTORS);
  const unit = pickOne(rng, CONTEXT_UNITS);
  const stemVariant = idx % 2;

  if (stemVariant === 0) {
    const others = UUD_ARTICLES.filter((u) => u.pasal !== fact.pasal).map((u) => u.summary);
    const distractors = [...fact.wrongDistractors, ...shuffleDeterministic(rng, others).slice(0, 2)];
    const { options, correctLetter } = packOptions(rng, fact.summary, distractors);
    return {
      id: `twk-uud-${curriculum}-${idx}`,
      content_hash: computeContentHash(['TWK', 'UUD_ISI', fullRef, fact.amendment, actor]),
      curriculum: 'BOTH',
      category: 'TWK',
      subtopic:
        curriculum === 'SKD_2026'
          ? 'Empat Konsensus Kebangsaan · UUD 1945'
          : 'Pilar Negara · UUD 1945',
      difficulty: 'HOTS',
      stem: `Dalam forum penyusunan telaah kebijakan di ${unit}, ${actor} diminta memastikan bahwa rancangan program daerah tidak bertentangan dengan amanat konstitusi mengenai "${fact.topic}". Ketentuan normatif yang secara tepat diatur dalam ${fullRef} UUD NRI Tahun 1945 (${fact.amendment}) sebagai landasan hukum hal tersebut adalah ...`,
      options,
      correct_letter: correctLetter,
      explanation: `${fullRef} UUD 1945 (${fact.amendment}) menegaskan: "${fact.summary}" Pemahaman pasal ini penting bagi ASN agar setiap kebijakan publik selaras dengan hierarki konstitusi.`,
      fast_formula: `Kaitkan langsung ${fullRef} dengan kata kunci: "${fact.keyword}".`,
      trap_warning: 'Jangan terkecoh dengan pasal berdekatan (misal Grasi-MA di ayat 1 vs Amnesti-DPR di ayat 2).',
      keyword_anchor: fact.keyword,
      source_ref: `${fullRef} UUD 1945 (${fact.amendment})`,
      engine_source: 'TWK_ENGINE',
    };
  }

  const wrongRefs = shuffleDeterministic(
    rng,
    UUD_ARTICLES.filter((u) => u.summary !== fact.summary).map((u) =>
      u.ayat ? `${u.pasal} ${u.ayat}` : u.pasal
    )
  ).slice(0, 4);
  const { options, correctLetter } = packOptions(rng, fullRef, wrongRefs);
  return {
    id: `twk-uud-ref-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'UUD_REF', fullRef, fact.topic, unit]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic:
      curriculum === 'SKD_2026'
        ? 'Empat Konsensus Kebangsaan · UUD 1945'
        : 'Pilar Negara · UUD 1945',
    difficulty: 'SEDANG',
    stem: `Pada sesi diskusi penguatan wawasan kebangsaan bagi pegawai baru di ${unit}, fasilitator mengutip substansi konstitusi tentang "${fact.topic}", yakni: "${fact.summary}" Ketentuan tersebut secara resmi tercantum dalam UUD NRI Tahun 1945 pada ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Topik "${fact.topic}" tersebut diatur resmi dalam ${fullRef} UUD 1945 (${fact.amendment}).`,
    fast_formula: `Tangkap frasa inti "${fact.keyword}" → ingat nomor jangkar ${fullRef}.`,
    trap_warning: 'Perhatikan nomor ayat jika terdapat dua opsi dengan nomor pasal yang sama.',
    keyword_anchor: `${fact.keyword} → ${fullRef}`,
    source_ref: `${fullRef} UUD 1945`,
    engine_source: 'TWK_ENGINE',
  };
}

function genInstitutionQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const inst = STATE_INSTITUTIONS[idx % STATE_INSTITUTIONS.length];
  const isException = idx % 2 === 1;
  const auth = pickOne(rng, inst.authorities);
  const actor = pickOne(rng, CONTEXT_ACTORS);
  const unit = pickOne(rng, CONTEXT_UNITS);

  if (isException) {
    const distractors = inst.authorities.slice(0, 4);
    const { options, correctLetter } = packOptions(rng, inst.nonAuthorityExample, distractors);
    return {
      id: `twk-lemb-ex-${curriculum}-${idx}`,
      content_hash: computeContentHash(['TWK', 'LEMB_EX', inst.shortName, inst.nonAuthorityExample]),
      curriculum: 'BOTH',
      category: 'TWK',
      subtopic: curriculum === 'SKD_2026' ? 'Empat Konsensus · Lembaga Negara' : 'Pilar Negara · Lembaga Negara',
      difficulty: 'HOTS',
      stem: `Saat menyusun bahan edukasi hukum tata negara di ${unit}, ${actor} memetakan pembagian tugas lembaga tinggi negara agar tidak terjadi tumpang tindih kewenangan. Di bawah ini merupakan kewenangan konstitusional ${inst.name} (${inst.shortName}) menurut UUD NRI Tahun 1945, KECUALI ...`,
      options,
      correct_letter: correctLetter,
      explanation: `Kewenangan "${inst.nonAuthorityExample}" BUKAN kewenangan ${inst.shortName}. Berdasarkan ${inst.pasalRef}, kewenangan ${inst.shortName} mencakup: ${inst.authorities.join('; ')}.`,
      fast_formula: `Cari kata "KECUALI"! Coret fungsi inti ${inst.shortName} (${inst.pasalRef}); yang berada di luar mandatnya adalah ${correctLetter}.`,
      trap_warning: 'Jangan terburu-buru memilih opsi pertama yang benar — soal meminta pengecualian!',
      keyword_anchor: `Bukan Wewenang ${inst.shortName}`,
      source_ref: inst.pasalRef,
      engine_source: 'TWK_ENGINE',
    };
  }

  const otherInsts = shuffleDeterministic(
    rng,
    STATE_INSTITUTIONS.filter((i) => i.shortName !== inst.shortName).map((i) => `${i.name} (${i.shortName})`)
  ).slice(0, 4);
  const { options, correctLetter } = packOptions(rng, `${inst.name} (${inst.shortName})`, otherInsts);
  return {
    id: `twk-lemb-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'LEMB_MATCH', inst.shortName, auth]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic: curriculum === 'SKD_2026' ? 'Empat Konsensus · Lembaga Negara' : 'Pilar Negara · Lembaga Negara',
    difficulty: 'SEDANG',
    stem: `Sebuah sengketa atau urusan ketatanegaraan memerlukan tindak lanjut resmi dari lembaga negara yang memang diberi mandat konstitusional oleh UUD 1945. Lembaga negara yang memiliki kewenangan konstitusional untuk "${auth.toLowerCase()}" adalah ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Berdasarkan ${inst.pasalRef}, kewenangan tersebut dijalankan oleh ${inst.name} (${inst.shortName}).`,
    fast_formula: `Kata kunci fungsi → langsung kunci ${inst.shortName} (${inst.pasalRef}).`,
    trap_warning: 'Bedakan tegas trias yudikatif: MA (kasasi/bawah UU), MK (UU vs UUD/pemilu/parpol), KY (etik/usul hakim agung).',
    keyword_anchor: `${inst.shortName} · ${inst.pasalRef}`,
    source_ref: inst.pasalRef,
    engine_source: 'TWK_ENGINE',
  };
}

function genPancasilaQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const butir = PANCASILA_BUTIRS[idx % PANCASILA_BUTIRS.length];
  const actor = pickOne(rng, CONTEXT_ACTORS);
  const unit = pickOne(rng, CONTEXT_UNITS);
  const otherSilas = [1, 2, 3, 4, 5]
    .filter((s) => s !== butir.sila)
    .map((s) => {
      const f = PANCASILA_BUTIRS.find((p) => p.sila === s)!;
      return `Sila ke-${s}: ${f.silaName}`;
    });
  const correctLabel = `Sila ke-${butir.sila}: ${butir.silaName}`;
  const { options, correctLetter } = packOptions(rng, correctLabel, otherSilas);

  return {
    id: `twk-pan-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'PANCASILA', `${butir.sila}`, actor, unit, butir.butir.slice(0, 24)]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic: curriculum === 'SKD_2026' ? 'Empat Konsensus · Pengamalan Pancasila' : 'Pilar Negara · Pancasila',
    difficulty: 'HOTS',
    stem: `Dalam keseharian pelayanan di ${unit}, muncul situasi yang menuntut keteladanan nilai dasar negara dari setiap aparatur. ${actor} mengamati sebuah tindakan nyata sebagai berikut: ${butir.caseExample} Ditinjau dari substansi utamanya, perilaku tersebut paling tepat mencerminkan pengamalan ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Tindakan tersebut selaras dengan butir Sila ke-${butir.sila} (${butir.symbol}): "${butir.butir}"`,
    fast_formula: `Tangkap nilai dominan (${butir.symbol} / Sila ${butir.sila}): "${butir.butir.slice(0, 48)}...".`,
    trap_warning: 'Bedakan Sila ke-2 (martabat manusia/empati individu) dengan Sila ke-5 (keadilan sosial/hak bersama/anti-mewah).',
    keyword_anchor: `Sila ${butir.sila} · ${butir.symbol}`,
    source_ref: `Butir Pengamalan Pancasila Sila ke-${butir.sila}`,
    engine_source: 'TWK_ENGINE',
  };
}

function genIntegritasQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const val = INTEGRITY_VALUES[idx % INTEGRITY_VALUES.length];
  const actor = pickOne(rng, CONTEXT_ACTORS);
  const unit = pickOne(rng, CONTEXT_UNITS);
  const distractors = shuffleDeterministic(
    rng,
    INTEGRITY_VALUES.filter((v) => v.name !== val.name).map((v) => v.name)
  ).slice(0, 4);
  const { options, correctLetter } = packOptions(rng, val.name, distractors);

  return {
    id: `twk-int-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'INTEGRITAS', val.name, actor, unit]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic: 'Integritas ASN & Anti-Korupsi',
    difficulty: 'HOTS',
    stem: `Sebagai bagian dari komitmen pembangunan Zona Integritas di ${unit}, seluruh pegawai diwajibkan menjadi teladan pencegahan perilaku koruptif. Ketika menghadapi dilema etika di lapangan, ${actor} secara konsisten mengambil tindakan: "${val.asnBehavior}" Sikap ${actor} tersebut paling dominan merepresentasikan nilai integritas ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Nilai "${val.name}" (rumpun ${val.cluster.replace('_', ' ')}) berarti: ${val.definition}`,
    fast_formula: `Cocokkan aksi kunci → "${val.name}" (${val.cluster.replace('_', ' ')}).`,
    trap_warning: '9 nilai integritas sering beririsan (misal Jujur vs Tanggung Jawab). Perhatikan inti tindakannya: kejujuran fakta, disiplin prosedur, atau keberanian melapor.',
    keyword_anchor: `Nilai Integritas: ${val.name}`,
    source_ref: '9 Nilai Integritas KPK · ASN BerAKHLAK',
    engine_source: 'TWK_ENGINE',
  };
}

function genHistoryQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const ev = HISTORY_EVENTS[idx % HISTORY_EVENTS.length];
  const distractors = shuffleDeterministic(
    rng,
    HISTORY_EVENTS.filter((h) => h.event !== ev.event).map((h) => `${h.date} — ${h.event}`)
  ).slice(0, 4);
  const correct = `${ev.date} — ${ev.event}`;
  const { options, correctLetter } = packOptions(rng, correct, distractors);

  return {
    id: `twk-his-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'HISTORY', ev.event, ev.date]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic: 'Nasionalisme · Pergerakan Nasional',
    difficulty: 'SEDANG',
    stem: `Semangat nasionalisme modern Indonesia tumbuh melalui rangkaian tonggak sejarah yang melibatkan kolaborasi lintas daerah dan generasi. Salah satu peristiwa kunci yang dimotori oleh tokoh ${ev.figures.slice(0, 2).join(' dan ')} serta memiliki makna strategis "${ev.significance.toLowerCase()}" adalah ...`,
    options,
    correct_letter: correctLetter,
    explanation: `${ev.event} terjadi pada ${ev.date}. Tokoh penting yang berperan: ${ev.figures.join(', ')}.`,
    fast_formula: `Ingat jangkar tahun ${ev.year} dan tokoh ${ev.figures[0]} → ${ev.event}.`,
    trap_warning: 'Bedakan antara Sidang BPUPKI (perumusan dasar negara) dan Sidang I PPKI (pengesahan UUD 1945, 18 Agu 1945).',
    keyword_anchor: `${ev.date} · ${ev.event}`,
    source_ref: 'Kronologi Sejarah Pergerakan Nasional',
    engine_source: 'TWK_ENGINE',
  };
}

function genBelaNegaraQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  const item = BELA_NEGARA_CASES[idx % BELA_NEGARA_CASES.length];
  const actor = pickOne(rng, CONTEXT_ACTORS);
  const distractors = [
    item.wrongAction,
    'Menyampaikan imbauan normatif di forum internal sambil menunggu evaluasi resmi dari instansi pembina pada akhir periode.',
    'Mengumpulkan dokumentasi kejadian sebagai arsip pribadi tanpa segera mengaktifkan mekanisme koordinasi lintas instansi.',
    'Menyarankan masyarakat menyikapi isu tersebut secara mandiri berdasarkan diskusi informal di lingkungan masing-masing.',
  ];
  const { options, correctLetter } = packOptions(rng, item.rightAction, distractors);

  return {
    id: `twk-bn-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'BELA_NEGARA', item.threatType, actor]),
    curriculum: 'BOTH',
    category: 'TWK',
    subtopic: 'Bela Negara & Ancaman Non-Militer',
    difficulty: 'HOTS',
    stem: `Ancaman terhadap kedaulatan dan persatuan bangsa di era modern tidak hanya berbentuk fisik, tetapi juga ancaman non-militer seperti disinformasi, serangan siber, dan polarisasi sosial. Dalam konteks tersebut, ${actor} menghadapi situasi berikut: ${item.scenario} Langkah bela negara yang paling tepat, proporsional, dan konstitusional adalah ...`,
    options,
    correct_letter: correctLetter,
    explanation: `Sesuai prinsip "${item.principle}", langkah yang paling tepat adalah ${item.rightAction.toLowerCase()}`,
    fast_formula: `Prinsip bela negara modern: proaktif, terverifikasi berbasis fakta/hukum, dan melibatkan kanal resmi negara.`,
    trap_warning: 'Waspadai opsi yang terdengar tenang namun sebenarnya menunda respons atau tidak melibatkan koordinasi kanal resmi.',
    keyword_anchor: item.principle,
    source_ref: item.ref,
    engine_source: 'TWK_ENGINE',
  };
}

function genBahasaIndonesiaQuestion(rng: () => number, idx: number, curriculum: Curriculum): QuestionItem {
  // SKD 2026 emphasizes paragraph evaluation & effective sentences; SKD 2024 emphasizes EYD V & kata baku
  const usePassage = curriculum === 'SKD_2026' ? idx % 2 === 0 : idx % 3 === 0;

  if (usePassage) {
    const p = READING_PASSAGES[idx % READING_PASSAGES.length];
    const isMainIdea = idx % 4 === 0;
    if (isMainIdea) {
      const otherIdeas = READING_PASSAGES.filter((r) => r.theme !== p.theme).map((r) => r.mainIdea);
      const distractors = [
        ...otherIdeas,
        `Seluruh persoalan ${p.theme.toLowerCase()} sudah sepenuhnya tuntas tanpa perlu partisipasi publik.`,
      ];
      const { options, correctLetter } = packOptions(rng, p.mainIdea, distractors);
      return {
        id: `twk-bi-pg-${curriculum}-${idx}`,
        content_hash: computeContentHash(['TWK', 'BI_IDE', p.theme]),
        curriculum: curriculum === 'SKD_2026' ? 'SKD_2026' : 'BOTH',
        category: 'TWK',
        subtopic: 'Bahasa Indonesia · Refleksi Informasi Paragraf',
        difficulty: 'SEDANG',
        passage: p.passage,
        stem: `Manakah pernyataan yang paling akurat merepresentasikan gagasan utama serta refleksi paragraf tentang ${p.theme} di atas?`,
        options,
        correct_letter: correctLetter,
        explanation: `${p.mainIdea} ${p.reflectionPoint}`,
        fast_formula: `Gabungkan kalimat awal (isu) + kalimat simpulan/penekan ("tetap perlu/oleh sebab itu").`,
        trap_warning: 'Hindari opsi yang menyempitkan isi teks atau menambahkan klaim absolut ("sepenuhnya tuntas") yang tidak ada di paragraf.',
        keyword_anchor: `Gagasan Utama · ${p.theme}`,
        source_ref: p.ref,
        engine_source: 'TWK_ENGINE',
      };
    }

    const { options, correctLetter } = packOptions(rng, p.effectiveOption, p.ineffectiveOptions);
    return {
      id: `twk-bi-ef-${curriculum}-${idx}`,
      content_hash: computeContentHash(['TWK', 'BI_EFEKTIF', p.theme]),
      curriculum: 'SKD_2026',
      category: 'TWK',
      subtopic: 'Bahasa Indonesia · Evaluasi Kalimat Efektif',
      difficulty: 'HOTS',
      passage: p.passage,
      stem: p.effectiveSentenceQuestion,
      options,
      correct_letter: correctLetter,
      explanation: `Kalimat efektif memiliki struktur subjek-predikat jelas, hemat kata (tanpa pleonasme), serta taat EYD V. ${p.reflectionPoint}`,
      fast_formula: `Coret opsi yang mengandung pemborosan: "adalah merupakan", "agar supaya", "disebabkan karena", atau "yang mana".`,
      trap_warning: 'Hati-hati konjungsi ganda seperti "namun tetapi" atau "meskipun ... namun".',
      keyword_anchor: 'Anti-Pleonasme & Subjek-Predikat Jelas',
      source_ref: p.ref,
      engine_source: 'TWK_ENGINE',
    };
  }

  // EYD V / Kata Baku KBBI
  const rule = EYD_RULES[idx % EYD_RULES.length];
  const distractors = [...rule.incorrect, `(${rule.incorrect[0]})`].slice(0, 4);
  const { options, correctLetter } = packOptions(rng, rule.correct, distractors);
  return {
    id: `twk-eyd-${curriculum}-${idx}`,
    content_hash: computeContentHash(['TWK', 'EYD_V', rule.correct, rule.topic]),
    curriculum: curriculum === 'SKD_2024' ? 'SKD_2024' : 'BOTH',
    category: 'TWK',
    subtopic: curriculum === 'SKD_2024' ? 'Bahasa Negara · EYD V & KBBI' : 'Bahasa Indonesia · EYD V & Kata Baku',
    difficulty: 'MUDAH',
    stem: `Manakah penulisan yang BAKU dan sesuai pedoman resmi (${rule.ref}) di antara pilihan berikut?`,
    options,
    correct_letter: correctLetter,
    explanation: `${rule.rule} Contoh benar: "${rule.example}"`,
    fast_formula: `Kunci ejaan baku: "${rule.correct}" — ${rule.rule}`,
    trap_warning: 'Jangan memilih bentuk yang sering dipakai dalam percakapan lisan tetapi tidak baku di KBBI.',
    keyword_anchor: `Baku: "${rule.correct}"`,
    source_ref: rule.ref,
    engine_source: 'TWK_ENGINE',
  };
}

export function generateTwkQuestions(
  count: number,
  curriculum: Curriculum,
  seed: number = 202602,
  subtopicFilter?: string
): QuestionItem[] {
  const rng = mulberry32(seed);
  const results: QuestionItem[] = [];
  const used = new Set<string>();

  const generators = [
    genUudArticleQuestion,
    genInstitutionQuestion,
    genPancasilaQuestion,
    genIntegritasQuestion,
    genHistoryQuestion,
    genBelaNegaraQuestion,
    genBahasaIndonesiaQuestion,
  ];

  let attempts = 0;
  while (results.length < count && attempts < count * 10) {
    attempts++;
    let gen = generators[attempts % generators.length];
    if (subtopicFilter) {
      const f = subtopicFilter.toLowerCase();
      if (f.includes('uud')) gen = genUudArticleQuestion;
      else if (f.includes('lembaga')) gen = genInstitutionQuestion;
      else if (f.includes('pancasila')) gen = genPancasilaQuestion;
      else if (f.includes('integritas')) gen = genIntegritasQuestion;
      else if (f.includes('sejarah') || f.includes('nasionalisme')) gen = genHistoryQuestion;
      else if (f.includes('bela negara')) gen = genBelaNegaraQuestion;
      else if (f.includes('bahasa') || f.includes('eyd')) gen = genBahasaIndonesiaQuestion;
    }

    const q = gen(rng, attempts, curriculum);
    if (!used.has(q.content_hash)) {
      used.add(q.content_hash);
      results.push({ ...q, id: `${q.id}-${results.length + 1}` });
    }
  }
  return results;
}
