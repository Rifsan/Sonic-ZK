# SONIC-ZK (Early Concept)

Purwarupa **konsep awal (*early concept*)** berbentuk simulasi aplikasi web interaktif untuk **SONIC-ZK** (*Screenless Acoustic-AR & Zero-Knowledge Payments*). Aplikasi ini menggabungkan **menu spasial 3 arah asimetris** (Kiri · Tengah · Kanan), **autentikasi lokal adaptif 3 lapis** (Sidik Jari HP, Pola 3 Gestur Rahasia, dan Tombol Saku Rahasia), **bukti kriptografis Zero-Knowledge (`192 byte`)**, serta **peraga 3D WebGL PBR** berbasis Three.js dan aset `.glb` hasil Blender 5.1.

- **Demo Langsung (GitHub Pages):** https://rifsan.github.io/Sonic-ZK/
- **Repositori:** https://github.com/Rifsan/Sonic-ZK

## Pembaruan Utama (Diskusi Tim)

1. **Menu Spasial 3 Arah Asimetris (Menggantikan Keypad 12 Tombol)**
   - **Kiri (Audio & Getaran Kiri Dominan 100% / 15%):** *Tarik Tunai* → dilanjutkan pilihan nominal 3 arah (`Rp 100.000` · `Rp 500.000` · `Rp 1.000.000`).
   - **Tengah (Audio & Getaran Tengah Dominan):** *Cek Saldo Privat* (dibacakan lewat *bone-conduction*, layar ATM tetap gelap).
   - **Kanan (Audio & Getaran Kanan Dominan):** *Bayar / Transfer*.
2. **Autentikasi Adaptif 3 Lapis (Ringan Tanpa Beban Kamera)**
   - **Lapis 1 (Utama):** *Phone Fingerprint* — memakai sensor **Kapasitif** (listrik statis) atau **Ultrasonik** (gelombang getaran) bawaan smartphone sehingga **0% beban kamera** dan bebas *skimming* perangkat publik.
   - **Lapis 2 (Fallback HP tanpa sidik jari):** *Secret Gesture Pattern* — cukup 3 gestur ringan (`Kiri → Pinch → Kanan`).
   - **Lapis 3 (Fallback kondisi gelap / tanpa kamera):** *Pocket Clicker Sequence* — urutan klik tombol saku (`Pendek → Pendek → Tahan`).
3. **Visualisasi WebGL 3D PBR (`Demo 3D`)**
   - Menggunakan **Three.js v0.170.0** lokal + karakter 3D asli ter-rig yang diekspor dari aset lokal Anda (`assets/models/user-human.glb` dan `assets/models/bystander-human.glb`) + aset industri *beveled* hasil **Blender 5.1** (`atm-kiosk.glb`, `smart-glasses.glb`, `smartphone.glb`).
   - Tanpa geometri kotak-kotak sederhana: layar ATM dan smartphone memakai *CanvasTexture* dinamis (`Screen A / B / C`), kacamata *bone-conduction* menempel pada tulang kepala, animasi *quaternion* lengan melakukan tap NFC dan gestur ke 3 kartu menu melayang, serta pencairan uang kertas dari slot ATM.

## Batasan Konsep Awal

| Komponen | Simulasi Browser (Saat Ini) | Tahap Implementasi Lanjutan |
| :--- | :--- | :--- |
| **Audio & Getaran Asimetris** | Web Audio stereo panning + bar intensitas L/C/R + `speechSynthesis` | Transduser *bone-conduction* & aktuator haptik multi-kanal fisik |
| **Biometrik & Fallback** | Simulasi sensor Kapasitif/Ultrasonik, pola 3 gestur, & *Pocket Clicker* | *BiometricPrompt* TEE nyata, Edge-AI NPU smartphone, & hardware BLE |
| **Zero-Knowledge Proof** | Simulasi 3 *constraint* berbasis SHA-256 (`192 byte`, `0 bit` bocor) | Sirkuit Groth16 / PLONK nyata & verifier *on-chain* |
| **Terminal ATM & NFC** | Layar virtual Screen A / B / C & *nonce* lokal | NFC ISO/IEC 14443 / BLE fallback pada ATM/POS fisik |

## Menjalankan Secara Lokal

> **Catatan:** Karena tab **Demo 3D** memuat model `.glb` dan modul ES Three.js, jalankan melalui server HTTP lokal (bukan double-click `file://`):

```bash
python -m http.server 8765
```
Lalu buka `http://localhost:8765/`.

## Referensi Utama

- Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025). *SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users*. USENIX Security Symposium 2025.
- World Health Organization (WHO). *World Report on Vision*.
- World Bank Group. *Disability Inclusion Overview*.
- Android Developers. *Use a local model (Android Studio / On-Device AI)*.
