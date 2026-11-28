# V-KOOL Kedungsari Surabaya: Redesain

Redesain beranda [surabaya-vkool.com](https://surabaya-vkool.com/) berdasarkan audit UI/UX dan teknis.

- **Audit lengkap:** [`docs/AUDIT.md`](docs/AUDIT.md)
- **Halaman redesain:** [`index.html`](index.html)

## Menjalankan

Tanpa build step. Cukup buka `index.html` di browser, atau jalankan server lokal:

```bash
python3 -m http.server 8000
```

lalu buka http://localhost:8000.

## Struktur

```
index.html            Beranda (HTML semantik, JSON-LD AutomotiveBusiness + FAQPage)
assets/css/styles.css Design tokens + komponen (tanpa framework)
assets/js/main.js     Progressive enhancement: menu, filter produk, form → WhatsApp, event analytics
assets/img/           Gambar WebP responsif (dioptimasi dari aset situs lama)
docs/AUDIT.md         Audit + arah desain + roadmap
```

## Prinsip

- **Cepat:** ±0,1 MB di atas fold (situs lama ±33–56 MB). Tanpa jQuery/slider/video autoplay.
- **Aksesibel (WCAG 2.1 AA):** kontras teks lolos, satu H1, target sentuh ≥44px, menu dan filter dengan ARIA, `prefers-reduced-motion`.
- **Fokus konversi:** satu CTA utama, yaitu WhatsApp dengan pesan otomatis sesuai konteks, plus bar aksi cepat di mobile.

## Mengedit konten

- **Nomor WhatsApp utama:** cari `6281326527770` di `index.html` dan `WA_NUMBER` di `assets/js/main.js`.
- **Produk:** setiap kartu `<li class="product">` memakai `data-tone` (`terang`/`sedang`/`gelap`) untuk filter dan `style="--vlt:.70"` untuk pratinjau tingkat gelap.
- **Promo:** bar pengumuman (`data-announce`) dan section `#promo`. Jika promo berganti, ubah juga nilai `'hut25'` di `main.js` agar bar muncul lagi untuk pengunjung yang pernah menutupnya.

## Perlu dikonfirmasi sebelum live

Jam operasional, detail dan periode promo, garansi resmi, rating Google, spesifikasi Diamond Series, dan lisensi foto stok. Lihat bagian akhir `docs/AUDIT.md`.
