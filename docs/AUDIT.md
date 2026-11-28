# Audit UI/UX & Teknis: surabaya-vkool.com

Tanggal audit: 28 November 2026. Situs yang diaudit adalah `https://surabaya-vkool.com/` (WordPress 7.0.9 + Elementor 4.4.1). Halaman yang diperiksa: beranda, `/produk/`, `/v-kool-70/`, `/v-kool-40/`, `/v-kool-30/`, `/v-kool-10/`, `/v-kool-vip/`, `/v-kool-x15/`, `/v-kool-x05/`, `/diamond/`, `/tentang/`, `/penghargaan/`, `/contact/`, `/promo-vkool-surabaya/`, `/coating/`, `/ppf/`, `/kaca-film-arsitektur/`.

Cara audit: HTML diunduh lalu dianalisis, situs dirender dengan Chromium (desktop 1440×900 dan iPhone 13), kontras warna dihitung dari computed style, dan setiap aset diukur ukurannya.

---

## Ringkasan eksekutif

Ini bisnis lokal yang kuat: dealer resmi sejak 2000, lokasi jelas, ulasan pelanggan bagus, dan produk bermerek global. **Situsnya justru menutupi kekuatan itu.** Ada lima masalah terbesar:

1. **Halaman sangat berat.** Beranda memuat sekitar **33 MB (desktop) hingga 56 MB (mobile)**. Penyebab utamanya tiga video MP4 sebesar 10,5 MB, 6,6 MB, dan 5,0 MB. Di koneksi seluler Indonesia, hero tampil kosong selama beberapa detik. Di screenshot desktop kami, area hero masih **putih total** saat halaman selesai load.
2. **Teks hero putih di atas latar putih.** Judul hero, "Get Promo NOW!", dan "Produk Kami" diberi warna putih di atas latar yang bergantung pada video atau gambar. Selama media belum termuat, rasio kontrasnya **1:1**, artinya teks tidak terlihat sama sekali.
3. **Pesan promo saling bertentangan.** Dalam satu sesi, pengunjung melihat empat versi promo: "FREE Mug, Premium Car Seat, Car Wash, Coating", "Diskon 30% + Cashback Rp250.000", "Potongan harga + Free Car Wash", dan di halaman promo "Potongan 8% s/d Rp500.000" lengkap dengan countdown timer. Ini mengikis kepercayaan.
4. **Jalur konversi tidak fokus.** CTA utama berganti-ganti antara "Get Promo NOW!", "Hubungi kami sekarang!" (sebagian ke WhatsApp, sebagian ke Linktree), dan "Dapatkan Penawaran terbatas!" (`href="#"`, tidak ke mana-mana). Ada pula empat nomor marketing tanpa panduan nomor mana yang harus dihubungi.
5. **Informasi untuk memutuskan pembelian tersebar.** Spesifikasi VLT/TSER hanya ada di halaman produk masing-masing. Tidak ada perbandingan, tidak ada panduan memilih tingkat gelap, dan `/produk/` hampir kosong.

---

## Design critique (kerangka: first impression → usability → hierarchy → consistency → accessibility)

### 1. First impression (2 detik pertama)

- **Desktop:** dari atas ke bawah terlihat topbar biru, navbar hitam, bar promo biru, lalu **ruang putih kosong selebar layar** (hero video belum tampil) dan ikon WhatsApp melayang. Tujuan halaman tidak terbaca.
- **Mobile:** headline "UNTUK SETIAP PEMASANGAN FULL KACA FILM V-KOOL" ditulis dalam huruf kapital condensed yang sangat besar dan dipotong oleh tombol slider kiri/kanan. Teks "FREE Mug, Premium Car Seat…" berwarna biru di atas foto yang sibuk, sehingga sulit dibaca.
- **Emosi yang muncul:** ramai dan "jualan", tidak premium. Ini bertolak belakang dengan positioning "Gold Class Expertise" dan "Kaca Film untuk Para VIP".

### 2. Usability

| Temuan | Tingkat | Rekomendasi |
|---|---|---|
| Hero berupa slider video 3 slide (±22 MB), konten tidak tampil sebelum video termuat | 🔴 Kritis | Ganti dengan satu gambar hero WebP (<100 KB) dan latar gradien cadangan. Video cukup diputar on-demand (klik untuk memutar). |
| CTA "Dapatkan Penawaran terbatas!" memakai `href="#"` | 🔴 Kritis | Semua CTA diarahkan ke WhatsApp dengan pesan yang sudah diisi sesuai konteks. |
| Empat promo berbeda di beranda dan halaman promo, plus countdown timer yang terus berulang | 🔴 Kritis | Satu promo aktif, satu pesan, disertai S&K dan periode. Hapus countdown palsu karena berisiko secara kepercayaan dan perlindungan konsumen. |
| Menu "Bangunan" memakai `href="#"` | 🟡 Sedang | Jadikan link ke halaman Kaca Film Gedung. |
| Empat nomor "Marketing 1–4" tanpa konteks | 🟡 Sedang | Tampilkan satu nomor utama di semua CTA. Nomor lain tetap dicantumkan di bagian kontak dengan format yang jelas (0813-xxxx-xxxx). |
| Formulir kontak butuh JavaScript, dan formulir newsletter tidak memberi nilai yang jelas | 🟡 Sedang | Ganti dengan form ringkas yang membuka WhatsApp dengan pesan otomatis. Newsletter dihapus. |
| Tidak ada perbandingan produk. Pengguna harus membuka 8 halaman untuk membandingkan VLT/TSER | 🟡 Sedang | Sediakan grid perbandingan dengan filter Terang/Sedang/Gelap dan pratinjau tingkat gelap. |
| Tidak ada jam operasional | 🟡 Sedang | Tambahkan jam buka di kontak, footer, dan schema `openingHours`. |
| Section "Produk Kami" tampil dua kali berturut-turut dengan isi yang sama | 🟢 Minor | Gabungkan. |
| Halaman `/produk/` dan `/penghargaan/` hampir kosong | 🟢 Minor | Isi atau gabungkan ke halaman lain. |

### 3. Visual hierarchy

- **Yang pertama menarik mata:** bar promo biru dan ikon WhatsApp. Seharusnya yang pertama terlihat adalah *nilai utama* (kabin sejuk, produk asli, dealer resmi), baru kemudian CTA.
- **Alur baca:** terputus-putus. Promo → produk (Coating/Kaca Film/PPF) → promo lagi → produk unggulan → promo HUT → galeri → testimoni → blog → CTA → newsletter. Promo muncul **3 kali** dan memotong narasi.
- **Penekanan:** H1 dipakai **4 kali** di beranda ("UNtuk setiap pemasangan", "DAPATKAN PROMO TERBATAS", "Produk Unggulan v-KOOL", "MERAYAKAN HUT…"). Akibatnya tidak ada satu judul yang dominan, dan SEO ikut lemah.
- **Ruang kosong:** jarak antar-section tidak konsisten. Kartu testimoni di desktop memakai teks abu-abu yang sangat tipis di atas putih.

### 4. Consistency

| Elemen | Masalah | Rekomendasi |
|---|---|---|
| Tipografi | **6 keluarga font**: Play, Mohave, Montserrat, Nunito Sans, Poppins, dan system font | Cukup 2: display condensed (Barlow Condensed) dan body (Inter) |
| Bahasa | Indonesia dan Inggris dicampur ("Get Promo NOW!", "This Month Promo !", "Best Performance", "How to Claim the Promo?") dengan tanda baca yang tidak rapi ("UNtuk", "Promo !") | Seluruhnya Bahasa Indonesia yang rapi. Istilah teknis (VLT, TSER) tetap dipakai, tapi dijelaskan |
| Warna | Biru brand #5288B5 dipakai untuk teks, tombol, dan latar sekaligus. Ada juga biru muda #6EC1E4 dan transparan #188EF0/50% | Token warna dengan peran yang jelas (aksen teks, latar tombol, permukaan) |
| Komponen | Tombol beragam bentuk (pill, kotak, link teks bergaris bawah), kartu produk punya 3 gaya berbeda | Satu sistem tombol (primary WA, ghost, outline, gold) dan satu pola kartu |
| Konten | Testimoni menyebut "solargard black phantom", **merek kompetitor** | Hapus dari situs |
| Copyright | "Copyright 2024" | Tahun dinamis |
| Penamaan | "VKIO" di halaman V-KOOL 10 (salah ketik), "V-Kool" / "V-KOOL" / "VKOOL" / "v-KOOL" | Seragamkan menjadi **V-KOOL** |

### 5. Accessibility (WCAG 2.1 AA)

- **Kontras warna:**
  - Teks putih di atas biru brand #5288B5 (nomor telepon topbar, tombol "Hubungi Kami") **3,66–3,79:1 → gagal** untuk teks normal (minimal 4,5:1).
  - Teks biru #5288B5 di atas putih ("KEDUNGSARI", "This Month Promo") 3,79:1 → gagal untuk teks normal.
  - Putih di atas #6EC1E4 ("Hubungi kami sekarang!", 14px) **2,02:1 → gagal**.
  - Spesifikasi produk putih di atas biru transparan **3,41:1 → gagal**.
  - Teks hero putih bergantung pada video. Tanpa media kontrasnya **1:1**.
- **Target sentuh:** di mobile ada **206** elemen interaktif yang lebih kecil dari 44×44 px (desktop: 58).
- **Alt text:** **23 dari 23 gambar** di beranda tidak punya alt text.
- **Bahasa dokumen:** `lang="en-US"`, padahal kontennya Bahasa Indonesia. Pembaca layar akan salah melafalkan. `og:locale` juga `en_US`.
- **Struktur:** 4 H1, dan heading H2 dipakai untuk nomor telepon dan alamat.
- **Hal positif:** sudah ada skip link "Skip to content" dan viewport meta.

### Yang sudah baik

- Proposisi bisnis kuat: dealer resmi **sejak 2000**, merek global, workshop sendiri dengan coating bay dan ruang tunggu.
- **Ulasan pelanggan asli yang spesifik** (teknisi, kerapian, ruang tunggu, "terjamin ori"). Ini bukti sosial yang sangat berharga.
- Data teknis produk lengkap (VLT, VLR, TSER, UV) di halaman produk.
- WhatsApp sudah dipakai sebagai kanal utama, dan itu tepat untuk pasar Surabaya.
- Foto workshop asli (coating bay, area detailing) memberi kesan premium.
- Ada FAQ di halaman promo dan info penting "bisa dipasang saat hujan".

---

## Performa & teknis

| Metrik (beranda) | Situs lama | Redesain |
|---|---|---|
| Total transfer (desktop) | ~33 MB | ~0,14 MB di atas fold, ~0,8 MB semua gambar |
| Total transfer (mobile) | ~56 MB | ~0,1 MB di atas fold |
| Jumlah request | 23–59 (tanpa pihak ketiga yang terblokir di lingkungan uji) | 13–14 |
| Elemen DOM (mobile) | 2.671 | ±550 |
| Tag `<script>` | 39 (jQuery, Swiper, Elementor, ElementsKit, Happy Addons, Essential Addons, GA, Meta Pixel) | 1 file JS, ±5 KB, `defer` |
| Tag `<style>` inline | 14 | 1 file CSS |
| Font | 6 keluarga | 2 keluarga |
| Gambar tanpa lazy-load | 10 dari 23 | Semua di bawah fold `loading="lazy"`, hero `fetchpriority="high"` |
| Format gambar | PNG 300–430 KB per gambar produk | WebP 6–96 KB dengan `srcset` |

Aset terberat: `V-Kool-conv.mp4` 10,5 MB, `IMG_7587.mp4` 6,6 MB, `IMG_7582.mp4` 5,0 MB, `vk10-2048x968.png` 435 KB, `vk10-1536x726.png` 400 KB, `IMG_9130.jpg` 380 KB.

Plugin page-builder bertumpuk: **Elementor + ElementsKit + Happy Elementor Addons + Essential Addons**. Masing-masing memuat CSS/JS sendiri. Ini sumber utama bloat.

## SEO

| Item | Situs lama | Rekomendasi (sudah diterapkan di redesain) |
|---|---|---|
| `<html lang>` | `en-US` | `id` |
| Title | "V-KOOL Kaca Film - Dealer Resmi V-KOOL di Surabaya" (cukup baik) | "Kaca Film V-KOOL Surabaya — Dealer Resmi Kedungsari sejak 2000" |
| Meta description | Terpotong di "…ratusan ribu pelanggan..." | 155 karakter, mengandung layanan + CTA |
| H1 | 4 buah | 1 buah |
| Schema | `Organization` + **`Person`** (salah tipe), tanpa alamat | `AutomotiveBusiness` dengan alamat, telepon, `sameAs`, ditambah `FAQPage` |
| OG image | Logo persegi 1024×1024 | Gambar 1200×630 khusus berbagi |
| `og:video` | 3 MP4 + 1 YouTube (berat, tidak perlu) | Dihapus |
| `twitter:data1` | "Written by vkool-sby.com", "4 minutes" (sisa template artikel) | Dihapus |
| Google Search Console | Meta verifikasi ditulis **dua kali** | Cukup sekali |
| Alt text | 0/23 | Semua gambar diberi alt deskriptif |

Peluang konten SEO lokal: halaman per layanan ("kaca film mobil Surabaya", "kaca film gedung Surabaya", "PPF Surabaya", "coating mobil Surabaya"), halaman perbandingan produk, dan artikel blog yang menautkan ke halaman layanan.

---

## Arah redesain

**Positioning:** *premium, tenang, bisa dipercaya.* Kesannya seperti showroom otomotif, bukan brosur diskon.

### Prinsip
1. **Satu tujuan per layar, satu CTA utama.** Konversi = chat WhatsApp. Tombol hijau WhatsApp konsisten di header, hero, kartu produk, promo, form, dan bar aksi mobile.
2. **Bantu memutuskan, bukan hanya menjual.** Pengguna bingung "seberapa gelap?" dan "seberapa sejuk?". Karena itu dibuat filter tingkat gelap, pratinjau visual kegelapan (overlay = 1 − VLT), bar VLT/TSER, glosarium istilah, dan contoh kombinasi depan/samping/belakang.
3. **Kepercayaan lebih dulu, promo kemudian.** Dealer resmi sejak 2000, teknologi XIR (Silicon Valley/Dresden), merek Eastman, ulasan asli. Promo cukup tampil sekali sebagai section tersendiri plus bar pengumuman yang bisa ditutup.
4. **Mobile-first & cepat.** Bar aksi di area jempol (Telepon · WhatsApp · Rute), target sentuh ≥44 px, input 16px (tanpa auto-zoom iOS), hero tanpa video.
5. **Aksesibel secara default.** Kontras AA di seluruh halaman, satu H1, landmark, skip link, `aria-expanded` di menu, `aria-pressed` di filter, `aria-live` untuk hasil filter, `prefers-reduced-motion`, fokus terlihat jelas.

### Struktur halaman baru (beranda)
1. Bar pengumuman promo (bisa ditutup, diingat per pengunjung)
2. Header sticky: logo, 6 menu, CTA "Konsultasi gratis"
3. **Hero:** "Kabin sejuk, pandangan tetap jernih." + manfaat terukur + 2 CTA + 3 alasan percaya
4. Strip angka: 25 tahun · 98% IR · 99% UV · 7 lapisan
5. Layanan: Kaca Film Mobil · Gedung · PPF · Coating
6. **Pemilih produk:** filter Terang/Sedang/Gelap, 7 seri dengan data resmi, Diamond Series, kombinasi rekomendasi, glosarium
7. Promo HUT ke-25 (satu pesan + S&K)
8. Tentang & teknologi
9. Cara kerja 4 langkah
10. Ulasan pelanggan (6 ulasan, tanpa yang menyebut kompetitor) + link ke Google
11. FAQ (`<details>`, tanpa JS)
12. Kontak: alamat + rute, 4 marketing sebagai tombol WA, email, **form → WhatsApp**
13. Footer + bar aksi cepat mobile

### Design tokens
- **Warna:** ink #0B0E12 (latar), #11151A (section raised), #171C22 (kartu); teks #F2F4F7 / muted #A9B3BE; brand #5288B5 (asli) dengan turunan #8DBBE3 (aksen teks) dan #2B5F8C (latar tombol); gold #D4B26A (aksen "Gold Class"); WhatsApp #0F7D43 (teks putih 5,3:1).
- **Tipe:** Barlow Condensed 600/700 (display, menggemakan gaya condensed lama tapi lebih rapi) + Inter 400/500/600 (body). Skala fluid dengan `clamp()`.
- **Spasi:** basis 4px, jarak section fluid 64–112px. **Radius:** 8 / 14 / 22px.

---

## Roadmap rekomendasi

**Fase 1, quick wins di WordPress yang sekarang (1–2 hari)**
- Hapus slider video hero dan ganti dengan gambar WebP. Kompres seluruh PNG ke WebP.
- Satukan promo dan hapus countdown timer.
- Perbaiki `lang="id"`, satu H1, alt text, dan link `href="#"`.
- Hapus testimoni yang menyebut kompetitor, perbaiki salah ketik "VKIO", perbarui copyright.
- Ganti schema `Person` menjadi `AutomotiveBusiness` (Rank Math → Local SEO).

**Fase 2, rebuild (1–3 minggu)**
- Pakai redesain di repo ini sebagai dasar. Pilihannya: (a) static site / Astro di hosting murah (Cloudflare Pages / Netlify), atau (b) tema WordPress ringan (block theme) tanpa Elementor dan add-on.
- Halaman per produk dari satu template (data VLT/TSER dari satu sumber).
- Halaman layanan: Kaca Film Gedung, PPF, Coating, masing-masing dengan foto hasil kerja asli.
- Halaman portofolio berupa galeri foto asli + lightbox ringan.

**Fase 3, optimasi berkelanjutan**
- Pasang GA4 event `wa_click` (hook sudah ada di `main.js`, dengan `data-wa-source` per tombol) untuk mengetahui CTA mana yang paling menghasilkan chat.
- Tampilkan rating Google Business Profile (angka asli) di hero.
- Uji A/B headline hero dan teks CTA.

## Data yang perlu dikonfirmasi pemilik bisnis

- **Jam operasional** (tidak tercantum di situs lama).
- **Promo aktif yang benar** dan periodenya. Redesain memakai "HUT ke-25: diskon hingga 30% + cashback Rp250.000 + free car wash & coating kaca depan" dari beranda.
- **Garansi resmi** per produk (satu ulasan menyebut "garansi 5 tahun", tapi tidak ada info resmi di situs).
- Rating & jumlah ulasan Google.
- Spesifikasi V12 Diamond / Diamond Plus (tidak ada angka di situs lama).
- Lisensi foto stok (beberapa file bernama "…-utc", pola penamaan Envato Elements). Pastikan lisensinya masih aktif.

---

## Sebelum & sesudah

| | Sebelum | Sesudah |
|---|---|---|
| Desktop | ![Sebelum, desktop](screenshots/before-desktop.webp) | ![Sesudah, desktop](screenshots/after-desktop.webp) |
| Mobile | ![Sebelum, mobile](screenshots/before-mobile.webp) | ![Sesudah, mobile](screenshots/after-mobile.webp) |

---

## Fase 2: halaman produk & kontak

### Masalah di halaman lama
- **Halaman produk (`/v-kool-70/` dst.)**: blok konten yang sama tampil **dua kali** di satu halaman (hero, deskripsi, dan spesifikasi berulang). Spesifikasi berupa teks lepas tanpa konteks ("makin kecil makin gelap?"). Tidak ada perbandingan dengan seri lain, dan satu-satunya CTA "Konsultasikan dengan kami" tidak menyebut produk.
- **`/produk/`**: hanya berisi tiga gambar ("KACA FILM by", "V-KOOL 15", "ULTIMATE SOLITAIRE") tanpa daftar seri lengkap. Nama "V-KOOL 15" dan "Ultimate Solitaire" tidak cocok dengan menu.
- **`/diamond/`**: tidak ada angka spesifikasi, dan teks terpotong di tengah kalimat.
- **`/contact/`**: form email butuh JavaScript ("Please enable JavaScript…" muncul dua kali), tombol "VKOOL 1–4" tanpa nomor, tidak ada jam buka, tidak ada peta.

### Solusi
| Halaman | Yang dibuat |
|---|---|
| Detail produk (7) | Satu template dari `data/products.json`. Berisi breadcrumb, H1 nama produk, chip spesifikasi, CTA WhatsApp "Tanya harga {produk}", kartu spesifikasi dengan bar dan penjelasan singkat, **slider simulasi dengan/tanpa film** berbasis VLT, keunggulan, "Umumnya dipilih untuk", tabel perbandingan dengan seri terdekat, promo, dan navigasi ke seri lain. JSON-LD `Product` + `BreadcrumbList`. |
| `/produk/` | Filter Terang/Sedang/Gelap + kartu semua seri, **tabel perbandingan yang bisa diurutkan** (`aria-sort`, diumumkan ke pembaca layar), contoh kombinasi kaca, dan glosarium. JSON-LD `ItemList`. |
| `/diamond/` | Hero gold, pilihan Diamond / Diamond Plus, keunggulan, dan catatan jujur bahwa spesifikasi detail tersedia di showroom. |
| `/contact/` | Tiga saluran (WhatsApp sebagai yang utama, telepon, email), **form → WhatsApp** dengan pilihan produk, tanggal rencana datang, dan marketing tujuan, alamat + rute, jam operasional (dari `data/site.json`), tim marketing dengan nomor lengkap, media sosial, serta **peta Google yang dimuat hanya saat diminta** (hemat data dan privasi). JSON-LD `ContactPage` dengan `ContactPoint` per marketing. |

Semua halaman sudah diverifikasi di desktop (1440px), iPhone 13, dan lebar 320–768px. Hasilnya: tanpa error JavaScript, tanpa link internal rusak, tanpa scroll horizontal, kontras AA, satu H1 per halaman, dan JSON-LD valid.

---

## Fase 3: halaman layanan

### Masalah di halaman lama
- **`/ppf/`**: tabel hasil uji performa berupa **gambar**, sehingga tidak terbaca mesin pencari maupun pembaca layar. Ada sisa teks hukum dari materi brand ("© 2018… Jaguar image is used with permission…"), dan bahasa Inggris dicampur ("Performance Properties", "is engineered to provide…"). Bagian proses instalasi hanya berupa video.
- **`/coating/`**: judul "Coating By" terpotong (logo VProTec dipakai sebagai bagian kalimat). Manfaatnya bagus tapi tampil sebagai daftar polos.
- **`/kaca-film-arsitektur/`**: menu "Bangunan" di situs lama memakai `href="#"`, jadi halaman ini hampir tidak bisa ditemukan dari navigasi. Selain itu tidak ada foto proyek gedung dan videonya berat.

### Solusi
| Halaman | Yang dibuat |
|---|---|
| `/ppf/` | Hero dengan foto pemasangan asli, 6 teknologi dengan ikon (Aqua-Coat, Tru-Heal, Stain Shield, Solvent-Guard, Colour-Protect, Opti-Clear), **tabel uji performa sebagai HTML** (diterjemahkan ke Bahasa Indonesia, standar ASTM/SAE tetap dicantumkan), dan 4 langkah pengerjaan. |
| `/coating/` | Hero foto coating bay asli + logo VProTec, diagram **tanpa vs dengan coating**, 7 manfaat dalam bentuk checklist, dan proses pengerjaan. |
| `/kaca-film-arsitektur/` | **Simulator jendela** dengan/tanpa V-KOOL 70 sebagai pengganti foto yang belum tersedia, logo iQUE, 4 manfaat, studi kasus apartemen V-KOOL 70, jenis bangunan yang cocok, dan proses yang diawali survei. |

Semua halaman layanan punya CTA WhatsApp dengan pesan sesuai layanan, tombol "Isi form penawaran" yang membuka form kontak dengan layanan sudah terpilih, tautan ke layanan lain, JSON-LD `Service` + `BreadcrumbList`, dan footer dengan kolom Layanan. URL lama (`/ppf/`, `/coating/`, `/kaca-film-arsitektur/`) tetap dipakai.

**Perlu dari pemilik bisnis:**
- Foto proyek kaca film gedung asli, untuk menggantikan simulator.
- Konfirmasi langkah pengerjaan PPF dan coating. Langkah ini disusun dari praktik umum karena situs lama hanya menampilkan video.
- Pilihan paket atau area PPF (full body, front, dll.), bila ada.

---

## Fase 4: Tentang, Portofolio, Blog

### Masalah di halaman lama
- **`/tentang/`**: hanya dua paragraf. **`/penghargaan/`** hanya judul + 7 logo tanpa keterangan apa pun.
- **`/portfolio/`**: 30 foto 232×232 px. Nama proyek dan seri film **tertulis di dalam gambar**, jadi tidak bisa dicari, dibaca pembaca layar, maupun diindeks Google. Tidak ada filter.
- **`/blog-posts/`**: kartu artikel di beranda tampil hitam (gambar gagal dimuat). Ada tombol "Load More" berbasis JavaScript, judul ditulis HURUF BESAR SEMUA, dan penulisan merek tidak konsisten ("V-Kool", "Vkool", "V-KOOL").

### Solusi
| Halaman | Yang dibuat |
|---|---|
| `/tentang/` | Hero, angka (sejak 2000, 25 tahun, 7 seri, 4 layanan), workshop dengan 2 foto asli, merek V-KOOL & teknologi XIR, **penghargaan dengan keterangan** (`#penghargaan`, `/penghargaan/` di-redirect ke sini), ulasan, tautan lanjutan. JSON-LD `AboutPage`. |
| `/portfolio/` | 30 proyek dengan **nama, lokasi, jenis bangunan, dan seri film sebagai teks HTML** (ditranskripsi dari gambar; caption di gambar dipotong), filter per seri (70, 40, VIP, iQUE 53, iQUE 73, X05/X15), angka ringkas, CTA proyek. |
| `/blog/` | Artikel terbaru sebagai featured, filter topik (Kaca film / PPF / Coating), 19 kartu artikel yang seluruh areanya bisa diklik. `/blog-posts/` di-redirect ke sini. |
| 20 artikel | **Dimigrasi dari WordPress ke URL yang sama**: HTML dibersihkan (tanpa class/div Gutenberg), H1 di dalam konten diturunkan jadi H2, link internal ditulis ulang ke halaman baru, judul huruf besar dinormalkan, merek diseragamkan jadi "V-KOOL". Ditambah daftar isi otomatis (sticky di desktop), estimasi waktu baca, CTA WhatsApp sesuai topik, tombol bagikan via WhatsApp, 3 artikel terkait, dan JSON-LD `BlogPosting`. |

Tambahan: navigasi utama menjadi Layanan · Produk · Portofolio · Tentang · Blog · Kontak (Promo tetap lewat bar pengumuman, FAQ di footer). Beranda mendapat section 3 artikel terbaru. `sitemap.xml` (37 URL) dan `robots.txt` dibuat otomatis.

**Catatan kejujuran konten:** portofolio adalah proyek gedung yang **memakai kaca film V-KOOL/iQUE** (sebagian besar di Jakarta), bukan otomatis proyek yang dikerjakan V-KOOL Kedungsari. Halaman menuliskannya demikian. Penghargaan juga diberi label sebagai **penghargaan merek V-KOOL secara global**. Bila ada proyek gedung yang dikerjakan langsung di Surabaya/Jawa Timur, sebaiknya ditambahkan sebagai prioritas.

**Perlu dari pemilik bisnis:** foto portofolio resolusi lebih tinggi (yang sekarang hanya 232 px), foto proyek lokal Surabaya, dan konfirmasi daftar penghargaan yang ingin ditampilkan.
