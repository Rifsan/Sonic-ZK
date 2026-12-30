/* ==========================================================================
   SONIC-ZK Static Data Registry (Early Concept)
   3-Way Asymmetric Spatial Menu + 3-Tier Adaptive Auth + Biometric Sensors
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

window.SonicZK.DATA = {
  DEFAULT_WALLET: {
    privateBalance: 1250000,
    didCommitment: "did:zk:0x94a7...e31f",
    salt: "sonic-zk-vault-salt-v1"
  },

  /* 3-Tier Adaptive Verification (replaces heavy 12-key air PIN grid) */
  AUTH_METHODS: [
    {
      id: "fingerprint",
      label: "Phone Fingerprint",
      shortLabel: "Sidik Jari HP",
      cta: "Verifikasi Sidik Jari HP",
      desc: "Memakai sensor biometrik bawaan smartphone (0 beban kamera, data tetap di Secure Enclave).",
      secretToken: "BIO-FINGERPRINT-LOCAL-OK"
    },
    {
      id: "gesture",
      label: "Secret Gesture Pattern",
      shortLabel: "Pola Gestur Rahasia",
      cta: "Kirim Pola Gestur Rahasia",
      desc: "Fallback untuk HP tanpa sensor sidik jari: cukup 3 gestur ringan (Kiri → Pinch → Kanan).",
      secretToken: "left-pinch-right"
    },
    {
      id: "clicker",
      label: "Pocket Clicker Sequence",
      shortLabel: "Tombol Saku Rahasia",
      cta: "Kirim Urutan Tombol Saku",
      desc: "Fallback kondisi gelap / tanpa kamera: tombol taktil saku (Pendek → Pendek → Tahan).",
      secretToken: "S-S-L"
    }
  ],

  GESTURE_SECRET_PATTERN: ["left", "pinch", "right"],
  CLICKER_SECRET_SEQUENCE: ["S", "S", "L"],

  FINGERPRINT_SENSORS: [
    {
      id: "capacitive",
      name: "Kapasitif (Listrik Statis)",
      short: "Kapasitif",
      detail: "Membaca perbedaan muatan elektrostatis antara puncak dan lembah kulit jari."
    },
    {
      id: "ultrasonic",
      name: "Ultrasonik (Gelombang Getaran)",
      short: "Ultrasonik",
      detail: "Memancarkan gelombang getaran frekuensi tinggi untuk memetakan kontur 3D jari; tahan jari basah."
    }
  ],

  SENSOR_COMPARISON: [
    {
      sensor: "Kapasitif (Listrik Statis)",
      principle: "Perbedaan muatan elektrostatis ridge & valley kulit",
      wetFinger: "Sensitif terhadap air / keringat berlebih",
      spoofing: "Sedang (lebih aman dari optik 2D)",
      fit: "Umum pada smartphone menengah & modul e-KTP modern"
    },
    {
      sensor: "Ultrasonik (Gelombang Getaran)",
      principle: "Pantulan gelombang getaran ultrasonik membentuk peta 3D",
      wetFinger: "Tetap akurat saat jari basah atau berkeringat",
      spoofing: "Tinggi (membaca kedalaman pori 3D)",
      fit: "Direkomendasikan untuk perangkat flagship / verifikasi utama"
    },
    {
      sensor: "Optik (Cahaya 2D)",
      principle: "Pemindaian citra permukaan jari menggunakan cahaya",
      wetFinger: "Menurun saat layar/jari lembap atau silau",
      spoofing: "Rendah pada citra 2D tanpa liveness check",
      fit: "Tidak diutamakan untuk terminal publik terbuka"
    }
  ],

  SPATIAL_DIRECTIONS: {
    left:   { label: "Left",   pan: -0.88, freq: 420, spoken: "Arah audio spasial diatur ke kiri." },
    center: { label: "Center", pan:  0.00, freq: 560, spoken: "Arah audio spasial diatur ke tengah." },
    right:  { label: "Right",  pan:  0.88, freq: 700, spoken: "Arah audio spasial diatur ke kanan." }
  },

  /* 3-Way Main Spatial Menu with Asymmetric Audio & Haptic Profiles */
  SPATIAL_MENU: [
    {
      id: "withdraw",
      dir: "left",
      dirLabel: "KIRI",
      title: "Tarik Tunai",
      shortTitle: "Tarik Tunai",
      desc: "Lanjut ke pilihan nominal penarikan (Kiri / Tengah / Kanan).",
      pan: -0.88,
      pitch: 430,
      audio: [100, 28, 15],   // [Left %, Center %, Right %]
      haptic: [100, 22, 15],  // [Left %, Center %, Right %]
      spoken: "Kiri: Tarik Tunai. Getaran kiri dominan."
    },
    {
      id: "balance",
      dir: "center",
      dirLabel: "TENGAH",
      title: "Cek Saldo Privat",
      shortTitle: "Cek Saldo",
      desc: "Membacakan saldo lewat bone-conduction; layar ATM tetap gelap.",
      pan: 0.0,
      pitch: 560,
      audio: [30, 100, 30],
      haptic: [25, 100, 25],
      spoken: "Tengah: Cek Saldo Privat. Getaran tengah dominan."
    },
    {
      id: "transfer",
      dir: "right",
      dirLabel: "KANAN",
      title: "Bayar / Transfer",
      shortTitle: "Bayar / Transfer",
      desc: "Otorisasi pembayaran merchant tanpa mengekspos PIN atau identitas.",
      pan: 0.88,
      pitch: 700,
      audio: [15, 28, 100],
      haptic: [15, 22, 100],
      spoken: "Kanan: Bayar atau Transfer. Getaran kanan dominan."
    }
  ],

  /* Reused 3-Way Spatial Mapping for Amount Selection */
  AMOUNT_OPTIONS: [
    {
      id: "amt-100",
      dir: "left",
      dirLabel: "KIRI",
      title: "Rp 100.000",
      amount: 100000,
      pan: -0.88,
      pitch: 430,
      audio: [100, 28, 15],
      haptic: [100, 22, 15],
      spoken: "Kiri: seratus ribu rupiah."
    },
    {
      id: "amt-300", dir: "center", dirLabel: "TENGAH", title: "Rp 300.000", amount: 300000,
      pan: 0, pitch: 560, audio: [30, 100, 30], haptic: [25, 100, 25],
      spoken: "Tengah, tiga ratus ribu rupiah."
    },
    {
      id: "amt-500", dir: "right", dirLabel: "KANAN", title: "Rp 500.000", amount: 500000,
      pan: 0.88, pitch: 700, audio: [15, 28, 100], haptic: [15, 22, 100],
      spoken: "Kanan, lima ratus ribu rupiah."
    }
  ],

  PAYMENT_OPTIONS: [
    {
      id: "cancel", dir: "left", dirLabel: "KIRI", title: "Batal", desc: "Akhiri tanpa pembayaran.",
      pan: -0.88, pitch: 430, audio: [100, 0, 15], haptic: [100, 0, 15],
      spoken: "Kiri, batal. Konfirmasi untuk mengakhiri sesi."
    },
    {
      id: "pay", dir: "right", dirLabel: "KANAN", title: "Bayar", desc: "Verifikasi di ponsel.",
      pan: 0.88, pitch: 700, audio: [15, 0, 100], haptic: [15, 0, 100],
      spoken: "Kanan, bayar. Lanjutkan ke verifikasi lokal."
    }
  ],

  optionsFor(phase) {
    if (phase === "payment") return this.PAYMENT_OPTIONS;
    return phase === "amount" ? this.AMOUNT_OPTIONS : this.SPATIAL_MENU;
  },

  SCENARIOS: [
    {
      id: "atm-withdraw",
      label: "ATM-SMD-04 — Tarik Tunai Nirlayar",
      merchantId: "ATM-SMD-04",
      terminalType: "ATM Kiosk Contactless (Screen A/B/C)",
      amount: 500000,
      receiptTitle: "Cash Withdrawal Authorized",
      receiptSub: "Collect your cash from the ATM slot.",
      dispenseHeadline: "Verified. Take your cash below.",
      collectLabel: "COLLECT CASH",
      slotLabel: "CASH SLOT",
      description: "Alur utama Figma: Tap NFC, pilih menu spasial 3 arah, verifikasi lokal, dan cairkan uang."
    },
    {
      id: "cafe-public", payment: true, place: "Kopi Senja",
      label: "Kafe Publik — Pembayaran Kopi",
      merchantId: "POS-KOPI-SENJA-042",
      terminalType: "POS Layar Sentuh Datar",
      amount: 45000,
      receiptTitle: "Payment Authorized",
      receiptSub: "Receipt delivered privately via eyewear.",
      dispenseHeadline: "Verified. Payment complete.",
      collectLabel: "TRANSACTION COMPLETE",
      slotLabel: "POS RECEIPT",
      description: "Tagihan kopi dari kasir. Kiri untuk batal, kanan untuk bayar."
    },
    {
      id: "minimarket", payment: true, place: "Segar Mart",
      label: "Minimarket — Belanja Harian",
      merchantId: "POS-SEGAR-MART-209",
      terminalType: "Self-Checkout Flat-Glass",
      amount: 128500,
      receiptTitle: "Checkout Authorized",
      receiptSub: "Collect your items from the bagging area.",
      dispenseHeadline: "Verified. Take your receipt.",
      collectLabel: "CHECKOUT COMPLETE",
      slotLabel: "SELF-CHECKOUT",
      description: "Tagihan belanja dari kasir. Kiri untuk batal, kanan untuk bayar."
    },
    {
      id: "insufficient-balance",
      label: "Uji Saldo Kurang — Proteksi Solvabilitas ZK",
      merchantId: "ATM-ELEKTRONIK-007",
      terminalType: "ATM Kiosk Nilai Tinggi",
      amount: 2500000,
      receiptTitle: "Authorization Declined Privately",
      receiptSub: "Balance proof failed without exposing your actual balance.",
      dispenseHeadline: "Declined. Please retry.",
      collectLabel: "NO CASH DISPENSED",
      slotLabel: "SESSION LOCKED",
      description: "Uji penolakan: saldo Rp 1.250.000 tidak mencukupi Rp 2.500.000, saldo asli tetap rahasia."
    }
  ],

  SCENE3D_STAGES: [
    {
      stage: 1,
      code: "01",
      title: "Siap Tap NFC",
      caption: "Pengguna memakai kacamata bone-conduction di depan ATM-SMD-04 (Screen A). Orang di sebelah berjarak 1,0 m."
    },
    {
      stage: 2,
      code: "02",
      title: "Tap NFC & Privasi",
      caption: "Tangan kiri menurunkan smartphone tepat ke pad NFC pada meja ATM. Layar terminal langsung terkunci ke Screen B (gelap)."
    },
    {
      stage: 3,
      code: "03",
      title: "Menu Spasial 3 Arah",
      caption: "Tangan kanan menyapu 3 sektor udara (Kiri: Tarik Tunai · Tengah: Cek Saldo · Kanan: Bayar) disertai micro-pinch dan audio bone-conduction."
    },
    {
      stage: 4,
      code: "04",
      title: "Pilih Nominal Privat",
      caption: "Di depan dada, pengguna mencubit dua kali untuk memilih Rp 300.000 di tengah. Kiri Rp 100.000 dan kanan Rp 500.000."
    },
    {
      stage: 5,
      code: "05",
      title: "Verifikasi lokal",
      caption: "Ibu jari kanan menyentuh sensor di ponsel. Garis hijau memperagakan pengiriman bukti simulasi yang terikat pada nominal, terminal, dan tantangan sesi."
    },
    {
      stage: 6,
      code: "06",
      title: "Ambil Uang di Slot",
      caption: "ATM menampilkan Screen C (Verified). Lembaran uang keluar dari slot dispenser dan digenggam tangan kanan ke dekat tubuh."
    },
    {
      stage: 7,
      code: "07",
      title: "Selesai & Uji Bystander",
      caption: "Pengguna memegang uang dan ponsel. Pengamat hanya melihat status terminal. Kebocoran suara masih perlu diukur."
    }
  ],

  TUTORIAL_STEPS: [
    {
      num: "01",
      title: "Pilih Metode Verifikasi Adaptif (Layar 02)",
      goal: "Menyesuaikan verifikasi dengan ketersediaan sensor perangkat pengguna tanpa membebani kamera untuk mengetik PIN.",
      action: "Buka Layar 02 di ponsel lalu pilih Phone Fingerprint (utama), Secret Gesture Pattern (HP tanpa sidik jari), atau Pocket Clicker Sequence (kondisi gelap).",
      proof: "Menunjukkan desain aksesibel berlapis yang aman tanpa scanner sidik jari tambahan di ATM publik.",
      ctaLabel: "Praktikkan: Layar 02",
      actionKey: "open-prefs"
    },
    {
      num: "02",
      title: "Tempel, dengar, lalu pilih arah",
      goal: "Dengarkan rincian di perangkat pribadi. ATM memakai tiga arah. Kafe dan minimarket hanya menawarkan Batal di kiri dan Bayar di kanan.",
      action: "Pilih skenario dan tekan NFC PAD. Gunakan tombol arah atau panah, lalu Spasi untuk konfirmasi. Di kasir, periksa nama toko dan jumlah sebelum verifikasi.",
      proof: "Menggantikan keypad 12 tombol yang rawan salah tekan dan berat bagi kamera Edge-AI.",
      ctaLabel: "Praktikkan: Tap NFC",
      actionKey: "start-nfc"
    },
    {
      num: "03",
      title: "Uji Privasi Orang Sebelah (1 m)",
      goal: "Bedakan suara panduan dari informasi yang tampil di terminal. Suara nyata bisa terdengar oleh pengamat.",
      action: "Beralih ke sudut pandang Orang Sebelah (1 m). Simulasi membisukan panduan dan meratakan grafik suara. Ini belum mengukur kebocoran pada perangkat.",
      proof: "Menjawab dilema aksesibilitas vs privasi (audio shoulder-surfing) pada riset Akanda dkk. (2025).",
      ctaLabel: "Praktikkan: Mode 1 m",
      actionKey: "bystander-mode"
    },
    {
      num: "04",
      title: "Verifikasi Lokal & Kirim Bukti zk-SNARK",
      goal: "Memperagakan persetujuan transaksi tanpa mengirim sidik jari, pola gestur, atau saldo asli ke ATM.",
      action: "Jalankan Demo Otomatis untuk melihat alur penuh NFC → pilih Kiri (Tarik Tunai) → Tengah (Rp 300.000) → Sidik Jari HP → Screen 04 → Screen 05 & ATM Screen C.",
      proof: "Ukuran 192 byte adalah parameter ilustratif. Simulasi tidak membuat bukti bank.",
      ctaLabel: "Praktikkan: Demo Otomatis",
      actionKey: "auto-demo"
    },
    {
      num: "05",
      title: "Uji Penolakan Saldo Kurang & Audit JSON",
      goal: "Memastikan penolakan tetap menyembunyikan nominal saldo asli pengguna.",
      action: "Pilih skenario Uji Saldo Kurang (Rp 2.500.000), jalankan otorisasi, lalu ekspor catatan anonim dari tab Audit ZK.",
      proof: "Solvency_Range_Constraint bernilai FAIL sementara saldo tetap 0 bit terekspos.",
      ctaLabel: "Praktikkan: Uji Saldo Kurang",
      actionKey: "insufficient-test"
    }
  ],

  ARCHITECTURE_LAYERS: [
    {
      id: "wearable",
      num: "LAYER 01",
      title: "Wearable Bone-Conduction & Haptik Asimetris",
      badge: "Multimodal Spatial",
      color: "#4E3342",
      summary: "Kacamata bone-conduction open-ear, array 3 zona getaran (Kiri / Tengah / Kanan), kamera wide-angle opsional untuk pola gestur singkat, dan tombol saku rahasia (Pocket Clicker).",
      specs: [
        { k: "Audio Output", v: "Konduksi tulang, kebocoran belum diukur" },
        { k: "Navigasi Utama", v: "ATM tiga arah, kasir dua arah" },
        { k: "Haptik Asimetris", v: "Dominan 100% di sisi pilihan / 15% sisi lawan" },
        { k: "Fallback Taktil", v: "Tiga titik taktil via Bluetooth ke ponsel" },
        { k: "Opsi BCI Aman", v: "EEG Headband non-invasif (overload gate)" }
      ]
    },
    {
      id: "edge-ai",
      num: "LAYER 02",
      title: "Autentikasi Adaptif 3 Lapis (Smartphone)",
      badge: "Tiered Local Auth",
      color: "#6B4C5E",
      summary: "Memprioritaskan sensor sidik jari bawaan smartphone (Kapasitif / Ultrasonik) agar beban kamera nol. Jika HP tidak mendukung, sistem otomatis beralih ke pola 3 gestur ringan atau Pocket Clicker.",
      specs: [
        { k: "Lapis 1 (Utama)", v: "Phone Fingerprint (Kapasitif / Ultrasonik)" },
        { k: "Lapis 2 (Fallback)", v: "Pola 3 Gestur (Kiri → Pinch → Kanan)" },
        { k: "Lapis 3 (Gelap)", v: "Pocket Clicker (Pendek → Pendek → Tahan)" },
        { k: "Beban Kamera", v: "0% (Fingerprint) / <30 ms (3 Gestur)" },
        { k: "Privasi Data", v: "Rancangan penyimpanan di perangkat" }
      ]
    },
    {
      id: "zk-wallet",
      num: "LAYER 03",
      title: "Dompet Kriptografis zk-SNARK",
      badge: "Zero-Knowledge",
      color: "#1F6E53",
      summary: "Otorisasi lokal hanya membuka Private Witness untuk menyusun bukti zk-SNARK 192 byte (Local match, ZKP generated, Zero biometric/PIN transmitted).",
      specs: [
        { k: "Protokol Bukti", v: "zk-SNARK (Groth16-style simulation)" },
        { k: "Private Witness", v: "Token Auth Lokal, Saldo Asli, Salt" },
        { k: "Ukuran Bukti", v: "192 byte (konstan, ringkas)" },
        { k: "Nullifier", v: "Hash unik (contoh: 7B4C…92E1) untuk simulasi penggunaan tunggal" },
        { k: "Eksposur Identitas", v: "Biometrik dan saldo tidak disertakan" }
      ]
    },
    {
      id: "pos-verifier",
      num: "LAYER 04",
      title: "Terminal ATM / POS Nirlayar (A / B / C)",
      badge: "Public Verifier",
      color: "#A83E2B",
      summary: "Terminal publik tidak memerlukan sensor sidik jari tambahan ala e-KTP; cukup NFC/BLE handshake menuju Screen B (gelap) dan Screen C (verifikasi & pencairan).",
      specs: [
        { k: "Screen A · Idle", v: "NFC Pad 01 siap mendeteksi smartphone" },
        { k: "Screen B · Privacy", v: "Input & nominal disembunyikan di layar publik" },
        { k: "Screen C · Dispense", v: "Log nullifier & pencairan tunai" },
        { k: "Modifikasi ATM", v: "Minimal (tanpa scanner biometrik publik)" },
        { k: "Anti Skimming", v: "Sidik jari tak pernah menyentuh mesin umum" }
      ]
    }
  ],

  RESEARCH_GAP: [
    {
      system: "Slide Rule (Kane dkk., ACM ASSETS 2008)",
      approach: "Audio-touch gestures di layar ponsel",
      tactileFree: "Ya (di ponsel pribadi)",
      noAudioLeak: "Tidak — rawan bocor tanpa bone-conduction",
      zeroKnowledge: "Tidak — input tidak dibuktikan secara kriptografis",
      publicPos: "Tidak dirancang untuk ATM/POS publik"
    },
    {
      system: "BrailleTouch (2012)",
      approach: "Input keypad braille multi-touch di layar kaca",
      tactileFree: "Terbatas — butuh kalibrasi posisi layar",
      noAudioLeak: "Tidak — umpan balik suara konvensional",
      zeroKnowledge: "Tidak — tidak ada bukti solvabilitas ZK",
      publicPos: "Tidak mengatasi terminal flat-glass publik"
    },
    {
      system: "Scanner Sidik Jari Publik (gaya e-KTP di ATM)",
      approach: "Sensor biometrik tambahan di terminal publik",
      tactileFree: "Ya — tanpa keypad angka",
      noAudioLeak: "Parsial — tetap perlu panduan suara",
      zeroKnowledge: "Tidak — biometrik disentuh di perangkat umum",
      publicPos: "Biaya modifikasi tinggi & risiko spoofing/skimming"
    },
    {
      system: "SONIC-ZK (Konsep Awal Ini)",
      approach: "Menu spasial 3 arah + Auth adaptif 3 lapis + zk-SNARK",
      tactileFree: "Ya — audio/getaran asimetris Kiri/Tengah/Kanan",
      noAudioLeak: "Belum diuji. Kebocoran masih mungkin terjadi.",
      zeroKnowledge: "Usulan bukti otorisasi, belum divalidasi",
      publicPos: "Ya — tanpa sensor biometrik tambahan di ATM"
    }
  ],

  BCI_COMPARISON: [
    {
      aspect: "Risiko Bedah",
      invasive: "Tinggi — operasi otak terbuka, risiko infeksi 4–5%",
      sonicZk: "Nol — 100% wearable non-invasif"
    },
    {
      aspect: "Jalur Informasi Spasial",
      invasive: "Stimulasi listrik langsung ke korteks visual",
      sonicZk: "Audio binaural + getaran asimetris Kiri/Tengah/Kanan"
    },
    {
      aspect: "Kendali Beban Kognitif",
      invasive: "Sulit disesuaikan tanpa kalibrasi ulang implan",
      sonicZk: "Headband EEG non-invasif memotong narasi saat overload (>75%)"
    },
    {
      aspect: "Perawatan & Upgrade",
      invasive: "Perlu operasi ulang jika sensor usang",
      sonicZk: "Cukup perbarui aplikasi di smartphone / ganti wearable"
    }
  ],

  CITATIONS: [
    {
      id: "akanda-2025",
      title: "SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users",
      authors: "Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025)",
      venue: "USENIX Security Symposium 2025",
      url: "https://www.usenix.org/conference/usenixsecurity25/presentation/akanda",
      summary: "Memetakan dilema aksesibilitas vs privasi pada autentikasi penyandang netra di ruang publik dan antarmuka modern."
    },
    {
      id: "who-vision",
      title: "World Report on Vision",
      authors: "World Health Organization (WHO)",
      venue: "WHO Global Publication",
      url: "https://www.who.int/publications/i/item/world-report-on-vision",
      summary: "Mencatat sedikitnya 2,2 miliar jiwa di seluruh dunia hidup dengan gangguan penglihatan jarak dekat atau jauh."
    },
    {
      id: "world-bank",
      title: "Disability Inclusion Overview",
      authors: "World Bank Group",
      venue: "Global Development Brief",
      url: "https://www.worldbank.org/en/topic/social-development/brief/disability-inclusion",
      summary: "Menyoroti pentingnya inklusi finansial dan aksesibilitas layanan publik bagi penyandang disabilitas."
    },
    {
      id: "android-local-ai",
      title: "Use a local model — Android Studio / On-Device AI",
      authors: "Android Developers Documentation",
      venue: "developer.android.com",
      url: "https://developer.android.com/studio/gemini/use-a-local-model",
      summary: "Rujukan integrasi model AI lokal di smartphone untuk inferensi cepat, privat, dan offline."
    }
  ]
};
