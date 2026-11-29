# Audit "Anti-Slop" & Redesain v2

Audit ini menilai **redesain v1** (versi yang saat itu sudah live di Vercel). Pertanyaannya: bagian mana yang terasa "AI-generated"? Polanya generik, seragam, dan bisa ditempel ke bisnis mana pun tanpa ada yang terasa janggal. Setelah itu dijelaskan apa yang diubah.

## 1. Temuan

| # | Pola "slop" di v1 | Kenapa bermasalah | Arah perbaikan |
|---|---|---|---|
| 1 | **Ritme section seragam**: setiap section = kicker biru huruf kapital kecil → judul HURUF BESAR condensed → paragraf abu-abu | Semua section terasa sama pentingnya, sehingga mata tidak tahu harus berhenti di mana. Ini ciri paling khas template AI. | Hierarki bervariasi: ada section "pernyataan" besar, ada yang tanpa judul, ada label indeks mono kecil. Judul memakai **huruf kalimat** (sentence case). |
| 2 | **Card soup**: hampir semua konten ada di kotak gelap bersudut 22px dengan border 1px | Tidak ada fokus, dan halaman terasa seperti dashboard, bukan showroom premium. | Kartu dipakai hanya untuk item yang memang bisa diklik. Sisanya memakai garis tipis (hairline), daftar editorial, dan foto full-bleed. |
| 3 | **Satu tema gelap dari atas sampai bawah** | Monoton, dan artikel panjang melelahkan dibaca di latar gelap. | Ritme **gelap (ink) ↔ terang (paper)**. Latar gelap untuk momen brand, latar terang hangat untuk membaca, membandingkan, dan formulir. |
| 4 | **Gradien radial blur** (biru/emas) sebagai dekorasi di promo dan CTA | Dekorasi tanpa makna, khas UI generik. | Diganti foto asli dan permukaan solid. |
| 5 | **Foto palsu dari CSS**: "pratinjau kegelapan" berupa ilustrasi kota dari gradien CSS, simulator jendela gedung berupa kotak-kotak | Terlihat murah dan tidak meyakinkan untuk bisnis yang menjual hasil visual. | **Foto & video asli dealer** (diambil dari media library dan video situs lama) plus visual resmi tiap seri V-KOOL. |
| 6 | **Hanya ±15% aset situs lama dipakai** | Situs terasa kosong. | Diinventaris 458 file media + 7 video. Dipakai: foto workshop, fasad toko, **lemari trofi asli**, proyek gedung yang dikerjakan tim, coating bay, pemasangan PPF, visual kedua tiap seri, merchandise promo, dan poster HUT 25. |
| 7 | **Ikon hampir tidak ada** (hanya WA, telepon, pin, centang) | Fitur unggulan V-KOOL dibaca sebagai teks polos, sulit dipindai. | Set ikon konsisten (Lucide, stroke 1.75) untuk setiap fitur: panas, UV, silau, privasi, 7 lapis, XIR, hidrofobik, self-healing, dan lainnya. |
| 8 | **Semua tombol & chip berbentuk pill** | Pola default. | Tombol bersudut 10px, chip hanya untuk filter. |
| 9 | **Font**: Barlow Condensed huruf kapital + Inter | Kombinasi yang sangat umum dan "berteriak" di setiap judul. | **Archivo** (variabel lebar, kesan engineering/otomotif) + **IBM Plex Mono** untuk angka spesifikasi (VLT, TSER) layaknya lembar spesifikasi atau panel instrumen. |
| 10 | **Tiga warna aksen bersaing** (biru, emas, hijau) di mana-mana | Tidak ada aksen yang bermakna. | Biru = aksen brand, hijau = **hanya** tombol WhatsApp, emas = **hanya** Diamond & HUT 25. |
| 11 | **Animasi**: hanya fade-up seragam | Datar. | Gerak ringan yang bermakna: video showroom (bisa di-pause), diagram cara kerja film (IR dipantulkan, UV diblok, cahaya diteruskan), gauge spesifikasi yang terisi, angka count-up, marquee proyek, header yang hilang/muncul saat scroll, transisi antarhalaman. Semua mematuhi `prefers-reduced-motion`. |
| 12 | **CTA band identik** di akhir setiap halaman | Repetitif. | Penutup halaman disesuaikan konteks (rute ke workshop, form proyek, artikel terkait). |
| 13 | **Copy generik** ("Satu tempat untuk melindungi kaca, cat, dan kenyamanan kabin") | Bisa ditempel ke bisnis apa pun. | Copy spesifik: angka, nama seri, nama tempat (Kedungsari), dan apa yang benar-benar dilakukan di workshop. |

## 2. Keputusan: carousel?

Hero carousel yang berganti otomatis **tidak dipakai**:
- Tingkat klik slide ke-2 dan seterusnya sangat rendah, dan pesan utama terpecah.
- Gerakan otomatis mengganggu pengguna pembaca layar maupun pengguna dengan gangguan vestibular (WCAG 2.2.2).

Penggantinya:
- **Hero tunggal + video loop showroom asli** (±1 MB, di-load setelah halaman siap, ada tombol pause, dilewati bila *Save-Data* atau *reduced motion*).
- **Rail produk yang digeser pengguna** (scroll-snap, swipe di mobile, tombol ←/→ di desktop, tanpa autoplay). Rasanya seperti carousel, tapi pengguna yang memegang kendali.

## 3. Design system v2

- **Warna**: ink `#0F1215`, paper `#F2F0EB`, biru brand `#2D6A9F` (di atas paper) / `#8DBBE3` (di atas ink), WhatsApp `#0F7D43`, emas `#B8913E`. Semua pasangan teks lolos WCAG AA.
- **Tipe**: Archivo (judul ekspansi 115, berat 750) + Archivo body 17px + IBM Plex Mono untuk label dan angka. Skala fluid `clamp()`, judul sentence case.
- **Grid**: kontainer 1240px, gutter fluid 20–48px, banyak ruang kosong, garis 1px sebagai pemisah.
- **Gerak**: durasi 200–600ms, easing `cubic-bezier(.2,.7,.2,1)`. Hanya `transform` dan `opacity`, dan semuanya dimatikan saat *reduced motion*.

## 4. Fase pengerjaan

1. **Fase 1:** audit ini, inventaris aset (foto, still dari video, loop hero), set ikon, dan design tokens.
2. **Fase 2:** design system CSS, header/footer/navigasi, dan beranda.
3. **Fase 3:** halaman produk, Diamond, dan layanan.
4. **Fase 4:** tentang, portofolio, blog dan artikel, kontak, polish motion, lalu QA (aksesibilitas, performa, responsif).

---

## 5. Hasil & verifikasi

**Aset yang sekarang dipakai:**
- 19 foto asli dealer yang diambil dari video situs lama: fasad, showroom, lemari trofi, coating bay, proyek gedung & apartemen, PPF.
- 13 foto pilihan dari media library.
- 6 visual kedua per seri produk.
- 1 loop video hero.
- Aset v1 yang sudah digantikan (22 file) dihapus.

**Komponen baru:**
- Hero video asli dengan tombol jeda.
- Marquee proyek.
- Diagram animasi cara kerja film.
- Matriks fitur berikon (teknologi V-KOOL, PPF, gedung).
- **"Mulai dari kebutuhan"**: 3 situasi → seri yang direkomendasikan.
- Rail produk yang dikendalikan pengguna, plus bar tingkat gelap dan meter spesifikasi.
- Gauge spesifikasi beranimasi.
- Simulator gelap/terang berbasis foto asli.
- Mosaik foto workshop dan statistik count-up.
- Progress bar baca dan daftar isi aktif di artikel.

**Verifikasi otomatis (Playwright, 37 halaman, desktop 1440 + iPhone 13 + 320/390/768 px):**
- Tanpa error JS, tanpa link internal rusak, tanpa scroll horizontal.
- Satu H1 per halaman, semua gambar punya `alt` serta `width`/`height`, tanpa ID ganda, JSON-LD valid.
- Kontras AA di semua teks yang diperiksa. Satu-satunya pengecualian adalah tautan navigasi transparan di atas foto hero; skrip tidak bisa membaca foto, jadi bagian itu dicek manual dan terbaca jelas.
- Fungsi: video diputar dan bisa dijeda, tidak diunduh saat *reduced motion*; header hide/show; rail prev/next; count-up dan gauge berakhir di nilai yang benar; filter dan sortir tabel; form → WhatsApp.
