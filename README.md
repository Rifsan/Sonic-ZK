# SONIC-ZK

Purwarupa web untuk mempelajari transaksi mandiri pengguna tunanetra. Alurnya mengikuti dokumen SONIC melalui lima langkah, yaitu tempel, dengar, pilih, verifikasi, dan otorisasi.

## Demo Langsung (GitHub Pages)

**[Klik di sini untuk membuka desain & simulasi SONIC-ZK](https://rifsan.github.io/Sonic-ZK/)** — ter-deploy otomatis dari branch `main` tanpa perlu instalasi atau server lokal.

## Menjalankan proyek

Jalankan dari direktori proyek dengan Python 3, lalu buka [aplikasi lokal](http://127.0.0.1:8765/) di browser yang mendukung WebGL 2.

```shell
python -m http.server 8765 --bind 127.0.0.1
```

Gunakan Ctrl+C untuk menghentikan server. Three.js dan model berada di direktori lokal. Modul ES dan berkas GLB memerlukan HTTP ketika membuka versi sumber.

## Simulasi transaksi

Pilih skenario sebelum menekan NFC PAD. Ikuti panduan melalui suara, teks, atau pembaca layar. Gunakan headphone untuk membedakan arah suara. Ketersediaan suara bahasa Indonesia bergantung pada browser dan sistem operasi.

| Skenario | Kiri | Tengah | Kanan |
| --- | --- | --- | --- |
| Layanan ATM | Tarik tunai | Cek saldo privat | Bayar atau transfer |
| Nominal ATM | Rp 100.000 | Rp 300.000 | Rp 500.000 |
| Kopi Senja | Batal | — | Bayar Rp 45.000 |
| Segar Mart | Batal | — | Bayar Rp 128.500 |

- Di kasir, tagihan berasal dari terminal. Pilih Bayar untuk membuka verifikasi. Tombol Batal di ponsel mengakhiri sesi tanpa debit. Pada radar dan tombol saku, pilih arah lalu konfirmasikan.
- Di ATM, cek saldo hanya membacakan jumlah pada perangkat pribadi. Tarik tunai dan transfer memiliki hasil akhir berbeda.
- Layar 02 menyediakan simulasi sidik jari, pola gestur, serta ketukan tombol saku. Tombol tiga arah di bawah radar meniru navigasi taktil melalui Bluetooth.
- Skenario saldo kurang memakai tagihan uji Rp 2.500.000. Saldo awal Rp 1.250.000 dapat dipulihkan terpisah dari reset sesi.
- Tab Arsitektur memuat tiga diagram dari SONIC untuk gestur, otorisasi dan tombol saku.

## Permainan 3D

Pilih **Main 3D** dari simulasi atau buka **Simulasi 3D** dan pilih ATM, Kafe, atau Minimarket. Ikuti petunjuk untuk mencapai jalur, maju empat langkah, dan mendekati terminal. Pilih nominal Rp 300.000 pada misi ATM, kemudian ambil uang. Di kedua kasir, periksa nama toko dan tagihan sebelum membayar. Gunakan tombol layar atau keyboard.

| Kontrol | Fungsi |
| --- | --- |
| Panah atau WASD | Bergerak, memilih arah, atau memilih tengah dengan atas dan bawah |
| Spasi | Melakukan aksi utama, mencubit, atau mengonfirmasi |
| R | Mendengarkan ulang tujuan dan petunjuk |
| Esc | Membatalkan sesi sebelum persetujuan |
| Peragaan ATM | Menampilkan tujuh tahap otomatis dengan jeda, pengaturan kecepatan, serta kamera Detail alat |

Misi menggunakan progres tersendiri selama halaman dibuka. Saldo dan Audit ZK di tab Simulasi tetap terpisah. Verifikasi permainan memakai adegan sidik jari. Pilihan verifikasi lain tersedia di simulasi transaksi.

## Implementasi dan batasan

- `js/device-rig.js` menyesuaikan posisi kacamata, manset, tangan, ponsel, dan tiga titik taktil saat ditampilkan. Koreksi gerak sendi memakai IK dua tulang. Model GLB asli tetap tersimpan.
- `js/scene3d.js` memutar tujuh klip, menyelaraskan gerak dengan aksesori dan kamera, lalu menampilkan lingkungan dari `js/locations.js`. Urutan misi dan masukan pemain ada di `js/practice.js`.
- Pengguna memberikan masukan lewat keyboard, layar sentuh, atau penunjuk. Gambar kamera, grafik getaran, biometrik, NFC, Bluetooth, EEG, serta pemrosesan lokal merupakan peragaan. Aplikasi tidak meminta sidik jari atau rekaman kamera.
- Pemeriksaan otorisasi di browser memakai data fiktif. Angka 192 byte merupakan ilustrasi. Belum ada implementasi bukti ZK produksi, integrasi bank, audit keamanan, atau uji kegunaan bersama pengguna tunanetra.
- Mode pengamat membisukan panduan. Kebocoran audio perangkat konduksi tulang masih harus diukur. Arah menu di latihan tetap agar mudah dipelajari.

## Referensi Utama

- Akanda, M. M. R. R., Lacy, A., & Saxena, N. (2025). *SoK: Inaccessible & Insecure: An Exposition of Authentication Challenges Faced by Blind and Visually Impaired Users*. USENIX Security Symposium 2025.
- World Health Organization (WHO). *World Report on Vision*.
- World Bank Group. *Disability Inclusion Overview*.
- Android Developers. *Use a local model (Android Studio / On-Device AI)*.
