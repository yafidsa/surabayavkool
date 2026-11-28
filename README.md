# V-KOOL Kedungsari Surabaya: Redesain

Redesain [surabaya-vkool.com](https://surabaya-vkool.com/) berdasarkan audit UI/UX dan teknis. Hasilnya situs statis yang cepat dan aksesibel.

- **Audit lengkap:** [`docs/AUDIT.md`](docs/AUDIT.md)

## Halaman

| URL | Isi |
|---|---|
| `/` | Beranda |
| `/produk/` | Semua produk: filter tingkat gelap + tabel perbandingan yang bisa diurutkan |
| `/v-kool-70/`, `/v-kool-40/`, `/v-kool-30/`, `/v-kool-x15/`, `/v-kool-vip/`, `/v-kool-10/`, `/v-kool-x05/` | Detail produk: spesifikasi, slider simulasi dengan/tanpa film, keunggulan, perbandingan seri terdekat |
| `/diamond/` | V12 Diamond & Diamond Plus |
| `/ppf/` | Paint Protection Film: 6 teknologi (Aqua-Coat, Tru-Heal, dll.), tabel hasil uji ASTM/SAE, proses pemasangan |
| `/coating/` | Nano Ceramic Coating VProTec: diagram dengan/tanpa coating, 7 manfaat, proses |
| `/kaca-film-arsitektur/` | Kaca film gedung & rumah (iQUE by V-KOOL): simulator jendela, manfaat, studi kasus apartemen, proses survei |
| `/tentang/` | Cerita dealer sejak 2000, workshop, teknologi XIR, 7 penghargaan merek V-KOOL (`#penghargaan`), ulasan |
| `/portfolio/` | 30 proyek gedung V-KOOL & iQUE, filter per seri kaca film |
| `/blog/` + 20 artikel | Semua artikel dari situs lama dimigrasi ke URL yang sama; filter topik, daftar isi, artikel terkait |
| `/contact/` | Saluran kontak, form → WhatsApp (pilih marketing & tanggal datang), alamat, peta on-demand |

URL semua halaman dan artikel sama dengan situs lama, jadi peringkat SEO tidak hilang. URL lama lain diarahkan lewat `redirects` di `vercel.json` (301/308).

## Cara kerja

```
data/site.json        Info bisnis: nomor WA, tim marketing, alamat, jam buka, sosial, promo
data/products.json    Data produk (spesifikasi VLT/TSER/VLR/UV, deskripsi, keunggulan)
data/services.json    Data layanan (PPF, coating, kaca film gedung)
data/portfolio.json   30 proyek gedung (nama, lokasi, seri film, jenis bangunan)
data/blog.json        20 artikel (dimigrasi dari WordPress: HTML dibersihkan, link ditulis ulang)
scripts/build.mjs     Generator: membuat halaman produk, layanan, /produk/, /diamond/, /contact/
                      dan menyinkronkan header/footer/kartu produk di index.html
index.html            Beranda (bagian di antara <!-- build:x --> diisi otomatis)
assets/css/styles.css Design tokens + komponen
assets/js/main.js     Progressive enhancement (menu, filter, sortir tabel, slider, form → WA, peta)
assets/img/           Gambar WebP responsif
vercel.json           Konfigurasi Vercel: build, redirect 301 URL lama, header keamanan & cache
.vercelignore         File yang tidak di-upload ke Vercel
404.html              Halaman 404 (dibuat oleh build)
sitemap.xml, robots.txt  Dibuat otomatis oleh build
```

Setelah mengubah data atau template, jalankan:

```bash
node scripts/build.mjs
```

Butuh Node.js 18+ dan tidak ada dependency. Untuk pratinjau lokal:

```bash
python3 -m http.server 8000
```

lalu buka http://localhost:8000.

## Mengedit konten

- **Ganti promo:** ubah `promo` di `data/site.json` (ganti juga `id` supaya bar pengumuman muncul lagi bagi pengunjung yang pernah menutupnya). Teks bar pengumuman ada di fungsi `header()` di `scripts/build.mjs`.
- **Jam operasional:** isi `hours` di `data/site.json`. Data ini otomatis tampil di halaman kontak dan di schema `openingHours`.
- **Tambah/ubah produk:** edit `data/products.json` lalu build. Kartu di beranda, halaman detail, tabel, footer, dan form kontak ikut terbarui.
- **Layanan:** edit `data/services.json`. Tombol "Isi form penawaran" membuka `/contact/?layanan=<key>` dengan pilihan layanan yang sudah terisi.
- **Artikel baru:** tambahkan objek ke `data/blog.json` (`slug`, `title`, `date`, `excerpt`, `topic`: `kaca-film`/`ppf`/`coating`, `words`, `image`, `html`), taruh gambar `assets/img/blog/<image>-640.webp` dan `-1200.webp`, lalu build. Artikel otomatis muncul di /blog/, beranda, artikel terkait, dan sitemap.
- **Proyek portofolio:** tambahkan ke `data/portfolio.json` + gambar di `assets/img/portfolio/`.
- **Nomor WhatsApp utama:** `whatsapp` di `data/site.json` dan `WA_NUMBER` di `assets/js/main.js`.

## Prinsip

- **Cepat:** ±0,1 MB di atas fold (situs lama ±33–56 MB). Tanpa jQuery, slider, atau video autoplay. Peta Google hanya dimuat bila diminta.
- **Aksesibel (WCAG 2.1 AA):** kontras lolos, satu H1 per halaman, target sentuh ≥44px, ARIA pada menu, filter, dan tabel (`aria-sort`), `prefers-reduced-motion`.
- **Fokus konversi:** setiap CTA membuka WhatsApp dengan pesan sesuai konteks. Klik dilacak sebagai event `wa_click` bila GA4/GTM terpasang.
- **SEO:** title ≤60 dan description ≤155 karakter, canonical, Open Graph, JSON-LD (`AutomotiveBusiness`, `Product`, `ItemList`, `BreadcrumbList`, `ContactPage`, `FAQPage`).

## Perlu dikonfirmasi sebelum live

Jam operasional, detail dan periode promo, garansi resmi, rating Google, spesifikasi Diamond Series, dan lisensi foto stok. Lihat bagian akhir `docs/AUDIT.md`.

## Deploy ke Vercel

1. Buka [vercel.com/new](https://vercel.com/new), login dengan GitHub, lalu pilih **Import** pada repo `yafidsa/surabayavkool`.
2. Biarkan semua pengaturan default. `vercel.json` sudah mengatur semuanya: Framework Preset **Other**, build `node scripts/build.mjs`, output folder root.
3. Klik **Deploy**. Situs akan tersedia di `https://<nama-proyek>.vercel.app`.
4. **Domain:** di Project → Settings → Domains, tambahkan `surabaya-vkool.com` dan `www.surabaya-vkool.com`, lalu ubah DNS di registrar domain sesuai petunjuk Vercel. Lakukan ini setelah situs dicek, karena langkah ini menggantikan situs WordPress yang sekarang.

Setiap push ke branch production (default `main`) otomatis di-deploy. Branch lain mendapat URL preview sendiri.

Yang diatur `vercel.json`:
- URL selalu berakhiran `/` (sama dengan canonical), dan `/x.html` serta `/index.html` dialihkan ke URL bersih.
- Redirect permanen: `/penghargaan/` → `/tentang/#penghargaan`, `/blog-posts/` dan `/feed/` → `/blog/`, `/promo-vkool-surabaya/` → `/#promo`.
- `scripts/`, `data/`, dan `docs/` dihapus dari output setelah build, sehingga tidak bisa diakses publik.
- Header keamanan (`nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), cache gambar 30 hari, serta CSS/JS 1 jam.

Setelah domain aktif, daftarkan `https://surabaya-vkool.com/sitemap.xml` di Google Search Console.
