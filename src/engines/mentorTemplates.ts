import type { MentorProfile, MentorStyleId, QuestionItem } from '../types/skd';

export const MENTOR_PROFILES: Record<MentorStyleId, MentorProfile> = {
  PRIVATE_AL_FAIZ: {
    id: 'PRIVATE_AL_FAIZ',
    name: 'Private Al Faiz',
    channelHandle: '@privatalfaiz',
    youtubeUrl: 'https://youtube.com/@privatalfaiz',
    focusLabel: 'TWK · TIU · TKP Komprehensif',
    toneSummary: 'Energik, memotivasi, kombinasi trik cepat dan peringatan jebakan soal.',
    bestFor: 'Persiapan tryout utuh 110 soal dengan ritme waktu ketat.',
    signatureSteps: [
      'Baca pertanyaan terakhir dulu sebelum paragraf panjang.',
      'Kunci pola inti & singkirkan 2 opsi pengecoh ekstrem.',
      'Simpan pengingat jebakan agar tidak tergelincir di detik akhir.',
    ],
    accentColor: '#0F2942',
  },
  SANG_TUTOR: {
    id: 'SANG_TUTOR',
    name: 'Sang Tutor',
    channelHandle: '@sangtutor',
    youtubeUrl: 'https://youtube.com/@sangtutor',
    focusLabel: 'Master TIU & Trik Hitung Cepat',
    toneSummary: 'Langsung ke inti, fokus coret pecahan, pendekatan angka, dan eliminasi opsi instan.',
    bestFor: 'Memangkas waktu numerik, deret, dan perbandingan menjadi < 35 detik.',
    signatureSteps: [
      'Lihat satuan / rentang opsi sebelum menghitung penuh.',
      'Gunakan teknik coret pembilang-penyebut atau substitusi angka kecil.',
      'Tandai eliminasi silang begitu 1 syarat tidak terpenuhi.',
    ],
    accentColor: '#0369A1',
  },
  VIRACUN: {
    id: 'VIRACUN',
    name: 'Viracun',
    channelHandle: '@viracun',
    youtubeUrl: 'https://youtube.com/@viracun',
    focusLabel: 'TIU Runtut & Ramah Pemula',
    toneSummary: 'Halus, terstruktur langkah demi langkah tanpa lompatan logika.',
    bestFor: 'Memahami konsep dasar silogisme, analitis, dan aritmetika sosial dengan tenang.',
    signatureSteps: [
      'Tulis dulu informasi yang diketahui secara rapi.',
      'Terapkan satu aturan logika atau satu operasi per baris.',
      'Cocokkan hasil akhir dengan kalimat tanya secara perlahan.',
    ],
    accentColor: '#047857',
  },
  DHEDI_GHAZALI: {
    id: 'DHEDI_GHAZALI',
    name: 'Dhedi R Ghazali',
    channelHandle: '@tanyacpns',
    youtubeUrl: 'https://youtube.com/@tanyacpns',
    focusLabel: 'Spesialis TWK & Penalaran HOTS',
    toneSummary: 'Bedah kata kunci konstitusi, konteks pasal UUD 1945, dan penalaran kebangsaan.',
    bestFor: 'Menaklukkan studi kasus TWK integritas, pilar negara, dan bela negara.',
    signatureSteps: [
      'Tangkap aktor, tindakan, dan konteks masalah pada narasi.',
      'Hubungkan kata kunci ke prinsip Pancasila, pasal UUD 1945, atau nilai ASN.',
      'Pilih opsi yang mencerminkan solusi sistemik paling relevan dengan konteks.',
    ],
    accentColor: '#B45309',
  },
};

export interface StyledMentorExplanation {
  title: string;
  headline: string;
  steps: string[];
  callout: string;
  mentorName: string;
  channelUrl: string;
}

/**
 * Deterministic pedagogical template formatter (100% non-LLM).
 * Adapts verified question explanations to match the chosen mentor style.
 */
export function formatExplanationByMentor(
  q: QuestionItem,
  mentorId: MentorStyleId
): StyledMentorExplanation {
  const mentor = MENTOR_PROFILES[mentorId];
  const targetLabel =
    q.category === 'TKP'
      ? `Opsi Skor 5: ${q.correct_letter}`
      : `Kunci Jawaban: ${q.correct_letter}`;

  switch (mentorId) {
    case 'SANG_TUTOR':
      return {
        title: 'Trik Cepat (< 45 Detik) · Gaya Sang Tutor',
        headline: `Coret opsi pengecoh dan kunci ${targetLabel} lewat pola inti: ${q.keyword_anchor}.`,
        steps: [
          `1. Shortcut Inti: ${q.fast_formula}`,
          `2. Uji Cepat: Pastikan sesuai referensi "${q.source_ref}" tanpa berlama-lama membaca ulang.`,
          `3. Hindari Boros Waktu: ${q.trap_warning}`,
        ],
        callout: `Target selesai: ${q.category === 'TIU' ? '30–40 detik' : '35–45 detik'}. Begitu angka/pola cocok, langsung klik ${q.correct_letter}.`,
        mentorName: mentor.name,
        channelUrl: mentor.youtubeUrl,
      };

    case 'VIRACUN':
      return {
        title: 'Penjabaran Langkah Runtut · Gaya Viracun',
        headline: `Mari kita uraikan dengan tenang satu per satu menuju ${targetLabel}.`,
        steps: [
          `Langkah 1 — Kenali Konsep: Fokus utama soal ini adalah "${q.subtopic}" dengan kata kunci ${q.keyword_anchor}.`,
          `Langkah 2 — Terapkan Cara Sederhana: ${q.fast_formula}`,
          `Langkah 3 — Verifikasi Akhir: ${q.explanation}`,
        ],
        callout: `Catatan ramah: Tidak perlu terburu-buru; perhatikan jebakan berikut agar makin teliti — ${q.trap_warning}`,
        mentorName: mentor.name,
        channelUrl: mentor.youtubeUrl,
      };

    case 'DHEDI_GHAZALI':
      return {
        title: 'Bedah Kata Kunci & Konteks · Gaya Dhedi R Ghazali',
        headline: `Kunci penalaran soal "${q.subtopic}" ada pada konteks: ${q.keyword_anchor}.`,
        steps: [
          `1. Audit Konteks: Kaitkan narasi soal dengan landasan resmi (${q.source_ref}).`,
          `2. Eliminasi Normatif Lemah: ${q.trap_warning}`,
          `3. Rasionalitas Opsi ${q.correct_letter}: ${q.fast_formula}`,
        ],
        callout:
          q.category === 'TWK'
            ? `Pesan Penalaran TWK: Jangan hafal kalimat mentah—pastikan subjek, fungsi lembaga, dan nilai kebangsaannya presisi.`
            : `Pesan Penalaran: Terapkan ketelitian yang sama seperti membedah kasus TWK—baca syarat utama baru simpulkan ${targetLabel}.`,
        mentorName: mentor.name,
        channelUrl: mentor.youtubeUrl,
      };

    case 'PRIVATE_AL_FAIZ':
    default:
      return {
        title: 'Rumus Cepat & Pengingat Jebakan · Gaya Private Al Faiz',
        headline: `Semangat pejuang NIP! Fokus cepat ke ${targetLabel} — kuncinya ada di ${q.keyword_anchor}.`,
        steps: [
          `1. Trik Andalan: ${q.fast_formula}`,
          `2. Ringkasan Mantap: ${q.explanation}`,
          `3. Awas Jebakan: ${q.trap_warning}`,
        ],
        callout: `Ingat ritme 110 soal: maksimal 54 detik per soal. Simpan dasar "${q.source_ref}" di memori inti!`,
        mentorName: mentor.name,
        channelUrl: mentor.youtubeUrl,
      };
  }
}
