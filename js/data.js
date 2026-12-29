/* ==========================================================================
   SONIC-ZK Static Data Registry
   Scenarios (Default: ATM-SMD-04 Rp 500.000), Auth Methods, Spatial Keypad
   ========================================================================== */

window.SonicZK = window.SonicZK || {};

window.SonicZK.DATA = {
  DEFAULT_WALLET: {
    privateBalance: 1250000,
    demoPin: "2580",
    didCommitment: "did:zk:0x94a7...e31f",
    salt: "sonic-zk-vault-salt-v1"
  },

  AUTH_METHODS: [
    { id: "fingerprint", label: "Phone Fingerprint",        cta: "Authorize with Phone Fingerprint" },
    { id: "gesture",     label: "Secret Gesture Pattern",   cta: "Confirm Secret Gesture Pattern" },
    { id: "clicker",     label: "Pocket Clicker Sequence",  cta: "Submit Pocket Clicker Sequence" }
  ],

  SPATIAL_DIRECTIONS: {
    left:   { label: "Left",   pan: -0.82, freq: 440, spoken: "Arah audio spasial diatur ke kiri." },
    center: { label: "Center", pan:  0.00, freq: 560, spoken: "Arah audio spasial diatur ke tengah." },
    right:  { label: "Right",  pan:  0.82, freq: 680, spoken: "Arah audio spasial diatur ke kanan." }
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
      location: "Bilik ATM terbuka (orang sebelah ±1,0 m)",
      ambientNoiseDb: 54,
      description: "Alur utama sesuai desain Figma: Tap Smartphone → Privacy Mode → ZKP Handshake → Cash Dispense."
    },
    {
      id: "cafe-public",
      label: "Kafe Publik — Kopi & Roti",
      merchantId: "POS-KOPI-SENJA-042",
      terminalType: "POS Layar Sentuh Datar (Flat-Glass)",
      amount: 45000,
      receiptTitle: "Payment Authorized",
      receiptSub: "Receipt delivered privately via eyewear.",
      dispenseHeadline: "Verified. Payment complete.",
      collectLabel: "TRANSACTION COMPLETE",
      slotLabel: "POS RECEIPT",
      location: "Ruang publik padat (antrean ±0,8 m)",
      ambientNoiseDb: 62,
      description: "Pembayaran kasir kafe tanpa tombol fisik; menguji zero audio shoulder-surfing."
    },
    {
      id: "minimarket",
      label: "Minimarket — Belanja Harian",
      merchantId: "POS-SEGAR-MART-209",
      terminalType: "Self-Checkout Kiosk Flat-Glass",
      amount: 128500,
      receiptTitle: "Checkout Authorized",
      receiptSub: "Collect your items from the bagging area.",
      dispenseHeadline: "Verified. Take your receipt.",
      collectLabel: "CHECKOUT COMPLETE",
      slotLabel: "SELF-CHECKOUT",
      location: "Area kasir mandiri ramai",
      ambientNoiseDb: 68,
      description: "Transaksi cepat dengan konfirmasi micro-gesture dan umpan balik haptik."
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
      location: "Kasir / ATM uji penolakan privat",
      ambientNoiseDb: 59,
      description: "Uji penolakan: saldo Rp 1.250.000 tidak mencukupi Rp 2.500.000, saldo asli tetap rahasia."
    }
  ],

  SCENE3D_STAGES: [
    {
      stage: 1,
      code: "01",
      title: "Siap Tap NFC",
      caption: "Pengguna berdiri di depan ATM-SMD-04 (Screen A). Kacamata bone-conduction dan tongkat putih tetap siaga; orang di sebelah berjarak 1,0 m."
    },
    {
      stage: 2,
      code: "02",
      title: "Handshake NFC & Mode Privasi",
      caption: "Smartphone didekatkan ke pad NFC. Terminal otomatis berpindah ke Screen B (layar gelap) sehingga nominal dan input tidak tampil di ruang publik."
    },
    {
      stage: 3,
      code: "03",
      title: "Audio Spasial 3D & Mikro-Gestur",
      caption: "Menu angka diproyeksikan sebagai suara binaural ke telinga pengguna. Kamera kacamata membaca gestur jari di udara secara offline; orang sebelah mendengar 0 dB."
    },
    {
      stage: 4,
      code: "04",
      title: "Kirim Bukti zk-SNARK (192 Byte)",
      caption: "Dompet lokal membuktikan kecocokan PIN dan kecukupan saldo lalu mengirim bukti 192 byte ke ATM. Tidak ada PIN, saldo, atau identitas yang dikirim."
    },
    {
      stage: 5,
      code: "05",
      title: "Verifikasi & Pencairan Tunai",
      caption: "Terminal memvalidasi bukti dan menampilkan Screen C (Verified). Uang keluar di slot penarikan dan nullifier dicatat secara anonim di Audit ZK."
    }
  ],

  TUTORIAL_STEPS: [
    {
      num: "01",
      title: "Atur Preferensi Aksesibilitas",
      goal: "Menentukan cara otorisasi dan arah audio spasial pengguna sebelum bertransaksi.",
      action: "Buka layar 02 pada smartphone, pilih metode autentikasi (Fingerprint / Secret Gesture / Pocket Clicker), uji tombol Left–Center–Right, dan simpan.",
      proof: "Menunjukkan antarmuka menyesuaikan kebutuhan sensorik individu tanpa bergantung pada layar sentuh ATM.",
      ctaLabel: "Praktikkan: Layar 02",
      actionKey: "open-prefs"
    },
    {
      num: "02",
      title: "Tap NFC & Sembunyikan Layar ATM",
      goal: "Memindahkan seluruh proses input sensitif dari terminal publik ke perangkat pribadi.",
      action: "Klik NFC PAD pada ponsel atau ATM Screen A. Amati perpindahan otomatis ke Mobile 03 (layar hitam + waveform) dan ATM Screen B (Privacy Mode).",
      proof: "Mengatasi ketiadaan penanda taktil dan mencegah orang di belakang mengintip layar ATM.",
      ctaLabel: "Praktikkan: Tap NFC",
      actionKey: "start-nfc"
    },
    {
      num: "03",
      title: "Uji Privasi Audio & Mode Tanpa Lihat",
      goal: "Membuktikan tidak ada kebocoran suara ke orang di sebelah dan navigasi tetap berjalan tanpa melihat layar.",
      action: "Beralih ke Orang Sebelah (1 m) untuk mematikan audio UI dan meratakan waveform. Aktifkan Mode Uji Netra untuk menyamarkan label keypad, lalu pakai tombol Panah + Spasi.",
      proof: "Menjawab dilema aksesibilitas vs privasi (audio shoulder-surfing) pada riset Akanda dkk. (2025).",
      ctaLabel: "Praktikkan: Mode Orang Sebelah",
      actionKey: "bystander-mode"
    },
    {
      num: "04",
      title: "Jalankan Otorisasi Zero-Knowledge",
      goal: "Membuktikan otorisasi dan kecukupan dana tanpa mengirim PIN atau saldo asli.",
      action: "Klik tombol otorisasi pada Mobile 03 (atau tekan Double-Pinch/Enter setelah mengisi PIN 2580). Amati daftar periksa Screen 04 hingga tampil Screen 05 dan ATM Screen C.",
      proof: "Inspektor sirkuit menampilkan bukti 192 byte dengan eksposur 0 bit untuk PIN, saldo, dan identitas.",
      ctaLabel: "Praktikkan: Demo Otomatis",
      actionKey: "auto-demo"
    },
    {
      num: "05",
      title: "Uji Saldo Kurang & Unduh Bukti Audit",
      goal: "Memastikan penolakan transaksi tetap menjaga kerahasiaan saldo pengguna.",
      action: "Pilih skenario Uji Saldo Kurang (Rp 2.500.000), jalankan otorisasi, lalu buka tab Audit ZK untuk mengekspor log anonim berformat JSON.",
      proof: "Solvency_Range_Constraint bernilai FAIL sementara saldo asli tidak dikirim ke terminal publik.",
      ctaLabel: "Praktikkan: Uji Saldo Kurang",
      actionKey: "insufficient-test"
    }
  ],

  SPATIAL_KEYPAD: [
    { id: "1", label: "1", spoken: "satu",   row: 0, col: 0, pan: -0.82, pitch: 660, x: -0.72, y: -0.58, elev: "Atas-Kiri",   haptic: "L" },
    { id: "2", label: "2", spoken: "dua",    row: 0, col: 1, pan:  0.00, pitch: 700, x:  0.00, y: -0.68, elev: "Atas-Tengah", haptic: "C" },
    { id: "3", label: "3", spoken: "tiga",   row: 0, col: 2, pan:  0.82, pitch: 740, x:  0.72, y: -0.58, elev: "Atas-Kanan",  haptic: "R" },

    { id: "4", label: "4", spoken: "empat",  row: 1, col: 0, pan: -0.78, pitch: 520, x: -0.68, y: -0.22, elev: "Mid-Kiri",    haptic: "L" },
    { id: "5", label: "5", spoken: "lima",   row: 1, col: 1, pan:  0.00, pitch: 555, x:  0.00, y: -0.30, elev: "Mid-Tengah",  haptic: "C" },
    { id: "6", label: "6", spoken: "enam",   row: 1, col: 2, pan:  0.78, pitch: 590, x:  0.68, y: -0.22, elev: "Mid-Kanan",   haptic: "R" },

    { id: "7", label: "7", spoken: "tujuh",  row: 2, col: 0, pan: -0.72, pitch: 390, x: -0.62, y:  0.14, elev: "Bawah-Kiri",  haptic: "L" },
    { id: "8", label: "8", spoken: "delapan",row: 2, col: 1, pan:  0.00, pitch: 420, x:  0.00, y:  0.08, elev: "Bawah-Tengah",haptic: "C" },
    { id: "9", label: "9", spoken: "sembilan",row: 2, col: 2, pan: 0.72, pitch: 455, x:  0.62, y:  0.14, elev: "Bawah-Kanan", haptic: "R" },

    { id: "del",    label: "Hapus", spoken: "hapus digit", row: 3, col: 0, pan: -0.65, pitch: 265, x: -0.55, y:  0.48, elev: "Aksi-Kiri",   haptic: "L", kind: "action" },
    { id: "0",      label: "0",     spoken: "nol",         row: 3, col: 1, pan:  0.00, pitch: 300, x:  0.00, y:  0.44, elev: "Dasar-Tengah",haptic: "C", kind: "digit"  },
    { id: "submit", label: "Kirim", spoken: "kirim bukti", row: 3, col: 2, pan:  0.65, pitch: 780, x:  0.55, y:  0.48, elev: "Aksi-Kanan",  haptic: "K", kind: "confirm"}
  ],

  ARCHITECTURE_LAYERS: [
    {
      id: "wearable",
      num: "LAYER 01",
      title: "Wearable Acoustic-AR & Haptik",
      badge: "Sensory Substitution",
      color: "#4E3342",
      summary: "Bone-Conduction Eyewear ringan, Pocket Clicker taktil, kamera micro-ToF sudut lebar, 4 motor koin haptik, dan opsi headband EEG non-invasif untuk mendeteksi beban kognitif.",
      specs: [
        { k: "Audio Output", v: "Bone-Conduction 3D Binaural (0 dB leak)" },
        { k: "Keamanan Telinga", v: "Open-Ear (suara lalu lintas tetap terdengar)" },
        { k: "Kontrol Sekunder", v: "Pocket Clicker + Secret Gesture Pattern" },
        { k: "Umpan Balik Sentuh", v: "4x Coin Actuator (93%+ akurasi pola)" },
        { k: "Opsi BCI Aman", v: "EEG Headband non-invasif (overload gate)" }
      ]
    },
    {
      id: "edge-ai",
      num: "LAYER 02",
      title: "Pocket Local Edge-AI (Smartphone NPU)",
      badge: "Split-Compute Offline",
      color: "#6B4C5E",
      summary: "Model AI lokal terkuantisasi di smartphone (mengacu on-device AI pada Android Studio / NPU) memproses mikro-gestur 21 titik jari secara offline dengan latensi di bawah 30 ms tanpa mengirim video ke cloud.",
      specs: [
        { k: "Inferensi Gestur", v: "Quantized Hand-Landmark (18–28 ms)" },
        { k: "Jalur Audio Spasial", v: "Left / Center / Right Binaural HRTF" },
        { k: "Fallback Nirkabel", v: "BLE fallback otomatis bila NFC terganggu" },
        { k: "Adaptive Gating", v: "EEG > 75% → Earcon ringkas anti-overload" },
        { k: "Privasi Frame", v: "100% lokal di RAM perangkat pengguna" }
      ]
    },
    {
      id: "zk-wallet",
      num: "LAYER 03",
      title: "Dompet Kriptografis zk-SNARK",
      badge: "Privacy Proof",
      color: "#1F6E53",
      summary: "Menyimpan komitmen PIN dan saldo sebagai Private Witness. Sebelum transaksi disetujui, prover lokal menyusun bukti Zero-Knowledge 192 byte (Local match, ZKP generated, Zero PINs transmitted).",
      specs: [
        { k: "Protokol Bukti", v: "zk-SNARK (Groth16-style simulation)" },
        { k: "Private Witness", v: "PIN, Salt, Saldo Asli, Vektor Gestur" },
        { k: "Ukuran Bukti", v: "192 byte (konstan, ringkas)" },
        { k: "Nullifier", v: "Hash unik (contoh: 7B4C…92E1) anti-replay" },
        { k: "Eksposur Identitas", v: "0 bit PII ke terminal ATM/POS" }
      ]
    },
    {
      id: "pos-verifier",
      num: "LAYER 04",
      title: "Terminal ATM / POS Nirlayar (A / B / C)",
      badge: "Public Verifier",
      color: "#A83E2B",
      summary: "Terminal publik berpindah otomatis dari Screen A (Idle / Tap to Begin) → Screen B (Privacy Mode / Continue on your device) → Screen C (Cash Dispense / Verified) tanpa pernah menampilkan input PIN.",
      specs: [
        { k: "Screen A · Idle", v: "NFC Pad 01 siap mendeteksi smartphone" },
        { k: "Screen B · Privacy", v: "Input terminal dimatikan (layar gelap)" },
        { k: "Screen C · Dispense", v: "Log nullifier & slot penarikan tunai" },
        { k: "Kompatibilitas", v: "Terminal POS/ATM flat-glass eksisting" },
        { k: "Risiko Mengintip", v: "Kebal shoulder-surfing visual & audio" }
      ]
    }
  ],

  RESEARCH_GAP: [
    {
      system: "Slide Rule (Kane dkk., ACM ASSETS 2008)",
      approach: "Audio-touch gestures di layar ponsel",
      tactileFree: "Ya (di ponsel pribadi)",
      noAudioLeak: "Tidak — mudah bocor jika tanpa bone-conduction",
      zeroKnowledge: "Tidak — PIN/input masih terbuka ke OS/layar",
      publicPos: "Tidak dirancang untuk ATM/POS publik"
    },
    {
      system: "BrailleTouch (2012)",
      approach: "Input keypad braille multi-touch di layar kaca",
      tactileFree: "Terbatas — butuh kalibrasi posisi layar",
      noAudioLeak: "Tidak — umpan balik suara konvensional",
      zeroKnowledge: "Tidak — tidak ada bukti kriptografis saldo/PIN",
      publicPos: "Tidak mengatasi terminal flat-glass publik"
    },
    {
      system: "Screen Reader + Earbud Konvensional",
      approach: "Pembaca layar standar + earbud tertutup",
      tactileFree: "Rendah pada ATM kaca polos",
      noAudioLeak: "Parsial — earbud menutup suara lalu lintas (berbahaya)",
      zeroKnowledge: "Tidak — identitas & nominal dapat terekspos",
      publicPos: "Rentan audio/visual shoulder-surfing"
    },
    {
      system: "SONIC-ZK (Arsitektur Ini)",
      approach: "Bone-conduction 3D AR + Edge-AI micro-gesture + zk-SNARK",
      tactileFree: "Ya — keypad virtual 3D spasial di udara",
      noAudioLeak: "Ya — bone-conduction open-ear (0 dB publik)",
      zeroKnowledge: "Ya — PIN, saldo, dan identitas nol eksposur",
      publicPos: "Ya — NFC handshake ke ATM/POS A/B/C"
    }
  ],

  BCI_COMPARISON: [
    {
      aspect: "Risiko Bedah",
      invasive: "Tinggi — operasi otak terbuka, risiko infeksi 4–5%",
      sonicZk: "Nol — 100% wearable non-invasif (kacamata, headband, gelang)"
    },
    {
      aspect: "Jalur Masuk Informasi 3D",
      invasive: "Stimulasi listrik langsung ke korteks visual (phosphenes)",
      sonicZk: "Neuroplastisitas alami via pendengaran binaural & haptik"
    },
    {
      aspect: "Kendali Beban Kognitif",
      invasive: "Sulit disesuaikan tanpa kalibrasi ulang implan",
      sonicZk: "Headband EEG non-invasif mendeteksi overload & merampingkan audio"
    },
    {
      aspect: "Keamanan & Upgrade",
      invasive: "Perlu operasi ulang jika sensor usang",
      sonicZk: "Cukup perbarui model AI lokal di smartphone / ganti wearable"
    }
  ],

  CITATIONS: [
    {
      id: "akanda-2025",
      title: "SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users",
      authors: "Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025)",
      venue: "USENIX Security Symposium 2025",
      url: "https://www.usenix.org/conference/usenixsecurity25/presentation/akanda",
      summary: "Memetakan dilema aksesibilitas vs privasi (accessibility vs. privacy dilemma) pada autentikasi penyandang netra di ruang publik dan antarmuka modern."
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
      summary: "Menyoroti pentingnya inklusi finansial, aksesibilitas teknologi publik, dan kesetaraan sosial-ekonomi bagi penyandang disabilitas."
    },
    {
      id: "android-local-ai",
      title: "Use a local model — Android Studio / On-Device AI",
      authors: "Android Developers Documentation",
      venue: "developer.android.com",
      url: "https://developer.android.com/studio/gemini/use-a-local-model",
      summary: "Rujukan integrasi model AI lokal di smartphone untuk mendukung inferensi komputasi tingkat lanjut secara privat, cepat, dan offline."
    }
  ]
};
