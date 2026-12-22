export interface UudArticleFact {
  pasal: string;
  ayat?: string;
  topic: string;
  summary: string;
  keyword: string;
  institution?: string;
  amendment: string;
  wrongDistractors: string[];
}

export interface InstitutionFact {
  name: string;
  shortName: string;
  pasalRef: string;
  authorities: string[];
  nonAuthorityExample: string;
}

export interface PancasilaButir {
  sila: number;
  silaName: string;
  symbol: string;
  butir: string;
  caseExample: string;
  violationExample: string;
}

export interface IntegrityValue {
  name: string;
  cluster: 'INTI' | 'ETOS_KERJA' | 'SIKAP';
  definition: string;
  asnBehavior: string;
  violationBehavior: string;
}

export interface HistoryEventFact {
  event: string;
  date: string;
  year: number;
  figures: string[];
  significance: string;
  category: 'PERGERAKAN' | 'KEMERDEKAAN' | 'KONSTITUSI';
}

export interface BelaNegaraCase {
  threatType: 'MILITER' | 'NON_MILITER_IDEOLOGI' | 'NON_MILITER_SIBER' | 'NON_MILITER_EKONOMI' | 'NON_MILITER_SOSBUD';
  scenario: string;
  rightAction: string;
  wrongAction: string;
  principle: string;
  ref: string;
}

export interface EydRuleFact {
  topic: 'KATA_BAKU' | 'PENULISAN_KATA' | 'TANDA_BACA' | 'KALIMAT_EFEKTIF';
  correct: string;
  incorrect: string[];
  rule: string;
  example: string;
  ref: string;
}

export interface ReadingPassageFact {
  theme: string;
  passage: string;
  mainIdea: string;
  effectiveSentenceQuestion: string;
  effectiveOption: string;
  ineffectiveOptions: string[];
  reflectionPoint: string;
  ref: string;
}

export const UUD_ARTICLES: UudArticleFact[] = [
  {
    pasal: 'Pasal 1',
    ayat: 'Ayat (1)',
    topic: 'Bentuk Negara & Pemerintahan',
    summary: 'Negara Indonesia ialah Negara Kesatuan, yang berbentuk Republik.',
    keyword: 'Negara Kesatuan Republik',
    amendment: 'Naskah Asli',
    wrongDistractors: ['Negara Federal Parlementer', 'Negara Serikat Republik', 'Negara Kesatuan Monarki'],
  },
  {
    pasal: 'Pasal 1',
    ayat: 'Ayat (2)',
    topic: 'Kedaulatan Rakyat',
    summary: 'Kedaulatan berada di tangan rakyat dan dilaksanakan menurut Undang-Undang Dasar.',
    keyword: 'Kedaulatan Rakyat menurut UUD',
    amendment: 'Amandemen III',
    wrongDistractors: ['Kedaulatan sepenuhnya di tangan MPR', 'Kedaulatan berada di tangan Presiden', 'Kedaulatan diatur lewat Perpu'],
  },
  {
    pasal: 'Pasal 1',
    ayat: 'Ayat (3)',
    topic: 'Negara Hukum',
    summary: 'Negara Indonesia adalah negara hukum.',
    keyword: 'Rechtsstaat / Negara Hukum',
    amendment: 'Amandemen III',
    wrongDistractors: ['Negara kekuasaan mutlak', 'Negara konfederasi hukum adat', 'Negara darurat sipil'],
  },
  {
    pasal: 'Pasal 3',
    ayat: 'Ayat (1)',
    topic: 'Wewenang MPR',
    summary: 'Majelis Permusyawaratan Rakyat berwenang mengubah dan menetapkan Undang-Undang Dasar.',
    keyword: 'Mengubah & menetapkan UUD',
    institution: 'MPR',
    amendment: 'Amandemen III',
    wrongDistractors: ['Menguji UU terhadap UUD', 'Membentuk UU bersama Presiden', 'Memeriksa keuangan negara'],
  },
  {
    pasal: 'Pasal 7',
    topic: 'Masa Jabatan Presiden',
    summary: 'Presiden dan Wakil Presiden memegang jabatan selama lima tahun, dan sesudahnya dapat dipilih kembali dalam jabatan yang sama, hanya untuk satu kali masa jabatan.',
    keyword: 'Maksimal 2 periode',
    institution: 'Presiden',
    amendment: 'Amandemen I',
    wrongDistractors: ['Dapat dipilih tanpa batas selama rakyat memilih', 'Masa jabatan 4 tahun maksimal 3 periode', 'Dipilih ulang seumur hidup'],
  },
  {
    pasal: 'Pasal 14',
    ayat: 'Ayat (1)',
    topic: 'Grasi & Rehabilitasi',
    summary: 'Presiden memberi grasi dan rehabilitasi dengan memperhatikan pertimbangan Mahkamah Agung.',
    keyword: 'Grasi & Rehabilitasi → pertimbangan MA',
    institution: 'Presiden & MA',
    amendment: 'Amandemen I',
    wrongDistractors: ['Dengan pertimbangan DPR', 'Dengan pertimbangan MK', 'Dengan pertimbangan KY'],
  },
  {
    pasal: 'Pasal 14',
    ayat: 'Ayat (2)',
    topic: 'Amnesti & Abolisi',
    summary: 'Presiden memberi amnesti dan abolisi dengan memperhatikan pertimbangan Dewan Perwakilan Rakyat.',
    keyword: 'Amnesti & Abolisi → pertimbangan DPR',
    institution: 'Presiden & DPR',
    amendment: 'Amandemen I',
    wrongDistractors: ['Dengan pertimbangan MA', 'Dengan pertimbangan DPD', 'Dengan pertimbangan MPR'],
  },
  {
    pasal: 'Pasal 20',
    ayat: 'Ayat (1)',
    topic: 'Kekuasaan Legislatif DPR',
    summary: 'Dewan Perwakilan Rakyat memegang kekuasaan membentuk undang-undang.',
    keyword: 'DPR pembentuk UU',
    institution: 'DPR',
    amendment: 'Amandemen I',
    wrongDistractors: ['DPR menetapkan UUD secara sepihak', 'DPR memutus sengketa pemilu', 'DPR memeriksa BPK'],
  },
  {
    pasal: 'Pasal 22D',
    ayat: 'Ayat (1)',
    topic: 'Kewenangan DPD',
    summary: 'DPD dapat mengajukan kepada DPR rancangan undang-undang yang berkaitan dengan otonomi daerah serta hubungan pusat dan daerah.',
    keyword: 'Otonomi daerah & perimbangan keuangan',
    institution: 'DPD',
    amendment: 'Amandemen III',
    wrongDistractors: ['Mengesahkan APBN bersama Presiden', 'Memberhentikan menteri kabinet', 'Menetapkan grasi dan amnesti'],
  },
  {
    pasal: 'Pasal 23E',
    ayat: 'Ayat (1)',
    topic: 'Fungsi BPK',
    summary: 'Untuk memeriksa pengelolaan dan tanggung jawab tentang keuangan negara diadakan satu Badan Pemeriksa Keuangan yang bebas dan mandiri.',
    keyword: 'BPK bebas dan mandiri',
    institution: 'BPK',
    amendment: 'Amandemen III',
    wrongDistractors: ['Mengatur suku bunga acuan', 'Menuntut pidana korupsi di pengadilan', 'Menyusun RAPBN tiap tahun'],
  },
  {
    pasal: 'Pasal 24A',
    ayat: 'Ayat (1)',
    topic: 'Kewenangan Mahkamah Agung',
    summary: 'Mahkamah Agung berwenang mengadili pada tingkat kasasi dan menguji peraturan perundang-undangan di bawah undang-undang terhadap undang-undang.',
    keyword: 'Kasasi & uji peraturan di bawah UU',
    institution: 'MA',
    amendment: 'Amandemen III',
    wrongDistractors: ['Menguji UU terhadap UUD', 'Membubarkan partai politik', 'Memutus sengketa hasil pemilu'],
  },
  {
    pasal: 'Pasal 24B',
    ayat: 'Ayat (1)',
    topic: 'Kewenangan Komisi Yudisial',
    summary: 'Komisi Yudisial bersifat mandiri yang berwenang mengusulkan pengangkatan hakim agung dan menjaga kehormatan serta perilaku hakim.',
    keyword: 'Usul hakim agung & kode etik hakim',
    institution: 'KY',
    amendment: 'Amandemen III',
    wrongDistractors: ['Memutus kasasi perkara perdata', 'Menguji UU terhadap UUD', 'Melantik hakim konstitusi'],
  },
  {
    pasal: 'Pasal 24C',
    ayat: 'Ayat (1)',
    topic: 'Kewenangan Mahkamah Konstitusi',
    summary: 'Mahkamah Konstitusi berwenang mengadili pada tingkat pertama dan terakhir untuk menguji undang-undang terhadap UUD, memutus sengketa kewenangan lembaga negara, membubarkan parpol, dan memutus perselisihan hasil pemilu.',
    keyword: 'Uji UU terhadap UUD, sengketa pemilu, bubarkan parpol',
    institution: 'MK',
    amendment: 'Amandemen III',
    wrongDistractors: ['Menguji Perda terhadap UU', 'Mengusulkan pengangkatan hakim agung', 'Memberikan pertimbangan grasi'],
  },
  {
    pasal: 'Pasal 27',
    ayat: 'Ayat (3)',
    topic: 'Hak & Kewajiban Bela Negara',
    summary: 'Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.',
    keyword: 'Hak dan wajib bela negara',
    amendment: 'Amandemen II',
    wrongDistractors: ['Hanya kewajiban TNI dan Polri', 'Bersifat sukarela bagi warga sipil', 'Hanya berlaku pada masa perang'],
  },
  {
    pasal: 'Pasal 28J',
    ayat: 'Ayat (2)',
    topic: 'Pembatasan HAM',
    summary: 'Dalam menjalankan hak dan kebebasannya, setiap orang wajib tunduk kepada pembatasan yang ditetapkan dengan undang-undang demi menghormati hak orang lain serta ketertiban umum.',
    keyword: 'HAM dibatasi UU demi hak orang lain',
    amendment: 'Amandemen II',
    wrongDistractors: ['HAM bersifat absolut tanpa batas hukum', 'Pembatasan hak diatur oleh peraturan desa', 'Kebebasan berekspresi bebas dari tanggung jawab'],
  },
  {
    pasal: 'Pasal 29',
    ayat: 'Ayat (2)',
    topic: 'Kebebasan Beragama',
    summary: 'Negara menjamin kemerdekaan tiap-tiap penduduk untuk memeluk agamanya masing-masing dan beribadat menurut agamanya dan kepercayaannya itu.',
    keyword: 'Jaminan kemerdekaan beragama',
    amendment: 'Naskah Asli',
    wrongDistractors: ['Negara mengatur tata cara ibadah pribadi', 'Hanya satu agama diakui hukum', 'Ibadah wajib mendapat izin tertulis tahunan'],
  },
  {
    pasal: 'Pasal 30',
    ayat: 'Ayat (1)',
    topic: 'Pertahanan & Keamanan',
    summary: 'Tiap-tiap warga negara berhak dan wajib ikut serta dalam usaha pertahanan dan keamanan negara.',
    keyword: 'Sishankamrata',
    amendment: 'Amandemen II',
    wrongDistractors: ['Pertahanan dilakukan oleh organisasi swasta', 'Hanya berlaku untuk warga laki-laki', 'Keamanan sepenuhnya menjadi tanggung jawab desa'],
  },
  {
    pasal: 'Pasal 31',
    ayat: 'Ayat (4)',
    topic: 'Anggaran Pendidikan',
    summary: 'Negara memprioritaskan anggaran pendidikan sekurang-kurangnya dua puluh persen dari APBN serta dari APBD untuk memenuhi kebutuhan penyelenggaraan pendidikan nasional.',
    keyword: 'Minimal 20% APBN & APBD',
    amendment: 'Amandemen IV',
    wrongDistractors: ['Minimal 10% dari APBN saja', 'Minimal 15% dari pendapatan daerah', 'Minimal 30% dari pajak ekspor'],
  },
  {
    pasal: 'Pasal 33',
    ayat: 'Ayat (3)',
    topic: 'Sumber Daya Alam',
    summary: 'Bumi dan air dan kekayaan alam yang terkandung di dalamnya dikuasai oleh negara dan dipergunakan untuk sebesar-besar kemakmuran rakyat.',
    keyword: 'Dikuasai negara untuk kemakmuran rakyat',
    amendment: 'Naskah Asli',
    wrongDistractors: ['Dikelola sepenuhnya melalui monopoli asing', 'Menjadi milik mutlak penemu pertama', 'Dikelola tanpa campur tangan regulasi negara'],
  },
  {
    pasal: 'Pasal 34',
    ayat: 'Ayat (1)',
    topic: 'Fakir Miskin & Anak Terlantar',
    summary: 'Fakir miskin dan anak-anak yang terlantar dipelihara oleh negara.',
    keyword: 'Jaminan sosial negara',
    amendment: 'Amandemen IV',
    wrongDistractors: ['Sepenuhnya menjadi beban swasta', 'Hanya dibantu melalui dana pinjaman', 'Ditangani secara eksklusif oleh kelurahan'],
  },
  {
    pasal: 'Pasal 35',
    topic: 'Bendera Negara',
    summary: 'Bendera Negara Indonesia ialah Sang Merah Putih.',
    keyword: 'Sang Merah Putih',
    amendment: 'Naskah Asli',
    wrongDistractors: ['Pusaka Merah Putih', 'Saka Dwi Warna', 'Laskar Nusantara'],
  },
  {
    pasal: 'Pasal 36',
    topic: 'Bahasa Negara',
    summary: 'Bahasa Negara ialah Bahasa Indonesia.',
    keyword: 'Bahasa Indonesia sebagai Bahasa Negara',
    amendment: 'Naskah Asli',
    wrongDistractors: ['Bahasa Melayu Klasik', 'Bahasa Daerah Mayoritas', 'Bahasa Dwibahasa Nasional'],
  },
  {
    pasal: 'Pasal 36A',
    topic: 'Lambang Negara & Semboyan',
    summary: 'Lambang Negara ialah Garuda Pancasila dengan semboyan Bhinneka Tunggal Ika.',
    keyword: 'Garuda Pancasila · Bhinneka Tunggal Ika',
    amendment: 'Amandemen II',
    wrongDistractors: ['Pancasila Sakti · Tan Hana Dharma Mangrwa', 'Burung Rajawali · Bersatu Kita Teguh', 'Garuda Sakti · Tut Wuri Handayani'],
  },
  {
    pasal: 'Pasal 36B',
    topic: 'Lagu Kebangsaan',
    summary: 'Lagu Kebangsaan ialah Indonesia Raya.',
    keyword: 'Indonesia Raya',
    amendment: 'Amandemen II',
    wrongDistractors: ['Padamu Negeri', 'Tanah Airku', 'Garuda Pancasila'],
  },
];

export const STATE_INSTITUTIONS: InstitutionFact[] = [
  {
    name: 'Majelis Permusyawaratan Rakyat',
    shortName: 'MPR',
    pasalRef: 'Pasal 3 UUD 1945',
    authorities: [
      'Mengubah dan menetapkan Undang-Undang Dasar',
      'Melantik Presiden dan/atau Wakil Presiden',
      'Memberhentikan Presiden/Wapres dalam masa jabatannya menurut UUD',
      'Memilih Wakil Presiden dari dua calon yang diusulkan Presiden apabila terjadi kekosongan jabatan',
    ],
    nonAuthorityExample: 'Menguji konstitusionalitas undang-undang terhadap UUD 1945',
  },
  {
    name: 'Dewan Perwakilan Rakyat',
    shortName: 'DPR',
    pasalRef: 'Pasal 20–20A UUD 1945',
    authorities: [
      'Membentuk undang-undang bersama Presiden (fungsi legislasi)',
      'Menetapkan APBN bersama Presiden (fungsi anggaran)',
      'Melaksanakan pengawasan terhadap jalannya pemerintahan',
      'Memberikan pertimbangan kepada Presiden dalam pemberian amnesti dan abolisi',
    ],
    nonAuthorityExample: 'Memutus sengketa hasil pemilihan umum secara final',
  },
  {
    name: 'Dewan Perwakilan Daerah',
    shortName: 'DPD',
    pasalRef: 'Pasal 22D UUD 1945',
    authorities: [
      'Mengajukan RUU tentang otonomi daerah dan hubungan pusat-daerah kepada DPR',
      'Memberikan pertimbangan atas RUU APBN, pajak, pendidikan, dan agama',
      'Mengawasi pelaksanaan UU terkait otonomi daerah dan pengelolaan SDA',
      'Menyampaikan hasil pengawasan pelaksanaan UU otonomi daerah kepada DPR',
    ],
    nonAuthorityExample: 'Mengesahkan sendiri undang-undang tanpa persetujuan DPR dan Presiden',
  },
  {
    name: 'Mahkamah Agung',
    shortName: 'MA',
    pasalRef: 'Pasal 24A UUD 1945',
    authorities: [
      'Mengadili perkara pada tingkat kasasi',
      'Menguji peraturan perundang-undangan di bawah undang-undang terhadap undang-undang',
      'Memberi pertimbangan hukum kepada Presiden dalam hal grasi dan rehabilitasi',
      'Mengajukan tiga orang hakim konstitusi untuk diangkat sebagai anggota MK',
    ],
    nonAuthorityExample: 'Membubarkan partai politik yang melanggar konstitusi',
  },
  {
    name: 'Mahkamah Konstitusi',
    shortName: 'MK',
    pasalRef: 'Pasal 24C UUD 1945',
    authorities: [
      'Menguji undang-undang terhadap Undang-Undang Dasar',
      'Memutus sengketa kewenangan lembaga negara yang diberikan UUD',
      'Memutus pembubaran partai politik dan perselisihan hasil pemilu',
      'Memberikan putusan atas pendapat DPR mengenai dugaan pelanggaran oleh Presiden/Wapres',
    ],
    nonAuthorityExample: 'Mengusulkan pengangkatan hakim agung kepada DPR',
  },
  {
    name: 'Komisi Yudisial',
    shortName: 'KY',
    pasalRef: 'Pasal 24B UUD 1945',
    authorities: [
      'Mengusulkan pengangkatan hakim agung kepada DPR untuk memperoleh persetujuan',
      'Menjaga dan menegakkan kehormatan, keluhuran martabat, serta perilaku hakim',
      'Menetapkan Kode Etik dan/atau Pedoman Perilaku Hakim bersama Mahkamah Agung',
      'Melakukan pemantauan dan pengawasan terhadap perilaku hakim di lingkungan peradilan',
    ],
    nonAuthorityExample: 'Memutus perkara pidana korupsi tingkat banding',
  },
  {
    name: 'Badan Pemeriksa Keuangan',
    shortName: 'BPK',
    pasalRef: 'Pasal 23E–23G UUD 1945',
    authorities: [
      'Memeriksa pengelolaan dan tanggung jawab keuangan negara secara bebas dan mandiri',
      'Menyerahkan hasil pemeriksaan keuangan kepada DPR, DPD, dan DPRD',
      'Berdomisili di ibu kota negara dan memiliki perwakilan di setiap provinsi',
      'Menyampaikan laporan ikhtisar hasil pemeriksaan semesteran kepada lembaga perwakilan',
    ],
    nonAuthorityExample: 'Menyusun kebijakan moneter dan mengatur nilai tukar rupiah',
  },
];

export const PANCASILA_BUTIRS: PancasilaButir[] = [
  {
    sila: 1,
    silaName: 'Ketuhanan Yang Maha Esa',
    symbol: 'Bintang',
    butir: 'Membina kerukunan hidup di antara sesama umat beragama dan kepercayaan terhadap Tuhan Yang Maha Esa.',
    caseExample: 'Panitia musyawarah RT menggeser jadwal rapat desa agar tidak berbenturan dengan waktu ibadah warga minoritas.',
    violationExample: 'Melarang warga lain beribadah hanya karena berbeda keyakinan.',
  },
  {
    sila: 1,
    silaName: 'Ketuhanan Yang Maha Esa',
    symbol: 'Bintang',
    butir: 'Tidak memaksakan suatu agama dan kepercayaan terhadap Tuhan Yang Maha Esa kepada orang lain.',
    caseExample: 'ASN pelayanan publik bersikap ramah dan menghormati doa serta tradisi hari besar semua pemohon layanan tanpa diskriminasi.',
    violationExample: 'Mengaitkan prioritas pelayanan publik dengan kesamaan agama pemohon.',
  },
  {
    sila: 2,
    silaName: 'Kemanusiaan yang Adil dan Beradab',
    symbol: 'Rantai',
    butir: 'Mengakui dan memperlakukan manusia sesuai dengan harkat dan martabatnya sebagai makhluk Tuhan Yang Maha Esa.',
    caseExample: 'Pegawai kecamatan mendahulukan penyandang disabilitas dan lansia di antrean khusus dengan bahasa yang santun.',
    violationExample: 'Merendahkan warga kurang mampu dengan nada bicara kasar saat loket ramai.',
  },
  {
    sila: 2,
    silaName: 'Kemanusiaan yang Adil dan Beradab',
    symbol: 'Rantai',
    butir: 'Gemar melakukan kegiatan kemanusiaan dan berani membela kebenaran serta keadilan.',
    caseExample: 'Komunitas pegawai menggalang bantuan logistik bagi korban banjir di provinsi lain tanpa memandang asal suku.',
    violationExample: 'Membiarkan perundungan terhadap rekan kerja baru karena takut kehilangan popularitas.',
  },
  {
    sila: 3,
    silaName: 'Persatuan Indonesia',
    symbol: 'Pohon Beringin',
    butir: 'Sanggup dan rela berkorban untuk kepentingan negara dan bangsa apabila diperlukan.',
    caseExample: 'Seorang dokter ASN bersedia ditempatkan di pulau terluar demi pemerataan layanan kesehatan nasional.',
    violationExample: 'Menyebarkan narasi provokatif berbasis kedaerahan yang memecah keutuhan tim.',
  },
  {
    sila: 3,
    silaName: 'Persatuan Indonesia',
    symbol: 'Pohon Beringin',
    butir: 'Mengembangkan rasa cinta kepada tanah air dan bangsa serta bangga berkebangsaan Indonesia.',
    caseExample: 'Instansi pemerintah memprioritaskan produk UMKM lokal dalam pengadaan barang resmi sesuai aturan.',
    violationExample: 'Meremehkan produk dalam negeri dan budaya Nusantara di hadapan mitra internasional.',
  },
  {
    sila: 4,
    silaName: 'Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan',
    symbol: 'Kepala Banteng',
    butir: 'Mengutamakan musyawarah dalam mengambil keputusan untuk kepentingan bersama.',
    caseExample: 'Kepala desa memfasilitasi forum rembuk warga lintas usia sebelum menetapkan prioritas pembangunan irigasi.',
    violationExample: 'Memaksakan keputusan pribadi dalam rapat dan menolak menerima pendapat minoritas.',
  },
  {
    sila: 4,
    silaName: 'Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan',
    symbol: 'Kepala Banteng',
    butir: 'Dengan iktikad baik dan rasa tanggung jawab menerima dan melaksanakan hasil keputusan musyawarah.',
    caseExample: 'Walaupun usulannya tidak terpilih dalam rapat tim, Rina tetap mendukung penuh eksekusi keputusan mayoritas.',
    violationExample: 'Menyabotase program kerja bersama karena usulan pribadinya ditolak forum.',
  },
  {
    sila: 5,
    silaName: 'Keadilan Sosial bagi Seluruh Rakyat Indonesia',
    symbol: 'Padi dan Kapas',
    butir: 'Tidak menggunakan hak milik untuk hal-hal yang bersifat pemborosan dan gaya hidup mewah.',
    caseExample: 'Pejabat publik memilih hidup sederhana dan menggunakan anggaran operasional kantor secara hemat serta tepat sasaran.',
    violationExample: 'Memamerkan kemewahan pribadi di tengah kondisi ekonomi masyarakat yang sedang terdampak krisis.',
  },
  {
    sila: 5,
    silaName: 'Keadilan Sosial bagi Seluruh Rakyat Indonesia',
    symbol: 'Padi dan Kapas',
    butir: 'Menghargai hasil karya orang lain yang bermanfaat bagi kemajuan dan kesejahteraan bersama.',
    caseExample: 'Atasan mencantumkan nama staf inovator secara terbuka dalam laporan penghargaan dan tidak mengklaim karya tim.',
    violationExample: 'Mengklaim hasil desain bawahan sebagai karya pribadi untuk kenaikan jabatan.',
  },
];

export const INTEGRITY_VALUES: IntegrityValue[] = [
  {
    name: 'Jujur',
    cluster: 'INTI',
    definition: 'Lurus hati, tidak berbohong, dan tidak curang dalam tindakan maupun laporan.',
    asnBehavior: 'Melaporkan sisa dana perjalanan dinas secara apa adanya disertai bukti kuitansi asli.',
    violationBehavior: 'Merekayasa nominal nota penginapan agar selisihnya dapat disimpan pribadi.',
  },
  {
    name: 'Peduli',
    cluster: 'INTI',
    definition: 'Mengindahkan, memperhatikan, dan membantu kebutuhan orang lain secara tulus.',
    asnBehavior: 'Membantu warga lanjut usia mengisi formulir daring dengan sabar hingga tuntas.',
    violationBehavior: 'Membiarkan warga bingung membaca alur pengaduan karena merasa di luar jam sibuk.',
  },
  {
    name: 'Mandiri',
    cluster: 'INTI',
    definition: 'Tidak bergantung secara tidak sehat pada pihak lain dalam mengambil keputusan profesional.',
    asnBehavior: 'Menyelesaikan audit sesuai bukti objektif meski ada tekanan intervensi pihak eksternal.',
    violationBehavior: 'Menunggu arahan kelompok kepentingan sebelum menandatangani berkas yang sudah sah.',
  },
  {
    name: 'Disiplin',
    cluster: 'ETOS_KERJA',
    definition: 'Taat dan patuh terhadap tata tertib, jadwal, dan standar operasional prosedur.',
    asnBehavior: 'Hadir tepat waktu membuka loket pelayanan dan menuntaskan laporan sebelum tenggat.',
    violationBehavior: 'Memperpanjang jam istirahat sehingga warga mengantre tanpa kepastian.',
  },
  {
    name: 'Tanggung Jawab',
    cluster: 'ETOS_KERJA',
    definition: 'Kesadaran menanggung kewajiban serta konsekuensi dari setiap keputusan dan pekerjaan.',
    asnBehavior: 'Mengakui kekeliruan input data dan langsung mengajukan koreksi resmi sesuai prosedur.',
    violationBehavior: 'Menyalahkan bawahan atas kesalahan dokumen yang ditandatanganinya sendiri.',
  },
  {
    name: 'Kerja Keras',
    cluster: 'ETOS_KERJA',
    definition: 'Berusaha sungguh-sungguh dan gigih menyelesaikan amanah hingga kualitas optimal.',
    asnBehavior: 'Memverifikasi seluruh berkas bantuan sosial secara cermat agar tidak salah sasaran.',
    violationBehavior: 'Menerima berkas secara asal tanpa validasi lapangan agar cepat pulang.',
  },
  {
    name: 'Sederhana',
    cluster: 'SIKAP',
    definition: 'Bersahaja, proporsional, dan tidak berlebih-lebihan dalam gaya hidup maupun penggunaan fasilitas.',
    asnBehavior: 'Memanfaatkan ruang rapat kantor yang ada daripada menyewa hotel mewah tanpa urgensi.',
    violationBehavior: 'Menggunakan mobil dinas untuk liburan keluarga di akhir pekan.',
  },
  {
    name: 'Berani',
    cluster: 'SIKAP',
    definition: 'Memiliki hati yang mantap dan percaya diri dalam membela kebenaran meski menghadapi risiko.',
    asnBehavior: 'Melaporkan indikasi pungutan liar melalui kanal whistleblowing resmi dengan bukti valid.',
    violationBehavior: 'Diam saja saat menyaksikan rekan melakukan suap karena takut dijauhi lingkungan kantor.',
  },
  {
    name: 'Adil',
    cluster: 'SIKAP',
    definition: 'Sama berat, tidak berat sebelah, dan memperlakukan semua pihak berdasarkan aturan objektif.',
    asnBehavior: 'Menolak permintaan kerabat untuk memotong antrean penerbitan izin usaha.',
    violationBehavior: 'Mendahulukan berkas teman dekat meski baru masuk paling akhir.',
  },
];

export const HISTORY_EVENTS: HistoryEventFact[] = [
  {
    event: 'Berdirinya Budi Utomo',
    date: '20 Mei 1908',
    year: 1908,
    figures: ['dr. Soetomo', 'dr. Wahidin Soedirohoesodo'],
    significance: 'Menjadi tonggak Kebangkitan Nasional dan awal perjuangan terorganisasi berbasis pendidikan modern.',
    category: 'PERGERAKAN',
  },
  {
    event: 'Berdirinya Indische Partij',
    date: '25 Desember 1912',
    year: 1912,
    figures: ['Ernest Douwes Dekker', 'Tjipto Mangoenkoesoemo', 'Suwardi Suryaningrat'],
    significance: 'Organisasi politik pertama di Hindia Belanda yang secara terang-terangan menuntut kemerdekaan penuh.',
    category: 'PERGERAKAN',
  },
  {
    event: 'Sumpah Pemuda (Kongres Pemuda II)',
    date: '28 Oktober 1928',
    year: 1928,
    figures: ['Soegondo Djojopoespito', 'Mohammad Yamin', 'W.R. Supratman'],
    significance: 'Menegaskan satu tanah air, satu bangsa, dan menjunjung bahasa persatuan Bahasa Indonesia.',
    category: 'PERGERAKAN',
  },
  {
    event: 'Sidang Pertama BPUPKI',
    date: '29 Mei – 1 Juni 1945',
    year: 1945,
    figures: ['dr. Radjiman Wedyodiningrat', 'Ir. Soekarno', 'Mohammad Yamin', 'Soepomo'],
    significance: 'Merumuskan dasar negara Indonesia merdeka dan melahirkan pidato Pancasila 1 Juni 1945.',
    category: 'KEMERDEKAAN',
  },
  {
    event: 'Piagam Jakarta (Panitia Sembilan)',
    date: '22 Juni 1945',
    year: 1945,
    figures: ['Ir. Soekarno', 'Mohammad Hatta', 'K.H. Wahid Hasyim', 'A.A. Maramis'],
    significance: 'Menghasilkan rancangan Pembukaan UUD sebagai kompromi awal golongan nasionalis dan agama.',
    category: 'KONSTITUSI',
  },
  {
    event: 'Proklamasi Kemerdekaan RI',
    date: '17 Agustus 1945',
    year: 1945,
    figures: ['Ir. Soekarno', 'Mohammad Hatta', 'Sayuti Melik', 'Fatmawati'],
    significance: 'Pernyataan resmi kemerdekaan bangsa Indonesia di Jalan Pegangsaan Timur No. 56 Jakarta.',
    category: 'KEMERDEKAAN',
  },
  {
    event: 'Sidang Pertama PPKI',
    date: '18 Agustus 1945',
    year: 1945,
    figures: ['Ir. Soekarno', 'Mohammad Hatta', 'Oto Iskandardinata'],
    significance: 'Mengesahkan UUD 1945, memilih Presiden dan Wakil Presiden, serta membentuk Komite Nasional.',
    category: 'KONSTITUSI',
  },
  {
    event: 'Konferensi Asia Afrika (Bandung)',
    date: '18–24 April 1955',
    year: 1955,
    figures: ['Ali Sastroamidjojo', 'Ir. Soekarno', 'Roeslan Abdulgani'],
    significance: 'Melahirkan Dasasila Bandung yang menginspirasi kemerdekaan bangsa-bangsa Asia dan Afrika.',
    category: 'KEMERDEKAAN',
  },
];

export const BELA_NEGARA_CASES: BelaNegaraCase[] = [
  {
    threatType: 'NON_MILITER_SIBER',
    scenario: 'Sebuah tautan pesan berantai mengklaim ada bantuan tunai pemerintah dan meminta nomor KTP serta OTP warga.',
    rightAction: 'Melakukan verifikasi ke kanal resmi pemerintah, mengedukasi masyarakat agar tidak membagikan OTP, dan melaporkan situs phising.',
    wrongAction: 'Menyebarkan kembali tautan ke grup RT supaya warga mencoba sendiri lebih dulu.',
    principle: 'Kesadaran berbangsa dan literasi keamanan siber sebagai bela negara non-militer.',
    ref: 'Pasal 27 ayat (3) UUD 1945 & UU No. 23 Tahun 2019',
  },
  {
    threatType: 'NON_MILITER_IDEOLOGI',
    scenario: 'Di media sosial beredar ajakan menolak konstitusi negara dan menggantinya dengan sistem yang bertentangan dengan Pancasila.',
    rightAction: 'Memperkuat literasi Empat Konsensus Kebangsaan secara santun dan melaporkan konten bermuatan pelanggaran hukum.',
    wrongAction: 'Ikut membagikan konten provokatif demi meningkatkan interaksi akun pribadi.',
    principle: 'Keyakinan pada Pancasila sebagai ideologi negara.',
    ref: 'UU No. 23 Tahun 2019 tentang Pengelolaan Sumber Daya Nasional',
  },
  {
    threatType: 'NON_MILITER_EKONOMI',
    scenario: 'Pelaku usaha kecil daerah kesulitan bersaing akibat banjir produk impor ilegal tanpa standar mutu nasional.',
    rightAction: 'Mengutamakan penggunaan produk lokal bersertifikat SNI dan mendorong transparansi pengawasan perdagangan.',
    wrongAction: 'Mengajak masyarakat membeli barang selundupan karena harganya lebih murah.',
    principle: 'Cinta tanah air dan penguatan ketahanan ekonomi nasional.',
    ref: 'Pasal 33 UUD 1945 & Nilai Bela Negara',
  },
  {
    threatType: 'NON_MILITER_SOSBUD',
    scenario: 'Muncul ketegangan antarwarga pendatang dan warga lokal akibat kesalahpahaman informasi di ruang publik.',
    rightAction: 'Memediasi dialog lintas tokoh masyarakat dengan mengedepankan prinsip Bhinneka Tunggal Ika.',
    wrongAction: 'Memihak kelompok mayoritas agar persoalan cepat dianggap selesai.',
    principle: 'Persatuan dalam keberagaman (Bhinneka Tunggal Ika).',
    ref: 'Pasal 36A UUD 1945 & Pilar Kebangsaan',
  },
  {
    threatType: 'MILITER',
    scenario: 'Negara menghadapi gangguan keamanan yang mengancam kedaulatan wilayah perbatasan dan keselamatan sipil.',
    rightAction: 'Mendukung sistem pertahanan keamanan rakyat semesta (Sishankamrata) sesuai peran masing-masing komponen.',
    wrongAction: 'Menyebarkan lokasi pergerakan aparat pertahanan secara terbuka di media sosial.',
    principle: 'Kemampuan awal bela negara dan disiplin keamanan nasional.',
    ref: 'Pasal 30 ayat (1)–(2) UUD 1945',
  },
];

export const EYD_RULES: EydRuleFact[] = [
  {
    topic: 'KATA_BAKU',
    correct: 'apotek',
    incorrect: ['apotik', 'apoteq', 'apotekh'],
    rule: 'Bentuk baku KBBI diserap dari "apotheek" menjadi "apotek".',
    example: 'Pasien membeli obat resep dokter di apotek rumah sakit.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'risiko',
    incorrect: ['resiko', 'risikho', 'resikoh'],
    rule: 'Serapan baku yang sesuai KBBI adalah "risiko" (menggunakan huruf i).',
    example: 'Setiap keputusan kebijakan memiliki risiko yang wajib dimitigasi.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'analisis',
    incorrect: ['analisa', 'analisys', 'anallisa'],
    rule: 'Akhiran -is baku pada nomina serapan ilmiah menjadi "analisis".',
    example: 'Tim perencana menyajikan analisis dampak lingkungan secara objektif.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'izin',
    incorrect: ['ijin', 'idzin', 'ijzin'],
    rule: 'Huruf serapan baku dalam Bahasa Indonesia adalah "z" sehingga ditulis "izin".',
    example: 'Pengusaha wajib mengurus izin edar resmi sebelum memasarkan produk.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'sistem',
    incorrect: ['sistim', 'sistemp', 'systim'],
    rule: 'Bentuk baku sesuai KBBI adalah "sistem" menggunakan huruf "e".',
    example: 'Instansi menerapkan sistem antrean daring yang transparan.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'efektif',
    incorrect: ['efektip', 'effektif', 'efektive'],
    rule: 'Akhiran baku adjektiva serapan adalah "-if", bukan "-ip" atau "-ive".',
    example: 'Rapat koordinasi berlangsung efektif dan tepat waktu.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'karier',
    incorrect: ['karir', 'carir', 'karrer'],
    rule: 'Sesuai KBBI, bentuk baku dari "career" adalah "karier".',
    example: 'Sistem merit mendorong pengembangan karier ASN berbasis kompetensi.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'objek',
    incorrect: ['obyek', 'objec', 'objeck'],
    rule: 'Pedoman penyerapan huruf menggunakan "j" sehingga baku "objek" dan "subjek".',
    example: 'Cagar budaya tersebut menjadi objek penelitian sejarah nasional.',
    ref: 'EYD V & KBBI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'praktik',
    incorrect: ['praktek', 'praktekk', 'practik'],
    rule: 'Bentuk baku sesuai KBBI adalah "praktik" (menggunakan huruf "i").',
    example: 'Pelatihan ini memadukan teori hukum dan praktik pelayanan publik.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'KATA_BAKU',
    correct: 'antre',
    incorrect: ['antri', 'antrii', 'antreh'],
    rule: 'Verba baku dalam KBBI adalah "antre" (berakhiran huruf "e").',
    example: 'Pemohon layanan diminta antre sesuai nomor urut elektronik.',
    ref: 'KBBI Edisi VI',
  },
  {
    topic: 'PENULISAN_KATA',
    correct: 'di kantor',
    incorrect: ['dikantor', 'di-kantor', 'di.kantor'],
    rule: 'Kata depan "di" yang menunjukkan tempat wajib ditulis terpisah dari kata berikutnya.',
    example: 'Rapat evaluasi dilaksanakan di kantor dinas mulai pukul 08.00 WIB.',
    ref: 'EYD V (Kata Depan)',
  },
  {
    topic: 'PENULISAN_KATA',
    correct: 'diubah',
    incorrect: ['dirubah', 'di ubah', 'di-ubah'],
    rule: 'Awalan "di-" dirangkai dengan kata dasar "ubah" (bukan "rubah").',
    example: 'Jadwal ujian dapat diubah apabila terdapat keadaan darurat.',
    ref: 'EYD V & KBBI',
  },
  {
    topic: 'PENULISAN_KATA',
    correct: 'pascasarjana',
    incorrect: ['pasca sarjana', 'pasca-sarjana', 'pascasarjanna'],
    rule: 'Bentuk terikat seperti "pasca-", "antar-", dan "non-" ditulis serangkai dengan kata berikutnya.',
    example: 'Ia melanjutkan studi pascasarjana di bidang administrasi publik.',
    ref: 'EYD V (Bentuk Terikat)',
  },
  {
    topic: 'PENULISAN_KATA',
    correct: 'tanggung jawab',
    incorrect: ['tanggungjawab', 'tanggung-jawab', 'tanggng jawab'],
    rule: 'Gabungan kata "tanggung jawab" ditulis terpisah kecuali mendapat awalan dan akhiran sekaligus.',
    example: 'Integritas lahir dari rasa tanggung jawab terhadap amanah publik.',
    ref: 'EYD V (Gabungan Kata)',
  },
  {
    topic: 'TANDA_BACA',
    correct: 'Oleh karena itu, kita harus menjaga persatuan.',
    incorrect: [
      'Oleh karena itu kita harus menjaga persatuan.',
      'Oleh karena itu; kita harus menjaga persatuan.',
      'Oleh, karena itu kita harus menjaga persatuan.',
    ],
    rule: 'Ungkapan penghubung antarkalimat ("Oleh karena itu", "Namun") diikuti tanda koma.',
    example: 'Namun, seluruh dokumen wajib diverifikasi sebelum disetujui.',
    ref: 'EYD V (Tanda Koma)',
  },
];

export const READING_PASSAGES: ReadingPassageFact[] = [
  {
    theme: 'Digitalisasi Pelayanan Publik',
    passage:
      'Transformasi digital di lingkungan pemerintahan bertujuan memangkas birokrasi berbelit dan meningkatkan transparansi layanan. Akan tetapi, penyediaan aplikasi daring semata tidak otomatis menjamin keadilan akses bagi seluruh warga. Pemerintah daerah tetap perlu menyediakan pendampingan luring di loket layanan terpadu bagi kelompok lansia, penyandang disabilitas, serta masyarakat di wilayah dengan keterbatasan jaringan internet.',
    mainIdea: 'Digitalisasi layanan publik harus diimbangi pendampingan luring agar akses tetap inklusif bagi seluruh warga.',
    effectiveSentenceQuestion: 'Manakah perbaikan kalimat yang paling efektif untuk menyampaikan gagasan tersebut?',
    effectiveOption: 'Pemerintah perlu mengombinasikan layanan daring dengan pendampingan luring agar seluruh warga memperoleh akses yang setara.',
    ineffectiveOptions: [
      'Pemerintah-pemerintah daerah harus sangat perlu wajib menyediakan banyak sekali berbagai pendampingan luring.',
      'Dimana agar layanan bisa adil maka oleh karena itu pemerintah menyediakan loket pendampingan yang mana ramah.',
      'Layanan daring yang mana dibuat sangat memudahkan namun tetapi masih banyak warga yang belum bisa mengaksesnya.',
      'Bagi masyarakat lansia dan disabilitas diharapkan supaya dapat dibantu agar tidak ketinggalan informasi layanan.',
    ],
    reflectionPoint: 'Refleksi informasi paragraf: teknologi adalah sarana pemerataan, bukan alasan meninggalkan warga rentan.',
    ref: 'Kaidah Kalimat Efektif & Penalaran Teks SKD 2026',
  },
  {
    theme: 'Pengelolaan Sampah Perkotaan',
    passage:
      'Volume sampah rumah tangga di kawasan perkotaan meningkat pesat seiring pertumbuhan konsumsi masyarakat. Upaya pengurangan tidak akan berhasil apabila hanya bertumpu pada pengangkutan ke tempat pemrosesan akhir. Pemilahan sampah sejak dari rumah tangga, pengolahan kompos organik, dan penguatan bank sampah komunitas menjadi fondasi penting dalam menekan beban lingkungan sekaligus menciptakan nilai ekonomi baru.',
    mainIdea: 'Penanganan sampah kota memerlukan pemilahan dari sumber dan partisipasi komunitas, bukan sekadar pengangkutan ke TPA.',
    effectiveSentenceQuestion: 'Pilihlah kalimat paling efektif dan hemat kata sesuai kaidah EYD V:',
    effectiveOption: 'Pemilahan sampah sejak dari rumah tangga mampu menekan beban TPA sekaligus memberi nilai ekonomi bagi komunitas.',
    ineffectiveOptions: [
      'Untuk agar dapat supaya beban TPA berkurang, maka dari itu sampah-sampah harus dipilah oleh warga semuanya.',
      'Pengolahan sampah organik yang mana dilakukan di rumah tangga adalah merupakan solusi yang sangat efektif sekali.',
      'Banyaknya volume sampah yang menumpuk disebabkan karena rendahnya kesadaran dalam hal memilah sampah.',
      'Bank sampah komunitas yang dibentuk tersebut mampu mengurangi sampah-sampah plastik secara sangat maksimal sekali.',
    ],
    reflectionPoint: 'Refleksi informasi: tanggung jawab ekologis dimulai dari hulu (rumah tangga) sebelum berakhir di hilir.',
    ref: 'Kaidah Kehematan Kalimat & EYD V',
  },
  {
    theme: 'Literasi Keuangan & Anti-Hoaks',
    passage:
      'Kemudahan bertransaksi melalui dompet digital membuka peluang efisiensi bagi pelaku usaha mikro. Di sisi lain, lonjakan kasus penipuan berbasis rekayasa sosial menunjukkan bahwa literasi keamanan digital masih tertinggal dari laju adopsi teknologi. Oleh sebab itu, edukasi rutin mengenai perlindungan data pribadi serta verifikasi sumber informasi menjadi benteng utama untuk melindungi ekonomi masyarakat.',
    mainIdea: 'Keamanan transaksi digital menuntut peningkatan literasi perlindungan data pribadi seiring pesatnya adopsi teknologi.',
    effectiveSentenceQuestion: 'Kalimat manakah yang memenuhi syarat kejelasan subjek-predikat dan bebas pleonasme?',
    effectiveOption: 'Edukasi perlindungan data pribadi menjadi langkah utama untuk mencegah penipuan berbasis rekayasa sosial.',
    ineffectiveOptions: [
      'Bagi seluruh pengguna dompet digital diharapkan supaya agar jangan pernah sekali-kali membagikan kode OTP.',
      'Dengan adanya edukasi keamanan digital maka dapat membuat masyarakat menjadi lebih waspada terhadap penipuan.',
      'Maraknya penipuan daring yang terjadi disebabkan oleh karena kurangnya literasi keamanan di kalangan masyarakat.',
      'Verifikasi sumber informasi adalah merupakan hal wajib dilakukan demi supaya transaksi selalu aman sekali.',
    ],
    reflectionPoint: 'Refleksi informasi: inovasi transaksi harus berjalan beriringan dengan kewaspadaan data pribadi.',
    ref: 'Kaidah Kalimat Efektif & Literasi Informasi SKD 2026',
  },
  {
    theme: 'Pelestarian Bahasa Daerah dan Bahasa Negara',
    passage:
      'Bahasa Indonesia berkedudukan sebagai bahasa negara sekaligus bahasa persatuan yang menjembatani keragaman suku di Nusantara. Sementara itu, ratusan bahasa daerah menyimpan kearifan lokal yang memperkaya khazanah budaya bangsa. Penguatan kebijakan trigatra bangun bahasa—mengutamakan bahasa Indonesia, melestarikan bahasa daerah, dan menguasai bahasa asing—menjaga keseimbangan antara identitas nasional dan daya saing global.',
    mainIdea: 'Kebijakan bahasa nasional menyeimbangkan pengutamaan Bahasa Indonesia, pelestarian bahasa daerah, dan penguasaan bahasa asing.',
    effectiveSentenceQuestion: 'Pilihlah kalimat yang paling tepat secara struktur dan ejaan:',
    effectiveOption: 'Kita wajib mengutamakan bahasa Indonesia, melestarikan bahasa daerah, dan menguasai bahasa asing secara proporsional.',
    ineffectiveOptions: [
      'Bahasa Indonesia yang mana sebagai bahasa negara harus selalu diutamakan dimana saja berada di seluruh nusantara.',
      'Untuk melestarikan bahasa daerah maka diperlukan kerjasama yang mana sinergis antara orang tua dan pihak sekolah.',
      'Penguasaan bahasa asing adalah merupakan hal penting namun jangan sampai kita melupakan bahasa daerah sendiri.',
      'Semua para generasi muda agar supaya mencintai bahasa-bahasa daerah di seluruh pelosok tanah air Indonesia.',
    ],
    reflectionPoint: 'Refleksi informasi: kecakapan global tidak boleh mengikis identitas kebahasaan nasional.',
    ref: 'Pasal 36 UUD 1945 & Kebijakan Bahasa Negara',
  },
];
