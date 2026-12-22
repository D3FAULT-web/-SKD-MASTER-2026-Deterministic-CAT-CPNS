import test from 'node:test';
import assert from 'node:assert/strict';
import { OPTION_LETTERS } from '../types/skd';
import {
  computeContentHash,
  formatFraction,
  formatMixedFraction,
  sanitizeQuestionForExam,
  validateQuestion,
} from './deterministic';
import { isPlainMathFraction } from '../components/MathText';
import { generateTiuQuestions } from './tiuEngine';
import { generateTwkQuestions } from './twkEngine';
import { generateTkpQuestions } from './tkpEngine';
import {
  generateBalancedExam,
  generateSeederBatch,
  parseCsvQuestions,
  parseJsonQuestions,
  parseStructuredTextToQuestions,
  getCsvTemplate,
  getJsonTemplate,
  SAMPLE_REGEX_TEXT,
} from './importerEngine';
import { compareCandidates, evaluateExam } from './scoringEngine';
import { formatExplanationByMentor } from './mentorTemplates';
import { READING_PASSAGES, STATE_INSTITUTIONS } from '../data/twkKnowledgeBase';
import {
  containsUnsafeHtml,
  extractSafeOAuthErrorFromUrl,
  formatCloudStatusLabel,
  mapSafeAuthError,
  validateEmail,
  validateStrongPassword,
  validateSupabaseUrl,
} from '../lib/authValidation';

test('deterministic content hash is stable and case/whitespace insensitive', () => {
  const h1 = computeContentHash(['TWK', 'Pasal 1   Ayat 1']);
  const h2 = computeContentHash(['twk', 'pasal 1 ayat 1']);
  assert.equal(h1, h2);
  assert.ok(h1.startsWith('skd_'));
});

test('balanced SKD 2026 & SKD 2024 exams return exact 110 questions (30 TWK, 35 TIU, 45 TKP)', () => {
  for (const curr of ['SKD_2026', 'SKD_2024'] as const) {
    const items = generateBalancedExam(curr, 424242);
    assert.equal(items.length, 110);
    assert.equal(items.filter((q) => q.category === 'TWK').length, 30);
    assert.equal(items.filter((q) => q.category === 'TIU').length, 35);
    assert.equal(items.filter((q) => q.category === 'TKP').length, 45);
    // Validate every question passes strict validator
    for (const q of items) {
      const res = validateQuestion(q);
      assert.equal(res.valid, true, `${curr} invalid item ${q.id}: ${res.errors.join(', ')}`);
    }
    // Unique hashes across all 110 questions
    assert.equal(new Set(items.map((q) => q.content_hash)).size, 110);
  }
});

test('TIU Figural SVG questions guarantee 5 unique option signatures', () => {
  const fig2026 = generateTiuQuestions(20, 'SKD_2026', 12345, 'figural');
  assert.ok(fig2026.length >= 10);
  for (const q of fig2026) {
    assert.ok(q.svg_spec);
    const sigs = OPTION_LETTERS.map((l) => q.svg_spec!.options[l].signature);
    assert.equal(new Set(sigs).size, 5, `Duplicate SVG option in ${q.id}`);
  }
  const fig2024 = generateTiuQuestions(12, 'SKD_2024', 54321, 'figural');
  assert.ok(fig2024.length >= 8);
  for (const q of fig2024) {
    assert.ok(q.svg_spec);
    const sigs = OPTION_LETTERS.map((l) => q.svg_spec!.options[l].signature);
    assert.equal(new Set(sigs).size, 5);
  }
});

test('TKP matrix enforces exact sum = 15 (1..5 permutation) and shuffles correct letter', () => {
  const tkp = generateTkpQuestions(40, 'SKD_2026', 777);
  assert.ok(tkp.length >= 25);
  const keyPositions = new Set<string>();
  for (const q of tkp) {
    assert.ok(q.tkp_weights);
    const vals = OPTION_LETTERS.map((l) => q.tkp_weights![l]);
    assert.equal(vals.reduce((a, b) => a + b, 0), 15);
    assert.equal([...vals].sort((a, b) => a - b).join(','), '1,2,3,4,5');
    assert.equal(q.tkp_weights[q.correct_letter], 5);
    keyPositions.add(q.correct_letter);
  }
  // Score 5 should NOT always be stuck on one letter
  assert.ok(keyPositions.size >= 4, `Expected shuffled Score 5 letters, got ${Array.from(keyPositions).join(',')}`);
});

test('sanitizeQuestionForExam strips answer keys, TKP weights, explanations, and formulas', () => {
  const [tkp] = generateTkpQuestions(1, 'SKD_2026', 99);
  const sanitized = sanitizeQuestionForExam(tkp) as unknown as Record<string, unknown>;
  assert.equal(sanitized.correct_letter, undefined);
  assert.equal(sanitized.tkp_weights, undefined);
  assert.equal(sanitized.explanation, undefined);
  assert.equal(sanitized.fast_formula, undefined);
  assert.equal(sanitized.trap_warning, undefined);
  const opts = sanitized.options as Array<Record<string, unknown>>;
  for (const o of opts) {
    assert.equal(o.score, undefined);
    assert.equal(o.rationale, undefined);
  }
});

test('Regex text parser, JSON template, and CSV template parse into valid questions', () => {
  const rx = parseStructuredTextToQuestions(SAMPLE_REGEX_TEXT, 'SKD_2026');
  assert.equal(rx.validQuestions.length, 3);
  assert.equal(rx.invalidItems.length, 0);
  assert.equal(rx.validQuestions[2].category, 'TKP');
  assert.equal(rx.validQuestions[2].tkp_weights?.D, 5);

  const jsonRes = parseJsonQuestions(getJsonTemplate());
  assert.equal(jsonRes.validQuestions.length, 1);
  assert.equal(jsonRes.invalidItems.length, 0);

  const csvRes = parseCsvQuestions(getCsvTemplate());
  assert.equal(csvRes.validQuestions.length, 2);
  assert.equal(csvRes.invalidItems.length, 0);
});

test('BKN official tie-breaker prioritizes Total -> TKP -> TIU -> TWK', () => {
  const candA = { total: 420, tkp: 195, tiu: 120, twk: 105 };
  const candB = { total: 420, tkp: 190, tiu: 130, twk: 100 };
  assert.ok(compareCandidates(candA, candB) < 0, 'Higher TKP must win equal total');

  const candC = { total: 420, tkp: 190, tiu: 135, twk: 95 };
  assert.ok(compareCandidates(candC, candB) < 0, 'Higher TIU must win equal total & TKP');

  const candD = { total: 420, tkp: 190, tiu: 130, twk: 105 };
  assert.ok(compareCandidates(candD, candB) < 0, 'Higher TWK must win equal total, TKP & TIU');
});

test('scoring evaluation computes exact subtest scores and passing grade thresholds', () => {
  const questions = generateBalancedExam('SKD_2026', 8080);
  const perfectAnswers: Record<string, { questionId: string; selectedLetter: any; isFlagged: boolean; timeSpentSeconds: number }> = {};
  for (const q of questions) {
    perfectAnswers[q.id] = {
      questionId: q.id,
      selectedLetter: q.correct_letter,
      isFlagged: false,
      timeSpentSeconds: 40,
    };
  }
  const report = evaluateExam({
    questions,
    answers: perfectAnswers,
    formationId: 'UMUM',
    curriculum: 'SKD_2026',
    examMode: 'FULL_TRYOUT',
    totalDurationSeconds: 6000,
    timeUsedSeconds: 4400,
  });
  assert.equal(report.twkScore, 150);
  assert.equal(report.tiuScore, 175);
  assert.equal(report.tkpScore, 225);
  assert.equal(report.totalScore, 550);
  assert.equal(report.overallPassed, true);
  assert.equal(report.rankingSimulation.userStatus, 'P/L');
});

test('TWK knowledge graph generator and mentor templates produce grounded non-empty content', () => {
  const twk = generateTwkQuestions(20, 'SKD_2026', 111);
  assert.ok(twk.length >= 15);
  for (const q of twk) {
    assert.ok(q.source_ref.length > 3);
    const styled = formatExplanationByMentor(q, 'DHEDI_GHAZALI');
    assert.ok(styled.steps.length === 3);
  }
});

test('seeder batch generates 1000 unique hashed questions rapidly', () => {
  const batch = generateSeederBatch(1000, 'SKD_2026', 2026000);
  assert.equal(batch.length, 1000);
  assert.equal(new Set(batch.map((q) => q.content_hash)).size, 1000);
});

test('TWK knowledge base completeness, KECUALI exclusivity, and zero generic fallback distractors', () => {
  for (const inst of STATE_INSTITUTIONS) {
    assert.ok(
      inst.authorities.length >= 4,
      `Institution ${inst.shortName} must have at least 4 genuine authorities`
    );
  }
  for (const passage of READING_PASSAGES) {
    assert.ok(
      passage.ineffectiveOptions.length >= 4,
      `Reading passage "${passage.theme}" must have at least 4 ineffective options`
    );
  }

  const genericFallback = 'Mengutamakan kepentingan kelompok pribadi di atas aturan resmi.';
  const twk2026 = generateTwkQuestions(60, 'SKD_2026', 9090);
  for (const q of twk2026) {
    for (const opt of q.options) {
      assert.notEqual(
        opt.text,
        genericFallback,
        `Unexpected generic fallback distractor in ${q.id}: ${q.stem}`
      );
    }
    if (q.stem.includes('KECUALI')) {
      const matched = STATE_INSTITUTIONS.find((i) => q.stem.includes(`(${i.shortName})`));
      assert.ok(matched, `Expected institution reference in KECUALI question ${q.id}`);
      const allowed = new Set([...matched.authorities, matched.nonAuthorityExample]);
      for (const opt of q.options) {
        assert.ok(
          allowed.has(opt.text),
          `Cross-institution distractor leaked into ${matched.shortName} KECUALI question: "${opt.text}"`
        );
      }
    }
  }
});

test('ranking simulation peer TWK and TIU scores are multiples of 5 (official BKN CAT scoring)', () => {
  const questions = generateBalancedExam('SKD_2026', 5151);
  const answers: Record<string, { questionId: string; selectedLetter: any; isFlagged: boolean; timeSpentSeconds: number }> = {};
  questions.forEach((q, idx) => {
    answers[q.id] = {
      questionId: q.id,
      selectedLetter: idx % 2 === 0 ? q.correct_letter : OPTION_LETTERS[0],
      isFlagged: false,
      timeSpentSeconds: 35,
    };
  });
  const report = evaluateExam({
    questions,
    answers,
    formationId: 'UMUM',
    curriculum: 'SKD_2026',
    examMode: 'FULL_TRYOUT',
    totalDurationSeconds: 6000,
    timeUsedSeconds: 3850,
  });
  for (const row of report.rankingSimulation.rows) {
    assert.equal(row.twk % 5, 0, `Peer ${row.name} TWK ${row.twk} is not a multiple of 5`);
    assert.equal(row.tiu % 5, 0, `Peer ${row.name} TIU ${row.tiu} is not a multiple of 5`);
    assert.equal(row.total, row.twk + row.tiu + row.tkp);
  }
});

test('Supabase URL validator allows only https://*.supabase.co and http://localhost', () => {
  assert.equal(validateSupabaseUrl('https://yhnmovkhnpfnhugxnxen.supabase.co').valid, true);
  assert.equal(validateSupabaseUrl('https://my-project.supabase.co/').normalized, 'https://my-project.supabase.co');
  assert.equal(validateSupabaseUrl('http://localhost:54321').valid, true);
  assert.equal(validateSupabaseUrl('http://127.0.0.1:54321').valid, true);

  assert.equal(validateSupabaseUrl('http://my-project.supabase.co').valid, false);
  assert.equal(validateSupabaseUrl('https://evil.example.com').valid, false);
  assert.equal(validateSupabaseUrl('https://evil.supabase.co.attacker.com').valid, false);
  assert.equal(validateSupabaseUrl('javascript:alert(1)').valid, false);
  assert.equal(validateSupabaseUrl('https://user:pass@my-project.supabase.co').valid, false);
  assert.equal(validateSupabaseUrl('https://my-project.supabase.co?x=1').valid, false);
});

test('email, strong password, and anti-XSS checks enforce strict rules', () => {
  assert.equal(validateEmail('peserta@gmail.com').valid, true);
  assert.equal(validateEmail('peserta@gmail.com').isGmail, true);
  assert.equal(validateEmail('peserta@kampus.ac.id').valid, true);
  assert.equal(validateEmail('peserta@kampus.ac.id').isGmail, false);
  assert.equal(validateEmail('not-an-email').valid, false);

  assert.equal(validateStrongPassword('Skd2026!').valid, true);
  assert.equal(validateStrongPassword('skd2026').valid, false);
  assert.equal(validateStrongPassword('SKD2026').valid, false);
  assert.equal(validateStrongPassword('SkdAbcde').valid, false);
  assert.equal(validateStrongPassword('Sk1').valid, false);

  assert.equal(containsUnsafeHtml('<script>alert(1)</script>'), true);
  assert.equal(containsUnsafeHtml('<img src=x onerror=alert(1)>'), true);
  assert.equal(containsUnsafeHtml('javascript:void(0)'), true);
  assert.equal(containsUnsafeHtml('Berapakah hasil dari (25² - 15²) / (25 - 15)?'), false);

  const xssRes = validateQuestion({
    category: 'TWK',
    stem: 'Soal normal <script>alert(1)</script>?',
    options: [
      { letter: 'A', text: 'Satu' },
      { letter: 'B', text: 'Dua' },
      { letter: 'C', text: 'Tiga' },
      { letter: 'D', text: 'Empat' },
      { letter: 'E', text: 'Lima' },
    ],
    correct_letter: 'A',
  });
  assert.equal(xssRes.valid, false);
  assert.ok(xssRes.errors.some((e) => e.includes('Anti-XSS')));

  const signupMsg = mapSafeAuthError(new Error('User already registered'), 'signup');
  assert.ok(!/already registered/i.test(signupMsg));
  const oauthErr = extractSafeOAuthErrorFromUrl('?error=access_denied&error_description=User+denied', '');
  assert.ok(oauthErr && !oauthErr.includes('User denied'));
});

test('cloud status badge displays exact waiting message for 0-question Supabase bank', () => {
  const emptyCloud = formatCloudStatusLabel({
    isCloudAuthenticated: true,
    isSupabaseConfigured: true,
    isOnline: true,
    source: 'supabase',
    total: 0,
  });
  assert.equal(emptyCloud, 'Cloud Terhubung (0 Soal — Menunggu Admin Mengisi Bank Soal)');
  assert.ok(!/Mode Lokal Offline/i.test(emptyCloud));

  const emptyCloudFallback = formatCloudStatusLabel({
    isCloudAuthenticated: true,
    isSupabaseConfigured: true,
    isOnline: true,
    source: 'local',
    total: 0,
  });
  assert.equal(emptyCloudFallback, 'Cloud Terhubung (0 Soal — Menunggu Admin Mengisi Bank Soal)');

  const filledCloud = formatCloudStatusLabel({
    isCloudAuthenticated: true,
    isSupabaseConfigured: true,
    isOnline: true,
    source: 'supabase',
    total: 10500,
  });
  assert.equal(filledCloud, 'Cloud Terhubung (10.500 Soal)');

  const guest = formatCloudStatusLabel({
    isCloudAuthenticated: false,
    isSupabaseConfigured: true,
    isOnline: true,
    source: 'local',
    total: 0,
  });
  assert.equal(guest, 'Mode Tamu Offline');
});

test('PKCE OAuth error URLs produce clear actionable Indonesian messages without raw leakage', () => {
  const pkceErr = extractSafeOAuthErrorFromUrl('?error=invalid_grant&error_description=both+auth+code+and+code+verifier+should+be+non-empty', '');
  assert.ok(pkceErr && /verifikasi peramban/i.test(pkceErr));
  assert.ok(!/both auth code|PKCE|localStorage/i.test(pkceErr));

  const stateErr = extractSafeOAuthErrorFromUrl('?error=bad_oauth_state&error_description=OAuth+state+parameter+missing', '');
  assert.ok(stateErr && /kedaluwarsa|tab berbeda/i.test(stateErr));

  const redirectErr = extractSafeOAuthErrorFromUrl('?error=redirect_uri_mismatch', '');
  assert.ok(redirectErr && /pengelola aplikasi/i.test(redirectErr));
  assert.ok(!/Supabase|OAuth/i.test(redirectErr));

  const exchangeErr = extractSafeOAuthErrorFromUrl('?error=server_error&error_description=Unable+to+exchange+external+code', '');
  assert.ok(exchangeErr && /belum berhasil tersambung/i.test(exchangeErr));
  assert.ok(!/Supabase|token/i.test(exchangeErr));
});

test('MathText plain-fraction guard protects regulations, dates, URLs, and word slashes', () => {
  // Valid fractions
  assert.equal(isPlainMathFraction('Nilai 3/4 dari 100', 6, 9, '3', '4', false), true);
  assert.equal(isPlainMathFraction('Hasil 2 1/2 kg', 8, 11, '1', '2', true), true);
  assert.equal(isPlainMathFraction('Pecahan 5/8', 8, 11, '5', '8', false), true);

  // Must NEVER transform regulation/year numbers
  assert.equal(
    isPlainMathFraction('KepmenPANRB No. 674/2026 tentang SKD', 17, 25, '674', '2026', false),
    false
  );
  assert.equal(
    isPlainMathFraction('Arsip SKD 321/2024', 10, 18, '321', '2024', false),
    false
  );
  assert.equal(
    isPlainMathFraction('Periode 2025/2026', 8, 17, '2025', '2026', false),
    false
  );
  // Must NEVER transform dates, URLs, or text slashes
  assert.equal(isPlainMathFraction('Tanggal 17/08/1945', 8, 13, '17', '08', false), false);
  assert.equal(isPlainMathFraction('Lihat https://example.com/1/2/ok', 26, 29, '1', '2', false), false);
  assert.equal(isPlainMathFraction('No. 12/25 resmi', 4, 9, '12', '25', false), false);
  assert.equal(isPlainMathFraction('Skor 65/80 lulus', 5, 10, '65', '80', false), false);
});

test('TIU Berhitung Cepat outputs gcd-simplified textbook fractions with zero long floating decimals', () => {
  assert.equal(formatFraction(6, 8), '\\frac{3}{4}');
  assert.equal(formatFraction(8, 4), '2');
  assert.equal(formatMixedFraction(11, 4), '\\mix{2}{3}{4}');
  assert.equal(formatMixedFraction(6, 3), '2');

  const items = generateTiuQuestions(60, 'SKD_2026', 202607, 'berhitung');
  assert.ok(items.length >= 40);
  for (const q of items) {
    const combined = [
      q.stem,
      q.explanation,
      q.fast_formula,
      ...q.options.map((o) => o.text),
    ].join(' ');
    assert.equal(
      /\d+,\d{3,}/.test(combined) || /\d+\.\d{4,}/.test(combined),
      false,
      `Found long decimal in ${q.id}: ${combined.slice(0, 140)}`
    );
    assert.equal(
      /\b\d+\.\d+%/.test(combined),
      false,
      `Found English dot decimal percent in ${q.id}: ${combined.slice(0, 140)}`
    );
    assert.equal(
      /Engine|SVG|Solver/i.test(q.source_ref ?? ''),
      false,
      `Found leaked internal word in source_ref: ${q.source_ref}`
    );
  }
});

test('TKP options across all 6 aspects maintain polite, professional tone parity', () => {
  const tkp = generateTkpQuestions(30, 'SKD_2026', 202608);
  const bannedRudeWords = /nada ketus|membalas keluhan dengan emosi|menyalahkan unit lain|menolak memakai aplikasi/i;
  for (const q of tkp) {
    assert.equal(bannedRudeWords.test(q.options.map((o) => o.text).join(' ')), false, `Rude option found in ${q.id}`);
    const lengths = q.options.map((o) => o.text.length);
    const minLen = Math.min(...lengths);
    const maxLen = Math.max(...lengths);
    assert.ok(maxLen - minLen < 140, `Option lengths unbalanced (${minLen}..${maxLen}) in ${q.id}`);
  }
});
