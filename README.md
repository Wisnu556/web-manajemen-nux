# Ruang Harian

> Aplikasi PWA untuk mengelola tugas, keuangan, dan agenda kegiatan. Bisa dipakai offline, dipasang di HP, dan opsional disinkronkan lewat Supabase.

## Daftar isi

- [Fitur utama](#fitur-utama)
- [Patch notes](#patch-notes)
- [Isi folder](#isi-folder)
- [Menjalankan dan memasang](#1-supaya-bisa-dibuka-dari-hp)
- [Memasang di HP](#2-memasang-di-hp-biar-seperti-aplikasi)
- [Sinkronisasi](#3-sinkronisasi-lintas-perangkat-opsional)
- [Pembaruan file dan cache](#4-kalau-mengubah-file)
- [Data pengguna](#5-data-pengguna)

## Fitur utama

- **Tugas** — catat tugas, atur prioritas dan deadline, lalu pantau progresnya.
- **Keuangan** — catat pemasukan dan pengeluaran, kelompokkan kategori, dan atur anggaran.
- **Jadwal & agenda** — kelola jadwal mingguan dan agenda kegiatan bebas seperti rapat.
- **PWA & offline** — pasang aplikasi di perangkat dan buka kembali tanpa koneksi internet.
- **Tema dan pengingat** — tersedia tema terang/gelap serta pengingat sesuai dukungan browser.
- **Sinkronisasi opsional** — hubungkan Supabase untuk mengakses data lintas perangkat.

## Patch notes

### Akses aplikasi dan pembaruan

- Path aset dan cache dibuat relatif terhadap scope service worker agar aplikasi tetap berjalan di root domain maupun subfolder GitHub Pages.
- Pembaruan aplikasi memakai strategi network-first dengan cache sebagai cadangan saat offline atau jaringan gagal.
- Instalasi service worker mewajibkan file inti, tetapi kegagalan cache ikon, font, dan aset tambahan tidak membatalkan pembaruan.
- Pemeriksaan update menghindari cache HTTP browser dan hanya dicoba saat online; versi cache aplikasi saat ini: **`v44`**.

### Antarmuka dan transisi

- Tombol mendapat umpan balik saat ditekan, dan dialog memiliki animasi saat dibuka maupun ditutup.
- Perpindahan antara Tugas, Keuangan, dan Jadwal diberi transisi serta animasi kartu bertahap.
- Headline fitur disesuaikan: Tugas — “Satu tugas dulu, lalu lanjutkan.”; Keuangan — “Setiap rupiah, punya arah.”; Jadwal — “Rencanakan harimu, jaga ritmemu.”
- Pengaturan `prefers-reduced-motion` dihormati untuk pengguna yang memilih gerakan minimal.

### Jadwal dan agenda

- Agenda menjadi kegiatan mandiri dengan nama, tanggal, dan waktu; tidak lagi terikat pada tugas.
- Data agenda lama yang berasal dari tugas dimigrasikan menjadi kegiatan agar informasinya tetap tersimpan.

### Performa dan interaksi di ponsel

- Gestur scroll pada tombol tidak lagi dianggap sebagai klik; pemilih kategori baru terbuka setelah tap selesai.
- Untuk perangkat layar sentuh, animasi dibuat lebih ringan dengan mengurangi blur, durasi, dan jeda antarkartu.
- Mode memori ringan mengurangi lapisan gradasi dekoratif dan bayangan, serta mempersingkat transisi. Mode ini memakai estimasi memori/inti CPU dari browser; RAM perangkat bisa dilaporkan sebagai nilai perkiraan.

---

## Isi folder

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Halaman aplikasi (satu-satunya halaman) |
| `style.css` | Semua tampilan: token warna, komponen, mode gelap, responsif |
| `script.js` | Semua logika: tugas, keuangan, simpan lokal, filter, tema, pengingat, sinkronisasi |
| `service-worker.js` | Mode offline + cache |
| `manifest.webmanifest` | Data aplikasi saat dipasang di HP |
| `fonts/` | Font DM Sans & Manrope (di-host sendiri, tidak perlu internet) |
| `icon.svg`, `icon-192.png`, `icon-512.png` | Ikon aplikasi |
| `supabase.sql` | Skema database kalau mau mengaktifkan sinkronisasi |

---

## 1. Supaya bisa dibuka dari HP

Service worker dan tombol "pasang aplikasi" **hanya jalan di HTTPS atau localhost**. Jadi kalau dibuka lewat IP lokal (`http://192.168.x.x`) aplikasinya tetap tampil, tapi mode offline dan install tidak aktif. Untuk pengalaman penuh, taruh di hosting HTTPS gratis.

### Cara paling cepat — Netlify Drop (tanpa terminal)

1. Buka <https://app.netlify.com/drop>
2. Seret **isi** folder `proyek iseng iseng` (bukan foldernya) ke halaman itu.
3. Setelah selesai, kamu dapat alamat seperti `https://nama-acak.netlify.app`.
4. Buka `https://nama-acak.netlify.app/` dari HP.

Halaman utama sudah memakai `index.html`, sesuai standar hosting statis.

### Cara lain — GitHub Pages

1. Buat repository baru di GitHub, unggah semua isi folder ini.
2. Masuk **Settings → Pages**, pilih branch `main` dan folder `/ (root)`, simpan.
3. Tunggu 1–2 menit, alamatnya jadi `https://username.github.io/nama-repo/`.

### Uji di komputer sendiri

```bash
python -m http.server 8765 --directory "proyek iseng iseng"
```

Lalu buka <http://127.0.0.1:8765/>. `127.0.0.1` dianggap aman, jadi service worker tetap aktif.

---

## 2. Memasang di HP (biar seperti aplikasi)

**Android (Chrome / Edge):** buka alamatnya → ketuk tombol ⤓ di kanan atas (tombol pasang muncul otomatis) → **Pasang**. Bisa juga lewat menu ⋮ → *Tambahkan ke layar utama*.

**iPhone / iPad (Safari):** buka alamatnya → ketuk ikon **Bagikan** → **Tambahkan ke Layar Utama**. Safari tidak punya tombol pasang otomatis; tombol ⤓ di aplikasi hanya jadi pengingat.

**Desktop (Chrome / Edge):** ikon pasang muncul di kanan address bar, atau menu ⋮ → *Install Ruang Harian*.

Setelah dipasang, aplikasi punya ikon sendiri, terbuka tanpa address bar, dan **tetap jalan tanpa internet**.

---

## 3. Sinkronisasi lintas perangkat (opsional)

Tanpa langkah ini aplikasi tetap berfungsi penuh, hanya datanya tersimpan di masing-masing perangkat.

1. Buat proyek di <https://supabase.com> (gratis).
2. Buka **SQL Editor**, tempel seluruh isi `supabase.sql`, lalu **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.
4. Isi keduanya di `script.js` bagian paling atas:

   ```js
   const CONFIG = {
     supabaseUrl: "https://xxxxx.supabase.co",
     supabaseAnonKey: "eyJhbGciOi...",
     ...
   };
   ```

5. Unggah ulang. Panel "Sinkronisasi" akan muncul dan kamu bisa daftar/masuk dengan email.

Kalau dua nilai itu dibiarkan kosong, panel akun otomatis disembunyikan — tidak ada tombol mati yang bikin bingung.

---

## 4. Kalau mengubah file

Naikkan `CACHE_VERSION` di `service-worker.js` setiap kali `index.html`, `style.css`, `script.js`, atau aturan cache di `service-worker.js` diubah. Tanpa itu, perangkat yang sudah pernah membuka aplikasi akan terus memakai salinan lama dari cache.

`CORE_APP_SHELL` berisi berkas wajib (`index.html`, `style.css`, dan `script.js`). Worker baru tidak akan aktif jika salah satunya gagal dimuat. Berkas tambahan seperti ikon dan font ada di `OPTIONAL_APP_ASSETS`; kegagalan memuat aset tambahan tidak akan membatalkan pembaruan worker.

Saat menambah berkas aplikasi yang wajib tersedia offline, daftarkan di `CORE_APP_SHELL`. Aset tambahan bisa didaftarkan di `OPTIONAL_APP_ASSETS`.

---

## 5. Data pengguna

Tugas disimpan di `localStorage` browser dengan kunci `ruang-tugas-items`. Menghapus data situs di browser akan menghapus semua tugas yang belum tersinkron, jadi aktifkan sinkronisasi kalau datanya penting.
