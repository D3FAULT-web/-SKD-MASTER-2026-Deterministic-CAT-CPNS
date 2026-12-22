import { OPTION_LETTERS, type Curriculum, type OptionLetter, type QuestionItem } from '../types/skd';
import { computeContentHash, mulberry32, pickOne, shuffleDeterministic } from './deterministic';

interface TkpTemplate {
  aspect:
    | 'Pelayanan Publik'
    | 'Jejaring Kerja'
    | 'Sosial Budaya'
    | 'Adaptasi terhadap Perkembangan TIK'
    | 'Profesionalisme'
    | 'Anti-Radikalisme';
  contextPool: string[];
  situation: string;
  keyword: string;
  responses: Array<{
    score: 5 | 4 | 3 | 2 | 1;
    text: string;
    rationale: string;
  }>;
  trap: string;
  ref: string;
}

const TKP_TEMPLATES: TkpTemplate[] = [
  // 1. Pelayanan Publik
  {
    aspect: 'Pelayanan Publik',
    contextPool: ['loket perizinan usaha', 'meja layanan dukcapil', 'puskesmas kecamatan', 'unit layanan terpadu daerah'],
    situation:
      'seorang warga lanjut usia tampak kebingungan karena dokumen persyaratannya kurang satu lembar, sementara antrean di belakang sudah cukup panjang.',
    keyword: 'Empati + Solusi Tuntas + Jaga Antrean',
    responses: [
      {
        score: 5,
        text: 'Mendampinginya dengan ramah untuk mengecek alternatif dokumen digital/terverifikasi serta mengarahkan jalur prioritas agar warga terbantu tuntas tanpa menghambat antrean utama.',
        rationale: 'Proaktif, solutif, berempati pada kelompok rentan, sekaligus tetap menjaga efisiensi antrean.',
      },
      {
        score: 4,
        text: 'Menjelaskan kekurangan berkas dengan bahasa yang jelas dan sopan, lalu memberinya daftar periksa tertulis untuk dilengkapi esok hari.',
        rationale: 'Sopan dan jelas, namun belum menawarkan solusi pendampingan langsung di hari yang sama.',
      },
      {
        score: 3,
        text: 'Memintanya menunggu di kursi samping sampai seluruh antrean selesai baru memeriksa kekurangannya.',
        rationale: 'Standar namun berisiko membuat lansia menunggu terlalu lama.',
      },
      {
        score: 2,
        text: 'Meminta satpam saja yang menjelaskan daftar kekurangan berkas kepada warga tersebut.',
        rationale: 'Pasif dan mengalihkan tanggung jawab pelayanan inti kepada petugas lain.',
      },
      {
        score: 1,
        text: 'Menolak berkas dengan nada ketus karena menganggap seharusnya warga membaca pengumuman di papan informasi.',
        rationale: 'Emosional, tidak ramah, dan bertentangan dengan standar etika pelayanan publik.',
      },
    ],
    trap: 'Jangan memilih jawaban yang sekadar menyuruh warga pulang bila masih ada cara bantu yang sesuai SOP.',
    ref: 'KepmenPANRB 674/2026 · Aspek Pelayanan Publik',
  },
  {
    aspect: 'Pelayanan Publik',
    contextPool: ['portal pengaduan daring', 'pusat panggilan warga', 'kantor kelurahan', 'loket pembayaran pajak daerah'],
    situation:
      'terjadi gangguan jaringan selama 20 menit saat jam sibuk sehingga beberapa pemohon mulai mengeluhkan lamanya waktu tunggu.',
    keyword: 'Transparansi + Mitigasi Proaktif + Tetap Tenang',
    responses: [
      {
        score: 5,
        text: 'Segera menyampaikan penjelasan transparan beserta estimasi penanganan, membuka pencatatan manual sementara sesuai prosedur kontinjensi, dan berkoordinasi aktif dengan tim teknis.',
        rationale: 'Menenangkan publik dengan komunikasi terbuka sekaligus menghadirkan solusi kontinuitas layanan.',
      },
      {
        score: 4,
        text: 'Meminta maaf kepada pemohon dengan ramah dan rutin memperbarui status perbaikan jaringan setiap beberapa menit.',
        rationale: 'Komunikatif dan baik, namun belum mengaktifkan alur pencatatan sementara.',
      },
      {
        score: 3,
        text: 'Melaporkan kendala ke tim TI lalu menunggu sistem kembali pulih sambil tetap berada di meja layanan.',
        rationale: 'Sesuai prosedur dasar tetapi kurang proaktif meredam keresahan pemohon.',
      },
      {
        score: 2,
        text: 'Meminta pemohon pulang dulu dan mencoba kembali di lain hari tanpa mencatat nomor kontak mereka.',
        rationale: 'Tidak menghadirkan solusi dan menurunkan kepercayaan masyarakat.',
      },
      {
        score: 1,
        text: 'Membalas keluhan dengan emosi dan menyalahkan tim teknis di hadapan masyarakat umum.',
        rationale: 'Tidak profesional serta merusak citra integritas instansi.',
      },
    ],
    trap: 'Skor 5 selalu menggabungkan komunikasi empatik + langkah darurat yang sah secara SOP.',
    ref: 'KepmenPANRB 674/2026 · Aspek Pelayanan Publik',
  },
  // 2. Jejaring Kerja
  {
    aspect: 'Jejaring Kerja',
    contextPool: ['proyek integrasi data lintas dinas', 'panitia kegiatan nasional', 'tim evaluasi anggaran tahunan', 'forum koordinasi desa'],
    situation:
      'dua unit kerja memiliki format laporan yang berbeda sehingga berpotensi menghambat penyusunan dokumen gabungan sebelum tenggat minggu depan.',
    keyword: 'Kolaborasi Lintas Unit + Standar Bersama',
    responses: [
      {
        score: 5,
        text: 'Menginisiasi rapat sinkronisasi singkat dengan kedua unit untuk menyepakati satu templat bersama yang praktis serta berbagi panduan pengisian.',
        rationale: 'Kolaboratif, terbuka, membangun solusi lintas unit secara cepat dan berkelanjutan.',
      },
      {
        score: 4,
        text: 'Menghubungi perwakilan kedua unit untuk meminta kesediaan mereka menyesuaikan format sesuai standar utama instansi.',
        rationale: 'Koordinatif, namun kurang fasilitatif dalam menyusun solusi bersama.',
      },
      {
        score: 3,
        text: 'Menggabungkan sendiri kedua laporan apa adanya sambil melampirkan catatan perbedaan format.',
        rationale: 'Mencari aman sendiri tanpa membangun sinergi jangka panjang antarunit.',
      },
      {
        score: 2,
        text: 'Melaporkan perbedaan tersebut ke pimpinan dan menunggu sampai pimpinan menetapkan aturan baru.',
        rationale: 'Terlalu pasif menunggu instruksi saat solusi koordinasi sederhana bisa segera dilakukan.',
      },
      {
        score: 1,
        text: 'Menyalahkan unit lain yang dianggap tidak disiplin dan menolak memproses bagian mereka.',
        rationale: 'Menghambat kolaborasi dan memecah hubungan kerja lintas tim.',
      },
    ],
    trap: 'Opsi Skor 5 jejaring kerja menonjolkan inisiatif komunikasi dan kesepakatan menang-menang.',
    ref: 'KepmenPANRB 674/2026 · Aspek Jejaring Kerja',
  },
  // 3. Sosial Budaya
  {
    aspect: 'Sosial Budaya',
    contextPool: ['unit layanan di daerah perbatasan', 'kantor cabang luar provinsi', 'tim kerja lintas suku dan generasi', 'penugasan lapangan baru'],
    situation:
      'Anda baru dipindahkan ke daerah dengan adat istiadat dan gaya komunikasi yang sangat berbeda dari tempat asal Anda, sehingga sempat terjadi salah paham kecil dengan warga lokal.',
    keyword: 'Adaptif + Hormati Kearifan Lokal + Dialog',
    responses: [
      {
        score: 5,
        text: 'Mengklarifikasi kesalahpahaman dengan rendah hati, mempelajari norma serta tata krama setempat dari rekan lokal, dan menyesuaikan gaya komunikasi secara tulus.',
        rationale: 'Menunjukkan kecerdasan budaya, kerendahan hati, dan kemampuan adaptasi tinggi.',
      },
      {
        score: 4,
        text: 'Meminta maaf secara sopan atas kesalahpahaman dan tetap berusaha berkomunikasi secara netral serta formal.',
        rationale: 'Baik dan sopan, namun belum aktif mempelajari kearifan lokal untuk mencegah kejadian berulang.',
      },
      {
        score: 3,
        text: 'Tetap menjalankan tugas sesuai SOP kantor sambil menjaga jarak aman agar tidak memicu salah paham baru.',
        rationale: 'Aman namun membatasi kedekatan dengan lingkungan kerja dan masyarakat.',
      },
      {
        score: 2,
        text: 'Mengajukan keluhan kepada atasan mengenai sulitnya memahami kebiasaan warga setempat.',
        rationale: 'Cenderung mengeluh alih-alih beradaptasi dengan keberagaman.',
      },
      {
        score: 1,
        text: 'Meminta warga menyesuaikan diri dengan gaya komunikasi Anda karena merasa cara Anda paling modern.',
        rationale: 'Egosentris dan tidak menghargai keberagaman sosial budaya Nusantara.',
      },
    ],
    trap: 'Hindari jawaban yang bersikap eksklusif atau menjaga jarak dari rekan/warga berbeda budaya.',
    ref: 'KepmenPANRB 674/2026 · Aspek Sosial Budaya',
  },
  // 4. Adaptasi terhadap Perkembangan TIK (NEW 2026 emphasis)
  {
    aspect: 'Adaptasi terhadap Perkembangan TIK',
    contextPool: ['sistem arsip elektronik terpadu', 'aplikasi presensi dan kinerja baru', 'platform kolaborasi daring instansi', 'dashboard pelayanan berbasis data'],
    situation:
      'instansi baru saja meluncurkan aplikasi kerja berbasis cloud dengan fitur keamanan autentikasi ganda, sementara banyak rekan senior masih ragu menggunakannya karena terbiasa cara manual.',
    keyword: 'Belajar Cepat + Berbagi Literasi + Keamanan Data',
    responses: [
      {
        score: 5,
        text: 'Mempelajari panduan sistem beserta praktik keamanan datanya terlebih dahulu, menerapkannya dalam pekerjaan harian, lalu menyusun panduan ringkas dan mendampingi rekan senior secara bertahap.',
        rationale: 'Menggabungkan penguasaan teknologi, keamanan siber, dan transfer pengetahuan bagi tim.',
      },
      {
        score: 4,
        text: 'Segera mempelajari dan memakai aplikasi baru tersebut agar pekerjaan pribadi menjadi lebih cepat dan rapi.',
        rationale: 'Adaptif secara individu, namun belum mengajak dan membantu rekan tim.',
      },
      {
        score: 3,
        text: 'Mengikuti pelatihan resmi yang dijadwalkan kantor dan memakai aplikasi baru hanya untuk tugas wajib.',
        rationale: 'Standar kepatuhan namun belum menunjukkan antusiasme pemanfaatan optimal.',
      },
      {
        score: 2,
        text: 'Menunggu beberapa bulan hingga semua rekan senior terbiasa agar tidak merasa berbeda sendiri.',
        rationale: 'Menunda adopsi teknologi dan menghambat transformasi digital instansi.',
      },
      {
        score: 1,
        text: 'Menolak memakai aplikasi baru dan tetap menyimpan dokumen resmi hanya di perangkat pribadi tanpa autentikasi.',
        rationale: 'Melawan perubahan sekaligus menimbulkan risiko kebocoran data instansi.',
      },
    ],
    trap: 'Pada aspek TIK 2026, Skor 5 hampir selalu mencakup 3 unsur: cepat adopsi + bantu rekan + jaga keamanan data.',
    ref: 'KepmenPANRB 674/2026 · Adaptasi TIK',
  },
  {
    aspect: 'Adaptasi terhadap Perkembangan TIK',
    contextPool: ['grup koordinasi proyek', 'email dinas resmi', 'sistem pelaporan anggaran', 'server dokumen internal'],
    situation:
      'Anda menerima pesan surel mencurigakan yang mengatasnamakan pimpinan dan meminta seluruh staf mengklik tautan untuk memperbarui kata sandi dalam waktu 1 jam.',
    keyword: 'Verifikasi Resmi + Lindungi Data + Laporkan TI',
    responses: [
      {
        score: 5,
        text: 'Tidak mengklik tautan tersebut, melakukan verifikasi langsung ke kanal resmi pimpinan/tim keamanan TI, serta segera mengingatkan rekan tim agar waspada terhadap potensi phising.',
        rationale: 'Tangkas menjaga keamanan siber instansi sekaligus melindungi seluruh rekan kerja.',
      },
      {
        score: 4,
        text: 'Mengabaikan tautan mencurigakan tersebut dan meneruskan tangkapan layarnya kepada tim TI untuk diperiksa.',
        rationale: 'Aman dan tepat melapor, meski belum mengingatkan rekan tim yang mungkin menerima pesan serupa.',
      },
      {
        score: 3,
        text: 'Langsung menghapus surel tersebut tanpa membukanya lebih lanjut.',
        rationale: 'Cukup aman bagi diri sendiri tetapi tidak mencegah rekan lain menjadi korban.',
      },
      {
        score: 2,
        text: 'Menanyakan ke grup tidak resmi apakah ada teman yang sudah mencoba mengklik tautan tersebut.',
        rationale: 'Berisiko memicu kepanikan atau mendorong orang lain ikut membuka tautan berbahaya.',
      },
      {
        score: 1,
        text: 'Segera membuka tautan dan memasukkan kata sandi dinas karena khawatir mendapat teguran pimpinan.',
        rationale: 'Melanggar prinsip dasar keamanan informasi dan berisiko kebocoran data.',
      },
    ],
    trap: 'Di dunia kerja digital, keamanan data selalu lebih tinggi dari sekadar kecepatan membalas pesan.',
    ref: 'KepmenPANRB 674/2026 · Keamanan & Adaptasi TIK',
  },
  // 5. Profesionalisme
  {
    aspect: 'Profesionalisme',
    contextPool: ['penyusunan laporan keuangan triwulan', 'verifikasi data penerima bantuan', 'penyelesaian kajian kebijakan strategis', 'persiapan audit eksternal'],
    situation:
      'tenggat penyelesaian tugas tinggal dua hari ketika Anda menemukan ketidaksesuaian angka kecil pada data sumber yang jika dibiarkan bisa memengaruhi ketepatan kesimpulan.',
    keyword: 'Akurat + Bertanggung Jawab + Komunikasi Solusi',
    responses: [
      {
        score: 5,
        text: 'Menyusun skala prioritas kerja untuk segera menelusuri dan mengoreksi sumber data bersama pihak terkait, lalu menginformasikan progresnya secara jujur kepada atasan sehingga laporan tepat waktu dan akurat.',
        rationale: 'Menjaga mutu/integritas data sekaligus komitmen tenggat dengan komunikasi profesional.',
      },
      {
        score: 4,
        text: 'Memperbaiki angka tersebut semampunya sendiri dan menyelesaikan laporan tepat pada tenggat yang ditetapkan.',
        rationale: 'Bertanggung jawab, namun kurang melakukan verifikasi silang ke sumber data dan laporan ke atasan.',
      },
      {
        score: 3,
        text: 'Mengirimkan laporan sesuai tenggat namun menyisipkan catatan kaki bahwa angka masih perlu ditinjau ulang.',
        rationale: 'Jujur namun menunda penyelesaian kualitas inti pekerjaan.',
      },
      {
        score: 2,
        text: 'Meminta perpanjangan waktu yang cukup lama tanpa terlebih dahulu menelusuri akar ketidaksesuaian data.',
        rationale: 'Kurang gigih dan membebani jadwal kerja unit.',
      },
      {
        score: 1,
        text: 'Membiarkan angka tersebut apa adanya karena menganggap selisihnya kecil dan belum tentu diperiksa.',
        rationale: 'Mengabaikan etika profesionalisme dan akuntabilitas publik.',
      },
    ],
    trap: 'Jangan pernah mengorbankan akurasi data atau memalsukan progres demi sekadar terlihat cepat.',
    ref: 'KepmenPANRB 674/2026 · Aspek Profesionalisme',
  },
  // 6. Anti-Radikalisme
  {
    aspect: 'Anti-Radikalisme',
    contextPool: ['grup diskusi alumni kantor', 'ruang istirahat pegawai', 'kegiatan sosial masyarakat', 'forum komunitas daring'],
    situation:
      'seorang kenalan aktif menyebarkan narasi yang mengajak menolak konstitusi negara dan merendahkan kelompok masyarakat berdasarkan identitas suku serta agama.',
    keyword: 'Tegas Konstitusional + Klarifikasi Fakta + Kanal Resmi',
    responses: [
      {
        score: 5,
        text: 'Menolak tegas ajakan tersebut dengan tetap tenang dan santun berdasarkan nilai Pancasila serta hukum, mengajak dialog berbasis fakta kepada anggota grup agar tidak terprovokasi, dan melaporkannya melalui kanal resmi bila terindikasi pelanggaran serius.',
        rationale: 'Berani, konstitusional, tenang, edukatif, dan taat prosedur hukum negara.',
      },
      {
        score: 4,
        text: 'Mengingatkan secara sopan bahwa konten tersebut tidak sesuai dengan nilai persatuan bangsa dan memilih tidak ikut menyebarkannya.',
        rationale: 'Sikap penolakan tepat, meski belum memanfaatkan jalur pelaporan resmi untuk mencegah dampak lebih luas.',
      },
      {
        score: 3,
        text: 'Segera keluar dari grup tanpa memberikan tanggapan maupun klarifikasi apa pun.',
        rationale: 'Menghindari paparan pribadi namun membiarkan anggota lain tetap berisiko terpengaruh.',
      },
      {
        score: 2,
        text: 'Mendiamkan pesan tersebut karena khawatir terjadi perdebatan yang merusak pertemanan.',
        rationale: 'Pasif terhadap potensi ancaman intoleransi dan radikalisme.',
      },
      {
        score: 1,
        text: 'Ikut meneruskan pesan tersebut ke grup lain agar semakin banyak orang yang berdiskusi panas.',
        rationale: 'Memperluas penyebaran narasi intoleran/radikal dan melanggar nilai ASN.',
      },
    ],
    trap: 'Respon Skor 5 anti-radikalisme harus tegas menolak paham tersebut tetapi tetap tenang, faktual, dan lewat jalur resmi (bukan kekerasan).',
    ref: 'KepmenPANRB 674/2026 · Aspek Anti-Radikalisme',
  },
];

export function generateTkpQuestions(
  count: number,
  curriculum: Curriculum,
  seed: number = 202603,
  aspectFilter?: string
): QuestionItem[] {
  const rng = mulberry32(seed);
  const results: QuestionItem[] = [];
  const usedHashes = new Set<string>();

  const actors = ['Anda', 'Raka', 'Dina', 'Bima', 'Nadia', 'Sinta', 'Fajar'];
  const prefixes2026 = [
    'Dalam pelaksanaan tugas sebagai ASN di era pelayanan digital,',
    'Sebagai pegawai yang menjunjung tinggi nilai BerAKHLAK,',
    'Di tengah situasi kerja dinamis saat ini,',
  ];
  const prefixes2024 = [
    'Sebagai pelayan masyarakat di instansi pemerintah,',
    'Saat Anda menjalankan tugas operasional harian,',
    'Ketika menghadapi situasi berikut di lingkungan kerja,',
  ];
  const prefixes = curriculum === 'SKD_2026' ? prefixes2026 : prefixes2024;

  const filteredTemplates = aspectFilter
    ? TKP_TEMPLATES.filter((t) => t.aspect.toLowerCase().includes(aspectFilter.toLowerCase()))
    : TKP_TEMPLATES;
  const activePool = filteredTemplates.length > 0 ? filteredTemplates : TKP_TEMPLATES;

  let attempts = 0;
  while (results.length < count && attempts < count * 12) {
    attempts++;
    const tpl = activePool[attempts % activePool.length];
    const ctx = pickOne(rng, tpl.contextPool);
    const prefix = pickOne(rng, prefixes);
    const actor = attempts % 3 === 0 ? 'Anda' : pickOne(rng, actors);
    const stem = `${prefix} di ${ctx}, ${tpl.situation.replace(/Anda/g, actor)} Bagaimana sikap terbaik yang akan Anda ambil?`;

    // Deterministic shuffle so Score 5 lands evenly across A-E
    const shuffledResp = shuffleDeterministic(rng, tpl.responses);
    const weights = {} as Record<OptionLetter, number>;
    let correctLetter: OptionLetter = 'A';
    const options = shuffledResp.map((r, i) => {
      const letter = OPTION_LETTERS[i];
      weights[letter] = r.score;
      if (r.score === 5) correctLetter = letter;
      return {
        letter,
        text: r.text,
        score: r.score,
        rationale: r.rationale,
      };
    });

    const sumWeights = OPTION_LETTERS.reduce((acc, l) => acc + weights[l], 0);
    if (sumWeights !== 15) continue;

    const hash = computeContentHash(['TKP', tpl.aspect, ctx, prefix, actor, tpl.situation.slice(0, 30)]);
    if (usedHashes.has(hash)) continue;
    usedHashes.add(hash);

    results.push({
      id: `tkp-${curriculum}-${results.length + 1}`,
      content_hash: hash,
      curriculum: 'BOTH',
      category: 'TKP',
      subtopic: `TKP · ${tpl.aspect}`,
      difficulty: tpl.aspect === 'Anti-Radikalisme' || tpl.aspect === 'Adaptasi terhadap Perkembangan TIK' ? 'HOTS' : 'SEDANG',
      stem,
      options,
      correct_letter: correctLetter,
      tkp_weights: weights,
      explanation: `Pada aspek ${tpl.aspect}, opsi ${correctLetter} mendapat bobot 5 karena paling proaktif, solutif, berintegritas, dan taat prosedur.`,
      fast_formula: `Cari opsi dengan kata kunci Skor 5: "${tpl.keyword}".`,
      trap_warning: tpl.trap,
      keyword_anchor: tpl.keyword,
      source_ref: tpl.ref,
      engine_source: 'TKP_ENGINE',
    });
  }

  return results;
}
