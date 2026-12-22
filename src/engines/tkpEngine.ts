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
      'seorang warga lanjut usia tampak kebingungan karena dokumen persyaratannya kurang satu lembar yang tertinggal di rumah. Sementara itu, antrean pemohon di belakang sudah cukup panjang dan jam layanan sore hampir berakhir. Warga tersebut berharap berkasnya tetap bisa diproses hari ini karena jarak rumahnya cukup jauh dari kantor layanan.',
    keyword: 'Empati + Solusi Tuntas + Jaga Antrean',
    responses: [
      {
        score: 5,
        text: 'Mendampinginya dengan ramah untuk mengecek alternatif dokumen digital terverifikasi melalui aplikasi resmi serta mengarahkan jalur prioritas agar urusannya terbantu tuntas tanpa menghambat kelancaran antrean utama.',
        rationale: 'Proaktif, solutif, berempati pada kelompok rentan, sekaligus tetap menjaga ketertiban dan efisiensi antrean.',
      },
      {
        score: 4,
        text: 'Menjelaskan kekurangan berkas dengan bahasa yang lembut dan sopan, lalu memberinya daftar periksa tertulis beserta jadwal jalur cepat agar prosesnya menjadi lebih mudah ketika kembali esok hari.',
        rationale: 'Sopan, empatik, dan terstruktur, namun belum mengupayakan alternatif verifikasi langsung di hari yang sama.',
      },
      {
        score: 3,
        text: 'Mempersilakan warga tersebut duduk di kursi tunggu yang nyaman terlebih dahulu sampai seluruh antrean selesai, kemudian memeriksa kembali kelengkapan berkas serta opsi solusinya secara menyeluruh.',
        rationale: 'Menjaga kelancaran antrean namun berpotensi membuat warga lanjut usia menunggu terlalu lama.',
      },
      {
        score: 2,
        text: 'Mengarahkan warga tersebut kepada petugas informasi di lobi depan agar memperoleh penjelasan ulang mengenai daftar persyaratan serta mengisi formulir jadwal kunjungan berikutnya secara tertib.',
        rationale: 'Tetap santun, tetapi mengalihkan penanganan utama ke petugas lain padahal bisa diselesaikan di loket.',
      },
      {
        score: 1,
        text: 'Menyampaikan secara sopan bahwa sesuai ketentuan tertulis loket hanya dapat memproses berkas yang sudah lengkap sehingga warga dipersilakan melengkapinya terlebih dahulu sebelum mendaftar ulang.',
        rationale: 'Sesuai aturan dasar, tetapi paling kurang fleksibel dan minim inisiatif mencari solusi bagi warga rentan.',
      },
    ],
    trap: 'Kelima opsi tampak sopan. Pilih yang paling proaktif mencari solusi sah sesuai SOP tanpa mengabaikan antrean.',
    ref: 'KepmenPANRB 674/2026 · Aspek Pelayanan Publik',
  },
  {
    aspect: 'Pelayanan Publik',
    contextPool: ['portal pengaduan daring', 'pusat panggilan warga', 'kantor kelurahan', 'loket pembayaran pajak daerah'],
    situation:
      'terjadi gangguan jaringan pusat selama lebih dari 20 menit tepat pada jam layanan paling padat. Sejumlah pemohon mulai mempertanyakan kepastian waktu tunggu karena sebagian besar memiliki jadwal kerja yang harus segera dilanjutkan. Rekan di meja sebelah tampak sibuk menenangkan warga sambil menunggu pembaruan dari tim teknis.',
    keyword: 'Transparansi + Mitigasi Proaktif + Tetap Tenang',
    responses: [
      {
        score: 5,
        text: 'Segera menyampaikan penjelasan transparan beserta estimasi penanganan, membuka pencatatan manual sementara sesuai prosedur kontinjensi agar warga tetap terlayani, serta aktif berkoordinasi dengan tim teknis.',
        rationale: 'Menenangkan publik dengan keterbukaan informasi sekaligus menjamin keberlanjutan layanan melalui SOP darurat.',
      },
      {
        score: 4,
        text: 'Menyampaikan permohonan maaf dengan ramah kepada seluruh pemohon serta memberikan pembaruan berkala setiap beberapa menit mengenai perkembangan perbaikan jaringan hingga sistem kembali beroperasi normal.',
        rationale: 'Komunikatif dan meredam keresahan, namun belum mengaktifkan pencatatan sementara untuk mempercepat layanan.',
      },
      {
        score: 3,
        text: 'Mengirimkan laporan kendala resmi ke meja bantuan TI lalu menyiapkan berkas pemohon agar langsung dapat diinput berurutan segera setelah koneksi jaringan kembali pulih sepenuhnya.',
        rationale: 'Tertib secara administrasi, tetapi kurang memberikan kepastian komunikasi langsung kepada warga yang menunggu.',
      },
      {
        score: 2,
        text: 'Menginformasikan secara sopan bahwa sistem sedang mengalami pemeliharaan sehingga warga yang memiliki agenda mendesak dapat menghubungi layanan telepon kantor pada sesi siang untuk kepastian jadwal.',
        rationale: 'Berusaha membantu secara sopan, tetapi belum menawarkan solusi pencatatan di tempat.',
      },
      {
        score: 1,
        text: 'Menjelaskan kepada pemohon bahwa layanan elektronik berada di bawah pengelolaan server pusat sehingga petugas loket akan melanjutkan pemrosesan antrean setelah pemberitahuan pemulihan resmi diterima.',
        rationale: 'Bahasa sopan, namun terlalu pasif dan kurang mencerminkan tanggung jawab proaktif pelayan publik.',
      },
    ],
    trap: 'Skor 5 selalu menggabungkan komunikasi empatik + langkah kontinjensi sah sesuai SOP.',
    ref: 'KepmenPANRB 674/2026 · Aspek Pelayanan Publik',
  },
  // 2. Jejaring Kerja
  {
    aspect: 'Jejaring Kerja',
    contextPool: ['proyek integrasi data lintas dinas', 'panitia kegiatan nasional', 'tim evaluasi anggaran tahunan', 'forum koordinasi desa'],
    situation:
      'dua unit kerja mengirimkan data kinerja dengan format tabel dan indikator penamaan yang berbeda. Perbedaan ini berpotensi menghambat penyusunan laporan gabungan pimpinan yang tenggatnya jatuh pada pekan depan. Selama ini kedua unit tersebut terbiasa bekerja dengan sistem pelaporan internal masing-masing sehingga merasa format mereka sudah paling akurat.',
    keyword: 'Kolaborasi Lintas Unit + Standar Bersama',
    responses: [
      {
        score: 5,
        text: 'Menginisiasi rapat sinkronisasi singkat bersama perwakilan kedua unit untuk menyepakati satu templat bersama yang praktis, memetakan kesetaraan indikator, serta membagikan panduan pengisian terpadu.',
        rationale: 'Kolaboratif, terbuka, membangun solusi lintas unit secara cepat, setara, dan berkelanjutan.',
      },
      {
        score: 4,
        text: 'Menghubungi koordinator masing-masing unit dengan ramah untuk menjelaskan dampak perbedaan format serta mengusulkan penyesuaian berdasarkan standar pelaporan utama instansi menjelang tenggat waktu.',
        rationale: 'Koordinatif dan persuasif, namun belum memfasilitasi penyusunan kesepakatan bersama secara langsung.',
      },
      {
        score: 3,
        text: 'Menyelaraskan sendiri kedua berkas laporan semaksimal mungkin dengan menambahkan catatan keterangan teknis mengenai perbedaan penamaan indikator agar dokumen gabungan tetap selesai tepat waktu.',
        rationale: 'Bertanggung jawab menyelesaikan tenggat, tetapi melewatkan peluang membangun sinergi jangka panjang antarunit.',
      },
      {
        score: 2,
        text: 'Menyusun ringkasan perbedaan format secara objektif untuk disampaikan kepada pimpinan agar nantinya dapat diterbitkan nota dinas penyeragaman yang menjadi acuan resmi bagi seluruh unit.',
        rationale: 'Tertib secara hierarki, namun agak lambat untuk kebutuhan koordinasi praktis yang bisa langsung dijembatani.',
      },
      {
        score: 1,
        text: 'Meminta kedua unit meninjau kembali kesesuaian format masing-masing terhadap surat permintaan awal, lalu memproses penggabungan setelah dokumen revisi diterima kembali secara seragam.',
        rationale: 'Prosedural tetapi terlalu kaku dan kurang membangun semangat kerja sama lintas unit.',
      },
    ],
    trap: 'Opsi Skor 5 jejaring kerja menonjolkan inisiatif dialog setara dan kesepakatan bersama.',
    ref: 'KepmenPANRB 674/2026 · Aspek Jejaring Kerja',
  },
  // 3. Sosial Budaya
  {
    aspect: 'Sosial Budaya',
    contextPool: ['unit layanan di daerah perbatasan', 'kantor cabang luar provinsi', 'tim kerja lintas suku dan generasi', 'penugasan lapangan baru'],
    situation:
      'Anda baru saja menerima penempatan kerja di daerah dengan adat istiadat, intonasi bicara, serta norma sosial yang cukup berbeda dari daerah asal Anda. Dalam sebuah diskusi awal dengan tokoh warga setempat, terjadi kesalahpahaman kecil akibat perbedaan kebiasaan berkomunikasi. Meski diskusi tetap berlangsung kondusif, Anda menyadari pentingnya membangun kepercayaan sejak dini agar program layanan berjalan lancar.',
    keyword: 'Adaptif + Hormati Kearifan Lokal + Dialog',
    responses: [
      {
        score: 5,
        text: 'Mengklarifikasi kesalahpahaman tersebut dengan rendah hati, meluangkan waktu mempelajari tata krama dan kearifan lokal dari rekan setempat, serta menyesuaikan gaya komunikasi secara tulus dan menghormati.',
        rationale: 'Menunjukkan kecerdasan budaya, kerendahan hati, dan kemampuan adaptasi yang sangat tinggi.',
      },
      {
        score: 4,
        text: 'Menyampaikan permohonan maaf dengan santun atas perbedaan cara penyampaian tadi, kemudian melanjutkan komunikasi secara terbuka sambil memperhatikan respons warga dalam setiap pertemuan berikutnya.',
        rationale: 'Sopan dan peka, namun belum proaktif meminta masukan serta mempelajari budaya setempat lebih dalam.',
      },
      {
        score: 3,
        text: 'Tetap mengedepankan bahasa Indonesia baku yang formal dan netral selama melayani warga agar pesan tersampaikan jelas serta meminimalkan potensi perbedaan tafsir di kemudian hari.',
        rationale: 'Aman dan profesional, tetapi kurang membangun kehangatan hubungan sosial dengan masyarakat lokal.',
      },
      {
        score: 2,
        text: 'Meminta bantuan rekan kerja yang berasal dari daerah tersebut untuk mendampingi penyampaian informasi pada agenda pertemuan besar sambil menyesuaikan diri secara bertahap.',
        rationale: 'Bijak dalam jangka pendek, namun terlalu bergantung pada perantara daripada membangun adaptasi langsung.',
      },
      {
        score: 1,
        text: 'Menjalankan seluruh tahapan program berdasarkan panduan komunikasi standar dari kantor pusat agar penyampaian materi di semua wilayah tetap seragam dan mudah dievaluasi secara administratif.',
        rationale: 'Menjaga konsistensi pusat, tetapi paling kurang peka terhadap konteks keberagaman budaya lokal.',
      },
    ],
    trap: 'Pilih jawaban yang aktif belajar dan beradaptasi dengan budaya lokal, bukan sekadar menjaga jarak formal.',
    ref: 'KepmenPANRB 674/2026 · Aspek Sosial Budaya',
  },
  // 4. Adaptasi terhadap Perkembangan TIK (SKD 2026 emphasis)
  {
    aspect: 'Adaptasi terhadap Perkembangan TIK',
    contextPool: ['sistem arsip elektronik terpadu', 'aplikasi presensi dan kinerja baru', 'platform kolaborasi daring instansi', 'dasbor pelayanan berbasis data'],
    situation:
      'instansi Anda baru saja meluncurkan sistem kerja digital terpadu yang dilengkapi fitur keamanan autentikasi ganda untuk melindungi arsip publik. Masa peralihan ditetapkan selama satu bulan, namun sebagian rekan kerja senior masih merasa canggung karena terbiasa dengan alur manual sebelumnya. Di sisi lain, target percepatan digitalisasi triwulan ini harus tetap tercapai tanpa mengorbankan keamanan dokumen.',
    keyword: 'Belajar Cepat + Berbagi Literasi + Keamanan Data',
    responses: [
      {
        score: 5,
        text: 'Mempelajari panduan sistem beserta prosedur keamanan datanya secara menyeluruh, menerapkannya dalam pekerjaan harian, lalu menyusun panduan ringkas dan mendampingi rekan senior secara bertahap.',
        rationale: 'Memadukan penguasaan teknologi baru, kepedulian keamanan informasi, dan semangat berbagi pengetahuan bagi tim.',
      },
      {
        score: 4,
        text: 'Segera mempelajari dan mempraktikkan seluruh fitur aplikasi baru tersebut pada pekerjaan pribadi sehingga efisiensi dan ketertiban arsip di meja kerja Anda meningkat sesuai target instansi.',
        rationale: 'Cepat beradaptasi secara individu, namun belum berinisiatif mendampingi rekan yang membutuhkan bantuan.',
      },
      {
        score: 3,
        text: 'Mengikuti seluruh sesi sosialisasi resmi yang dijadwalkan pengelola TI dan mulai menggunakan aplikasi baru untuk setiap penugasan yang telah diwajibkan secara bertahap.',
        rationale: 'Menunjukkan kepatuhan yang baik terhadap aturan kantor, meski belum proaktif mengoptimalkan fitur secara mandiri.',
      },
      {
        score: 2,
        text: 'Menyampaikan masukan kepada koordinator tim agar masa pendampingan sistem manual dan digital diperpanjang sementara waktu sehingga seluruh pegawai dapat menyesuaikan diri tanpa tergesa-gesa.',
        rationale: 'Berempati pada rekan senior, tetapi cenderung memperlambat laju transformasi digital yang sudah direncanakan.',
      },
      {
        score: 1,
        text: 'Tetap mengelola salinan cadangan kerja menggunakan format dokumen sebelumnya sambil mempelajari modul aplikasi baru di sela waktu luang agar alur tugas harian tidak sempat terhenti.',
        rationale: 'Bermaksud menjaga kontinuitas, namun paling berisiko menimbulkan duplikasi data di luar sistem aman instansi.',
      },
    ],
    trap: 'Pada aspek TIK 2026, Skor 5 memadukan 3 unsur: cepat adopsi + bantu rekan + jaga keamanan data.',
    ref: 'KepmenPANRB 674/2026 · Adaptasi TIK',
  },
  {
    aspect: 'Adaptasi terhadap Perkembangan TIK',
    contextPool: ['grup koordinasi proyek', 'surel dinas resmi', 'sistem pelaporan anggaran', 'server dokumen internal'],
    situation:
      'pada pagi yang sibuk Anda menerima sebuah pesan surel yang tampilannya sangat menyerupai pemberitahuan resmi pimpinan. Pesan tersebut meminta seluruh pegawai segera membuka tautan eksternal untuk memperbarui kata sandi akun kerja dalam waktu satu jam. Beberapa rekan tampak mempertimbangkan untuk segera menindaklanjutinya karena khawatir akses laporan harian akan terkunci.',
    keyword: 'Verifikasi Resmi + Lindungi Data + Laporkan TI',
    responses: [
      {
        score: 5,
        text: 'Tidak membuka tautan tersebut, segera melakukan verifikasi melalui kanal resmi pimpinan atau tim keamanan informasi, serta mengingatkan rekan tim secara tenang agar mewaspadai potensi pencurian data.',
        rationale: 'Tangkas menjaga keamanan siber instansi sekaligus melindungi rekan kerja dari risiko kebocoran kredensial.',
      },
      {
        score: 4,
        text: 'Menunda tindakan pada tautan tersebut dan segera meneruskan tangkapan layar beserta alamat pengirim kepada tim dukungan TI untuk dilakukan pemeriksaan keamanan resmi lebih lanjut.',
        rationale: 'Tepat dalam prosedur pelaporan keamanan, meski belum mengedukasi rekan sekitar agar tetap waspada.',
      },
      {
        score: 3,
        text: 'Memilih mengabaikan dan menghapus pesan tersebut dari kotak masuk sambil tetap menggunakan prosedur pergantian kata sandi berkala langsung melalui portal resmi internal kantor.',
        rationale: 'Aman bagi akun pribadi, tetapi tidak membantu tim mendeteksi maupun mencegah potensi ancaman serupa.',
      },
      {
        score: 2,
        text: 'Menanyakan terlebih dahulu kepada rekan senior di ruang kerja mengenai kebenaran jadwal pembaruan kata sandi sebelum memutuskan langkah lanjutan terhadap pesan yang diterima.',
        rationale: 'Berusaha hati-hati, namun sumber verifikasi sebaiknya langsung ke tim keamanan TI atau kanal resmi.',
      },
      {
        score: 1,
        text: 'Mengecek alamat tautan secara sepintas lalu menunggu hingga ada pengumuman tertulis di papan informasi atau grup pimpinan sebelum mengambil tindakan apa pun terkait surel tersebut.',
        rationale: 'Terlalu pasif menghadapi insiden keamanan informasi yang membutuhkan pelaporan segera.',
      },
    ],
    trap: 'Di ruang kerja digital, verifikasi ke kanal resmi TI selalu lebih utama daripada menebak atau menunggu.',
    ref: 'KepmenPANRB 674/2026 · Keamanan & Adaptasi TIK',
  },
  // 5. Profesionalisme
  {
    aspect: 'Profesionalisme',
    contextPool: ['penyusunan laporan keuangan triwulan', 'verifikasi data penerima bantuan', 'penyelesaian kajian kebijakan strategis', 'persiapan audit eksternal'],
    situation:
      'tenggat penyerahan laporan strategis unit tinggal dua hari kerja dan hampir seluruh bagian sudah rampung. Namun, saat melakukan pemeriksaan akhir, Anda menemukan ketidaksesuaian angka kecil pada salah satu data sumber dari minggu lalu. Jika dibiarkan, selisih tersebut berpotensi memengaruhi ketepatan kesimpulan pada dokumen yang akan dipaparkan pimpinan.',
    keyword: 'Akurat + Bertanggung Jawab + Komunikasi Solusi',
    responses: [
      {
        score: 5,
        text: 'Menyusun skala prioritas kerja untuk segera menelusuri dan mengoreksi sumber data bersama pihak terkait, lalu menginformasikan progresnya secara jujur kepada atasan sehingga laporan selesai akurat dan tepat waktu.',
        rationale: 'Menjaga mutu serta integritas data sekaligus menjaga komitmen tenggat dengan komunikasi yang transparan.',
      },
      {
        score: 4,
        text: 'Memfokuskan waktu kerja tambahan untuk menghitung ulang serta memperbaiki angka tersebut secara mandiri agar laporan utama tetap dapat diserahkan tepat pada tenggat yang ditetapkan.',
        rationale: 'Berdedikasi dan akurat, namun belum melakukan verifikasi silang ke sumber data serta pembaruan ke pimpinan.',
      },
      {
        score: 3,
        text: 'Tetap menyampaikan laporan sesuai jadwal tenggat namun melampirkan catatan penjelasan rinci mengenai temuan selisih angka tersebut agar dapat ditindaklanjuti dalam tahap tinjauan berikutnya.',
        rationale: 'Jujur terhadap temuan, tetapi menunda penyelesaian perbaikan kualitas inti sebelum laporan digunakan.',
      },
      {
        score: 2,
        text: 'Mengajukan permohonan penyesuaian tenggat waktu satu hari kerja kepada pimpinan untuk memastikan proses pengecekan ulang terhadap seluruh tabel laporan berjalan tanpa tekanan.',
        rationale: 'Mengutamakan kehati-hatian, namun belum mengupayakan penyelesaian cepat melalui prioritas dan kolaborasi.',
      },
      {
        score: 1,
        text: 'Menjaga konsistensi laporan dengan data sumber yang telah disetujui sebelumnya serta menyimpan catatan selisih kecil tersebut untuk disampaikan sebagai bahan perbaikan pada siklus evaluasi triwulan depan.',
        rationale: 'Sopan dan terarsip, namun menunda koreksi akurasi yang seharusnya dituntaskan sebelum paparan resmi.',
      },
    ],
    trap: 'Profesionalisme ASN menuntut ketepatan waktu sekaligus ketelitian dan kejujuran data.',
    ref: 'KepmenPANRB 674/2026 · Aspek Profesionalisme',
  },
  // 6. Anti-Radikalisme
  {
    aspect: 'Anti-Radikalisme',
    contextPool: ['grup diskusi alumni kantor', 'ruang istirahat pegawai', 'kegiatan sosial masyarakat', 'forum komunitas daring'],
    situation:
      'dalam sebuah forum diskusi yang juga diikuti beberapa pegawai muda, seorang anggota membagikan narasi yang secara halus mengajak menolak prinsip konstitusi dan memandang rendah kelompok masyarakat berbeda latar belakang. Pesan tersebut dibungkus dengan kutipan yang terdengar meyakinkan sehingga beberapa peserta mulai ikut mempertanyakan netralitas negara. Situasi ini memerlukan respons yang tegas namun tetap bijaksana agar suasana diskusi tidak memanas.',
    keyword: 'Tegas Konstitusional + Klarifikasi Fakta + Kanal Resmi',
    responses: [
      {
        score: 5,
        text: 'Menyatakan ketidaksetujuan secara tegas dan santun berlandaskan nilai Pancasila serta hukum yang berlaku, meluruskan informasi melalui fakta objektif agar anggota lain tidak terpengaruh, dan melaporkannya lewat kanal resmi bila terindikasi pelanggaran serius.',
        rationale: 'Berani, konstitusional, tenang, edukatif, sekaligus taat mekanisme pelaporan resmi negara.',
      },
      {
        score: 4,
        text: 'Menanggapi secara sopan bahwa konten tersebut kurang selaras dengan semangat persatuan dan nilai kebangsaan ASN, lalu mengimbau peserta forum agar lebih cermat menyaring informasi yang dibagikan.',
        rationale: 'Sikap penolakan tepat dan menyejukkan, meski belum menempuh pelaporan ke kanal pengawasan resmi.',
      },
      {
        score: 3,
        text: 'Menghubungi moderator forum secara pribadi untuk menyarankan agar diskusi segera dikembalikan ke topik utama yang relevan dengan kegiatan serta menghentikan penyebaran tautan yang tidak terverifikasi.',
        rationale: 'Menjaga suasana kondusif, tetapi kurang memberikan klarifikasi edukatif yang terbuka kepada anggota lain.',
      },
      {
        score: 2,
        text: 'Memilih tidak memperpanjang percakapan di dalam grup dan secara bertahap mengajak rekan terdekat berdiskusi secara personal mengenai pentingnya menjaga toleransi dan wawasan kebangsaan.',
        rationale: 'Berupaya menjaga keharmonisan, namun belum menunjukkan ketegasan langsung terhadap narasi berisiko.',
      },
      {
        score: 1,
        text: 'Memilih meninggalkan forum diskusi tersebut dengan alasan ingin menjaga kenyamanan serta fokus pada tugas pekerjaan utama, sembari berharap peserta lain dapat menyikapi informasi secara dewasa.',
        rationale: 'Tidak memicu konflik, namun terlalu pasif dan membiarkan ruang publik berisiko terus terpapar paham intoleran.',
      },
    ],
    trap: 'Respon Skor 5 anti-radikalisme harus tegas konstitusional, santun, berbasis fakta, dan melalui jalur resmi.',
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
    'Di tengah dinamika layanan publik saat ini,',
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
