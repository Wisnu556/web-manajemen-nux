# Ruang Harian

PWA untuk mengelola tugas dan keuangan pribadi: bisa dipakai offline, dipasang seperti aplikasi di HP, dan opsional disinkronkan lewat Supabase.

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

**Desktop (Chrome / Edge):** ikon pasang muncul di kanan address bar, atau menu ⋮ → *Install Kumpulan Tugas*.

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

Naikkan `CACHE_VERSION` di `service-worker.js` (misalnya `"v3"` → `"v4"`) setiap kali `index.html`, `style.css`, atau `script.js` diubah. Tanpa itu, perangkat yang sudah pernah membuka aplikasi akan terus memakai salinan lama dari cache.

Kalau menambah berkas baru (misalnya gambar), tambahkan juga ke array `APP_SHELL` di `service-worker.js`, karena hanya berkas di daftar itu yang tersedia saat offline.

---

## 5. Data pengguna

Tugas disimpan di `localStorage` browser dengan kunci `ruang-tugas-items`. Menghapus data situs di browser akan menghapus semua tugas yang belum tersinkron, jadi aktifkan sinkronisasi kalau datanya penting.
