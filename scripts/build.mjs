#!/usr/bin/env node
/**
 * Static site generator (tanpa dependency).
 * Sumber data: data/site.json + data/products.json
 *
 *  - Membuat halaman: produk/, <slug>/ untuk tiap produk, diamond/, contact/
 *  - Menyinkronkan blok bersama di index.html (header, footer, quickbar, kartu produk)
 *    di antara marker <!-- build:NAME --> ... <!-- /build:NAME -->
 *
 * Jalankan: node scripts/build.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(ROOT, 'data/site.json'), 'utf8'));
const products = JSON.parse(readFileSync(join(ROOT, 'data/products.json'), 'utf8'));
const services = JSON.parse(readFileSync(join(ROOT, 'data/services.json'), 'utf8'));

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => String(n).replace('.', ',');
const wa = (text, num = site.whatsapp) => `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const icon = (id) => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-${id}"/></svg>`;
const ext = 'target="_blank" rel="noopener"';
const toneLabel = { terang: 'Terang', sedang: 'Sedang', gelap: 'Gelap' };
/** Meta description ≤155 karakter: tambahkan suffix hanya bila muat */
const fitDesc = (base, suffix = '') => ((base + suffix).length <= 155 ? base + suffix : base.length <= 155 ? base : `${base.slice(0, 152).replace(/\s+\S*$/, '')}…`);
const byDarkness = [...products].sort((a, b) => b.specs.vlt - a.specs.vlt);

/** Path helper: depth 0 = root, 1 = /slug/ */
const P = (depth) => {
  const up = depth ? '../' : '';
  return {
    asset: (p) => `${up}assets/${p}`,
    home: (hash = '') => (depth ? `../${hash}` : hash || './'),
    page: (slug) => `${up}${slug}/`,
  };
};

/* ---------- shared blocks ---------- */
function head({ title, description, path, depth, image = 'assets/img/og-image.jpg', jsonld = [], preload = '' }) {
  const p = P(depth);
  const url = `${site.url}/${path}`;
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0a0c0f">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="${esc(site.name)} Surabaya">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site.url}/${image}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${p.asset('img/favicon.svg')}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600&display=swap">
${preload}  <link rel="stylesheet" href="${p.asset('css/styles.css')}">
  <script src="${p.asset('js/main.js')}" defer></script>
${jsonld.map((j) => `  <script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

function header(depth, current = '') {
  const p = P(depth);
  const items = [
    ['layanan', 'Layanan', p.home('#layanan')],
    ['produk', 'Produk', p.page('produk')],
    ['promo', 'Promo', p.home('#promo')],
    ['tentang', 'Tentang', p.home('#tentang')],
    ['faq', 'FAQ', p.home('#faq')],
    ['kontak', 'Kontak', p.page('contact')],
  ];
  return `<a class="skip-link" href="#main">Langsung ke konten</a>

  <div class="announce" data-announce="${site.promo.id}" hidden>
    <div class="container announce__inner">
      <p><strong>HUT ke-25<span class="hide-sm"> V-KOOL Kedungsari</span>:</strong> diskon hingga 30% + cashback Rp250.000.
        <a href="${p.home('#promo')}">Lihat promo</a></p>
      <button class="announce__close" type="button" aria-label="Tutup pengumuman" data-announce-close>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
    </div>
  </div>

  <header class="site-header" data-header>
    <div class="container site-header__inner">
      <a class="brand" href="${p.home()}" aria-label="V-KOOL Kedungsari, ke beranda">
        <img src="${p.asset('img/logo-vkool-kedungsari.webp')}" width="326" height="118" alt="V-KOOL Kedungsari">
      </a>
      <nav class="nav" aria-label="Navigasi utama">
        <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu" data-nav-toggle>
          <span class="nav__toggle-bars" aria-hidden="true"></span>
          <span class="nav__toggle-label">Menu</span>
        </button>
        <ul class="nav__menu" id="nav-menu" data-nav-menu>
${items.map(([k, label, href]) => `          <li><a href="${href}"${k === current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n')}
          <li class="nav__cta-item">
            <a class="btn btn--wa btn--sm" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.')}" ${ext} data-wa-source="header">${icon('wa')}Konsultasi gratis</a>
          </li>
        </ul>
      </nav>
    </div>
  </header>`;
}

function footer(depth) {
  const p = P(depth);
  return `<footer class="site-footer">
    <div class="container site-footer__grid">
      <div>
        <img src="${p.asset('img/logo-vkool-kedungsari.webp')}" width="163" height="59" loading="lazy" alt="V-KOOL Kedungsari">
        <p class="muted">Dealer resmi V-KOOL di Surabaya sejak 2000.</p>
        <p class="muted">${site.address.lines.join('<br>')}</p>
        <p class="muted small">*Seri tertentu. V-KOOL adalah merek dagang milik pemiliknya.</p>
      </div>
      <nav aria-label="Navigasi footer">
        <h2 class="footer__title">Produk</h2>
        <ul>
${byDarkness.map((x) => `          <li><a href="${p.page(x.slug)}">${x.name}</a></li>`).join('\n')}
          <li><a href="${p.page('diamond')}">V12 Diamond Series</a></li>
        </ul>
      </nav>
      <nav aria-label="Navigasi layanan">
        <h2 class="footer__title">Layanan</h2>
        <ul>
          <li><a href="${p.page('produk')}">Kaca film mobil</a></li>
${services.map((s) => `          <li><a href="${p.page(s.slug)}">${s.name}</a></li>`).join('\n')}
        </ul>
      </nav>
      <div>
        <nav aria-label="Navigasi info">
          <h2 class="footer__title">Info</h2>
          <ul>
            <li><a href="${p.home('#promo')}">Promo</a></li>
            <li><a href="${p.home('#faq')}">FAQ</a></li>
            <li><a href="${p.page('contact')}">Kontak &amp; lokasi</a></li>
          </ul>
        </nav>
        <h2 class="footer__title footer__title--spaced">Ikuti kami</h2>
        <ul class="social">
${site.social.map((s) => `          <li><a href="${s.url}" ${ext}>${s.label}</a></li>`).join('\n')}
        </ul>
      </div>
    </div>
    <div class="container site-footer__base">
      <p>© <span data-year>2026</span> V-KOOL Kedungsari. Hak cipta dilindungi.</p>
    </div>
  </footer>`;
}

function quickbar(waText = 'Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.') {
  return `<nav class="quickbar" aria-label="Aksi cepat">
    <a href="tel:${site.phone}">${icon('phone')}Telepon</a>
    <a class="quickbar__primary" href="${wa(waText)}" ${ext} data-wa-source="quickbar">${icon('wa')}WhatsApp</a>
    <a href="${site.mapsUrl}" ${ext}>${icon('pin')}Rute</a>
  </nav>`;
}

const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 6.5 12 13l8.5-6.5" fill="none" stroke="currentColor" stroke-width="2"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
  </svg>`;

function shell({ depth, current, main, waText, ...meta }) {
  return `${head({ depth, ...meta })}
<body>
  ${header(depth, current)}

  <main id="main">
${main}
  </main>

  ${footer(depth)}

  ${quickbar(waText)}

  ${sprite}
</body>
</html>
`;
}

/* ---------- product components ---------- */
const metricsBlock = (s) => `<dl class="metrics">
                <div class="metric"><dt>Cahaya tembus (VLT)</dt><dd>${fmt(s.vlt)}%</dd><span class="bar" style="--v:${s.vlt}%"></span></div>
                <div class="metric"><dt>Tolak panas (TSER)</dt><dd>${fmt(s.tser)}%</dd><span class="bar bar--heat" style="--v:${s.tser}%"></span></div>
                <div class="metric metric--inline"><dt>Pantulan (VLR)</dt><dd>${fmt(s.vlr)}%</dd></div>
                <div class="metric metric--inline"><dt>Tolak UV</dt><dd>${fmt(s.uv)}%</dd></div>
              </dl>`;

function productCard(x, depth, h = 'h3') {
  const p = P(depth);
  return `<li class="product" data-tone="${x.tone}" style="--vlt:${x.specs.vlt / 100}">
            <div class="product__swatch" aria-hidden="true"><span>Pratinjau kegelapan</span></div>
            <div class="product__body">
              <p class="product__tag">${esc(x.badge || x.tagline)}</p>
              <${h} class="product__name"><a href="${p.page(x.slug)}">${x.name}</a></${h}>
              <p class="product__desc">${esc(x.short)}</p>
              ${metricsBlock(x.specs)}
              <div class="product__actions">
                <a class="btn btn--outline" href="${wa(`Halo, saya ingin tanya harga ${x.name} untuk mobil saya.`)}" ${ext} data-wa-source="kartu-${x.slug}">Tanya harga</a>
                <a class="link-arrow" href="${p.page(x.slug)}" aria-label="Detail ${x.name}">Detail</a>
              </div>
            </div>
          </li>`;
}

function diamondCard(depth, h = 'h3') {
  const p = P(depth);
  return `<li class="product product--flagship" data-tone="all">
            <div class="product__body">
              <img class="product__logo" src="${p.asset('img/v12-diamond.webp')}" width="178" height="151" loading="lazy" alt="">
              <p class="product__tag product__tag--gold">Seri tertinggi</p>
              <${h} class="product__name"><a href="${p.page('diamond')}">V12 Diamond Series</a></${h}>
              <p class="product__desc">Multi-layered metal yang diperkuat emas*: pantulan panas terbaik, kekuatan dan daya tahan paling tinggi. Tersedia juga Diamond Plus.</p>
              <div class="product__actions">
                <a class="btn btn--gold" href="${wa('Halo, saya ingin tanya V12 Diamond Series.')}" ${ext} data-wa-source="kartu-diamond">Konsultasi</a>
                <a class="link-arrow link-arrow--gold" href="${p.page('diamond')}" aria-label="Detail V12 Diamond Series">Detail</a>
              </div>
            </div>
          </li>`;
}

const filterBar = `<div class="filter" role="group" aria-label="Saring berdasarkan tingkat kegelapan">
          <button type="button" class="filter__btn" aria-pressed="true" data-filter="all">Semua</button>
          <button type="button" class="filter__btn" aria-pressed="false" data-filter="terang">Terang</button>
          <button type="button" class="filter__btn" aria-pressed="false" data-filter="sedang">Sedang</button>
          <button type="button" class="filter__btn" aria-pressed="false" data-filter="gelap">Gelap</button>
        </div>
        <p class="sr-only" aria-live="polite" data-filter-status></p>`;

const productGrid = (depth, h) => `<ul class="products" data-products>
          ${byDarkness.map((x) => productCard(x, depth, h)).join('\n          ')}
          ${diamondCard(depth, h)}
        </ul>`;

function promoBlock(source) {
  return `<div class="promo">
          <div class="promo__badge" aria-hidden="true"><span>25</span>tahun</div>
          <div class="promo__text">
            <p class="kicker kicker--gold">${site.promo.kicker}</p>
            <h2 class="h2">${site.promo.title}</h2>
            <p>${site.promo.body}</p>
            <p class="fine">${site.promo.fine}</p>
          </div>
          <a class="btn btn--wa btn--lg" href="${wa('Halo, saya ingin klaim promo HUT ke-25 V-KOOL Kedungsari.')}" ${ext} data-wa-source="promo-${source}">${icon('wa')}Klaim promo</a>
        </div>`;
}

const breadcrumb = (depth, trail) => {
  const p = P(depth);
  const items = [['Beranda', p.home()], ...trail];
  return `<nav class="breadcrumb container" aria-label="Breadcrumb">
      <ol>
${items.map(([label, href], i) => (i === items.length - 1
    ? `        <li><span aria-current="page">${label}</span></li>`
    : `        <li><a href="${href}">${label}</a></li>`)).join('\n')}
      </ol>
    </nav>`;
};

const breadcrumbLd = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['Beranda', ''], ...trail].map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: `${site.url}/${path}`,
  })),
});

const glossary = `<details class="glossary">
              <summary>Apa arti VLT, TSER, VLR?</summary>
              <dl>
                <dt>VLT · Visible Light Transmission</dt><dd>Persentase cahaya yang tembus. Makin kecil, makin gelap.</dd>
                <dt>TSER · Total Solar Energy Rejection</dt><dd>Total energi panas matahari yang ditolak. Makin besar, kabin makin sejuk.</dd>
                <dt>VLR · Visible Light Reflectance</dt><dd>Seberapa banyak cahaya dipantulkan. Makin kecil, kaca makin tidak seperti cermin.</dd>
              </dl>
            </details>`;

const ctaBand = (depth, source, title = 'Masih ragu pilih yang mana?', text = 'Ceritakan mobil dan kebiasaan berkendara Anda. Tim kami bantu rekomendasikan kombinasi yang pas, gratis.') => `<section class="section">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2 class="h2">${title}</h2>
            <p>${text}</p>
          </div>
          <div class="cta-band__actions">
            <a class="btn btn--wa btn--lg" href="${wa('Halo, saya butuh rekomendasi kaca film untuk mobil saya.')}" ${ext} data-wa-source="cta-${source}">${icon('wa')}Minta rekomendasi</a>
            <a class="btn btn--ghost btn--lg" href="${P(depth).page('contact')}">Kontak &amp; lokasi</a>
          </div>
        </div>
      </div>
    </section>`;

/* ---------- page: product detail ---------- */
function productPage(x) {
  const depth = 1;
  const p = P(depth);
  const s = x.specs;
  const idx = byDarkness.findIndex((y) => y.slug === x.slug);
  const neighbors = [byDarkness[idx - 1], x, byDarkness[idx + 1]].filter(Boolean);
  const others = byDarkness.filter((y) => y.slug !== x.slug);
  const kv = `kv-${x.slug}`;
  const waAsk = `Halo, saya ingin tanya harga ${x.name} untuk mobil saya.`;

  const specCells = [
    ['Cahaya tembus', 'VLT', s.vlt, 'Makin kecil, makin gelap.', ''],
    ['Tolak panas total', 'TSER', s.tser, 'Makin besar, kabin makin sejuk.', 'heat'],
    ['Pantulan cahaya', 'VLR', s.vlr, 'Makin kecil, makin tidak seperti cermin.', ''],
    ['Tolak sinar UV', 'UVR', s.uv, 'Melindungi kulit dan interior.', ''],
  ];

  const main = `    ${breadcrumb(depth, [['Produk', p.page('produk')], [x.name, '']])}

    <section class="p-hero" aria-labelledby="p-title">
      <div class="container p-hero__grid">
        <div class="p-hero__text">
          <p class="kicker">${esc(x.tagline)} · Kaca film ${toneLabel[x.tone].toLowerCase()}</p>
          <h1 id="p-title" class="display">${x.name}</h1>
          <p class="lead">${esc(x.description)}</p>
          <ul class="chips" aria-label="Ringkasan spesifikasi">
            <li><strong>${fmt(s.vlt)}%</strong> VLT</li>
            <li><strong>${fmt(s.tser)}%</strong> TSER</li>
            <li><strong>${fmt(s.uv)}%</strong> tolak UV</li>${s.irr ? `\n            <li><strong>${s.irr}%</strong> tolak inframerah</li>` : ''}
          </ul>
          <div class="hero__actions">
            <a class="btn btn--wa btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="detail-${x.slug}">${icon('wa')}Tanya harga ${x.name}</a>
            <a class="btn btn--ghost btn--lg" href="${p.page('produk')}#bandingkan">Bandingkan semua</a>
          </div>
        </div>
        <div class="p-hero__media">
          <img src="${p.asset(`img/${kv}-880.webp`)}" srcset="${p.asset(`img/${kv}-480.webp`)} 480w, ${p.asset(`img/${kv}-880.webp`)} 880w" sizes="(min-width: 960px) 45vw, 100vw" width="880" height="600" fetchpriority="high" alt="Visual produk kaca film ${x.name}">
        </div>
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="spek-title">
      <div class="container spec">
        <div class="spec__data">
          <p class="kicker">Spesifikasi</p>
          <h2 id="spek-title" class="h2">Angka yang penting untuk Anda</h2>
          <dl class="spec__grid">
${specCells.map(([label, abbr, v, hint, mod]) => `            <div class="spec__cell">
              <dt><abbr title="${label}">${abbr}</abbr> · ${label}</dt>
              <dd><span class="spec__num">${fmt(v)}<small>%</small></span><span class="bar${mod ? ` bar--${mod}` : ''}" style="--v:${v}%"></span><span class="spec__hint">${hint}</span></dd>
            </div>`).join('\n')}
          </dl>
          ${glossary}
        </div>

        <figure class="compare-view" style="--vlt:${s.vlt / 100}" data-compare>
          <div class="compare-view__stage">
            <div class="scene" aria-hidden="true"></div>
            <div class="compare-view__film" aria-hidden="true"><div class="scene scene--tinted"></div></div>
            <span class="compare-view__label compare-view__label--left" aria-hidden="true">Dengan ${x.name}</span>
            <span class="compare-view__label compare-view__label--right" aria-hidden="true">Tanpa film</span>
          </div>
          <label class="compare-view__control">
            <span class="sr-only">Geser untuk membandingkan pandangan dengan dan tanpa ${x.name}</span>
            <input type="range" min="0" max="100" value="55" data-compare-range>
          </label>
          <figcaption>Simulasi tingkat gelap dari luar mobil berdasarkan VLT ${fmt(s.vlt)}%. Warna aktual bisa berbeda; lihat sampel langsung di showroom.</figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-labelledby="fitur-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Keunggulan</p>
          <h2 id="fitur-title" class="h2">Kenapa memilih ${x.name}</h2>
        </header>
        <ul class="feature-grid">
${x.features.map((f) => `          <li><h3 class="h4">${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('\n')}
        </ul>
        <div class="best-for">
          <h3 class="h4">Umumnya dipilih untuk</h3>
          <ul>
${x.bestFor.map((b) => `            <li>${icon('check')}${esc(b)}</li>`).join('\n')}
          </ul>
        </div>
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="banding-title">
      <div class="container">
        <header class="section__head section__head--split">
          <div>
            <p class="kicker">Perbandingan</p>
            <h2 id="banding-title" class="h2">${x.name} dan seri terdekat</h2>
          </div>
          <a class="link-arrow" href="${p.page('produk')}#bandingkan">Lihat tabel semua produk</a>
        </header>
        <div class="table-wrap" role="region" aria-labelledby="banding-title" tabindex="0">
          <table class="spec-table">
            <thead><tr><th scope="col">Produk</th><th scope="col">VLT</th><th scope="col">TSER</th><th scope="col">VLR</th><th scope="col">Tolak UV</th></tr></thead>
            <tbody>
${neighbors.map((y) => `              <tr${y.slug === x.slug ? ' class="is-current"' : ''}><th scope="row">${y.slug === x.slug ? `${y.name} <span class="pill">Halaman ini</span>` : `<a href="${p.page(y.slug)}">${y.name}</a>`}</th><td>${fmt(y.specs.vlt)}%</td><td>${fmt(y.specs.tser)}%</td><td>${fmt(y.specs.vlr)}%</td><td>${fmt(y.specs.uv)}%</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Promo">
      <div class="container">
        ${promoBlock(x.slug)}
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="lain-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Seri lain</p>
          <h2 id="lain-title" class="h2">Bandingkan dengan pilihan lain</h2>
        </header>
        <ul class="mini-products">
${others.map((y) => `          <li><a class="mini-product" href="${p.page(y.slug)}" style="--vlt:${y.specs.vlt / 100}"><span class="mini-product__swatch" aria-hidden="true"></span><span class="mini-product__name">${y.name}</span><span class="mini-product__meta">VLT ${fmt(y.specs.vlt)}% · TSER ${fmt(y.specs.tser)}%</span></a></li>`).join('\n')}
          <li><a class="mini-product mini-product--gold" href="${p.page('diamond')}"><span class="mini-product__swatch" aria-hidden="true"></span><span class="mini-product__name">V12 Diamond</span><span class="mini-product__meta">Seri tertinggi</span></a></li>
        </ul>
      </div>
    </section>

    ${ctaBand(depth, x.slug)}`;

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: x.name,
      description: x.description,
      category: 'Kaca film otomotif',
      brand: { '@type': 'Brand', name: 'V-KOOL' },
      image: `${site.url}/assets/img/${kv}-880.webp`,
      url: `${site.url}/${x.slug}/`,
      additionalProperty: [
        ['Visible Light Transmission (VLT)', s.vlt],
        ['Total Solar Energy Rejection (TSER)', s.tser],
        ['Visible Light Reflectance (VLR)', s.vlr],
        ['UV Rejection', s.uv],
      ].map(([name, value]) => ({ '@type': 'PropertyValue', name, value, unitText: '%' })),
    },
    breadcrumbLd([['Produk', 'produk/'], [x.name, `${x.slug}/`]]),
  ];

  return shell({
    depth,
    current: 'produk',
    path: `${x.slug}/`,
    title: `${x.name} ${x.tagline} | V-KOOL Surabaya`,
    description: fitDesc(`${x.name}: VLT ${fmt(s.vlt)}%, tolak panas ${fmt(s.tser)}%, UV ${fmt(s.uv)}%. ${x.short}`, ' Dealer resmi V-KOOL Surabaya.'),
    jsonld: ld,
    preload: `  <link rel="preload" as="image" href="${p.asset(`img/${kv}-880.webp`)}" imagesrcset="${p.asset(`img/${kv}-480.webp`)} 480w, ${p.asset(`img/${kv}-880.webp`)} 880w" imagesizes="(min-width: 960px) 45vw, 100vw" fetchpriority="high">\n`,
    waText: waAsk,
    main,
  });
}

/* ---------- page: diamond ---------- */
function diamondPage() {
  const depth = 1;
  const p = P(depth);
  const waAsk = 'Halo, saya ingin tanya V12 Diamond Series dan Diamond Plus.';
  const main = `    ${breadcrumb(depth, [['Produk', p.page('produk')], ['V12 Diamond Series', '']])}

    <section class="p-hero p-hero--gold" aria-labelledby="p-title">
      <div class="container p-hero__grid">
        <div class="p-hero__text">
          <p class="kicker kicker--gold">Seri tertinggi V-KOOL</p>
          <h1 id="p-title" class="display">V12 Diamond Series</h1>
          <p class="lead">Rangkaian kaca film V-KOOL terbaik yang bisa Anda dapatkan. Tidak ada kompromi untuk kualitas. Diamond Series memakai kaca film multi-layered metal yang diperkuat emas*, sangat baik dalam memantulkan panas serta meningkatkan kekuatan dan daya tahan.</p>
          <div class="hero__actions">
            <a class="btn btn--gold btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="detail-diamond">${icon('wa')}Konsultasi Diamond Series</a>
            <a class="btn btn--ghost btn--lg" href="${p.page('produk')}#bandingkan">Lihat seri lain</a>
          </div>
        </div>
        <div class="p-hero__media p-hero__media--emblem">
          <img src="${p.asset('img/v12-diamond.webp')}" width="178" height="151" alt="Logo V12 Diamond">
        </div>
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="tier-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker kicker--gold">Pilihan seri</p>
          <h2 id="tier-title" class="h2">Diamond dan Diamond Plus</h2>
        </header>
        <ul class="tiers">
          <li class="tier">
            <h3 class="h3">Diamond</h3>
            <p>Kaca film multi-layered metal diperkuat emas* untuk pantulan panas yang sangat baik dan daya tahan tinggi.</p>
            <a class="btn btn--outline" href="${wa('Halo, saya ingin tanya V12 Diamond.')}" ${ext} data-wa-source="tier-diamond">Tanya Diamond</a>
          </li>
          <li class="tier tier--plus">
            <p class="product__tag product__tag--gold">Paling premium</p>
            <h3 class="h3">Diamond Plus</h3>
            <p>Rangkaian kaca film V-KOOL terbaik yang bisa Anda dapatkan. Tidak ada kompromi untuk kualitas.</p>
            <a class="btn btn--gold" href="${wa('Halo, saya ingin tanya V12 Diamond Plus.')}" ${ext} data-wa-source="tier-diamond-plus">Tanya Diamond Plus</a>
          </li>
        </ul>
        <p class="note">Spesifikasi teknis (VLT, TSER, dan lainnya) untuk tiap varian Diamond dapat Anda lihat bersama sampelnya di showroom, atau tanyakan ke tim kami via WhatsApp.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="fitur-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker kicker--gold">Keunggulan</p>
          <h2 id="fitur-title" class="h2">Dibuat untuk yang tidak mau kompromi</h2>
        </header>
        <ul class="feature-grid feature-grid--gold">
          <li><h3 class="h4">Multi-layered metal</h3><p>Lapisan logam bertingkat yang diperkuat emas* untuk memantulkan panas.</p></li>
          <li><h3 class="h4">Pantulan panas terbaik</h3><p>Dirancang untuk kenyamanan kabin maksimal di iklim tropis.</p></li>
          <li><h3 class="h4">Kuat dan tahan lama</h3><p>Struktur berlapis meningkatkan kekuatan dan daya tahan film.</p></li>
          <li><h3 class="h4">Teknologi XIR</h3><p>Proses sputtering eksklusif dari Silicon Valley, diproduksi di Dresden, Jerman.</p></li>
        </ul>
      </div>
    </section>

    ${ctaBand(depth, 'diamond', 'Lihat sampel Diamond langsung', 'Datang ke showroom kami di Kedungsari untuk melihat dan merasakan perbedaannya, atau konsultasi dulu via WhatsApp.')}`;

  return shell({
    depth,
    current: 'produk',
    path: 'diamond/',
    title: 'V12 Diamond Series, Seri Tertinggi | V-KOOL Surabaya',
    description: 'V12 Diamond dan Diamond Plus: kaca film multi-layered metal diperkuat emas, seri tertinggi V-KOOL. Konsultasi di dealer resmi V-KOOL Surabaya.',
    jsonld: [breadcrumbLd([['Produk', 'produk/'], ['V12 Diamond Series', 'diamond/']])],
    waText: waAsk,
    main,
  });
}

/* ---------- page: produk (listing + tabel) ---------- */
function produkPage() {
  const depth = 1;
  const p = P(depth);
  const rows = byDarkness.map((y) => `              <tr data-row><th scope="row"><a href="${p.page(y.slug)}">${y.name}</a><span class="spec-table__sub">${esc(y.tagline)}</span></th><td data-v="${y.specs.vlt}">${fmt(y.specs.vlt)}%</td><td data-v="${y.specs.tser}">${fmt(y.specs.tser)}%</td><td data-v="${y.specs.vlr}">${fmt(y.specs.vlr)}%</td><td data-v="${y.specs.uv}">${fmt(y.specs.uv)}%</td><td data-v="${y.specs.vlt}">${toneLabel[y.tone]}</td></tr>`).join('\n');
  const sortTh = (i, label) => `<th scope="col" aria-sort="none"><button type="button" data-sort="${i}">${label}<span aria-hidden="true" class="sort-ind"></span></button></th>`;

  const main = `    ${breadcrumb(depth, [['Produk', '']])}

    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <p class="kicker">Kaca film mobil V-KOOL</p>
        <h1 id="page-title" class="display">Temukan kaca film yang pas</h1>
        <p class="lead">Tujuh seri kaca film mobil, dari bening sampai paling gelap, ditambah V12 Diamond Series. Semua menolak 99% sinar UV. Saring berdasarkan tingkat gelap atau bandingkan angkanya di tabel.</p>
      </div>
    </section>

    <section class="section section--tight" aria-labelledby="pilih-title">
      <div class="container">
        <h2 id="pilih-title" class="sr-only">Daftar produk</h2>
        ${filterBar}
        ${productGrid(depth, 'h3')}
      </div>
    </section>

    <section class="section section--raised" id="bandingkan" aria-labelledby="tabel-title">
      <div class="container">
        <header class="section__head section__head--split">
          <div>
            <p class="kicker">Bandingkan</p>
            <h2 id="tabel-title" class="h2">Semua angka dalam satu tabel</h2>
          </div>
          <p class="section__intro">Ketuk judul kolom untuk mengurutkan. Data dari spesifikasi resmi V-KOOL.</p>
        </header>
        <div class="table-wrap" role="region" aria-labelledby="tabel-title" tabindex="0">
          <table class="spec-table" data-sortable>
            <thead><tr><th scope="col">Produk</th>${sortTh(1, 'VLT')}${sortTh(2, 'TSER')}${sortTh(3, 'VLR')}${sortTh(4, 'Tolak UV')}<th scope="col">Tingkat</th></tr></thead>
            <tbody>
${rows}
            </tbody>
          </table>
        </div>
        <p class="sr-only" aria-live="polite" data-sort-status></p>

        <div class="combo">
          <img src="${p.asset('img/car-layout-900.webp')}" width="900" height="421" loading="lazy" alt="Contoh kombinasi: kaca depan V-KOOL 70, kaca samping V-KOOL VIP, kaca belakang V-KOOL X15">
          <div class="combo__text">
            <h3 class="h3">Tidak harus satu jenis untuk semua kaca</h3>
            <p>Kombinasi yang sering dipilih: <strong>kaca depan V-KOOL 70</strong> agar pandangan tetap terang, <strong>samping V-KOOL VIP</strong> untuk privasi, dan <strong>belakang V-KOOL X15</strong>.</p>
            ${glossary}
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Promo">
      <div class="container">
        ${promoBlock('produk')}
      </div>
    </section>

    ${ctaBand(depth, 'produk')}`;

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Kaca film mobil V-KOOL',
      itemListElement: [...byDarkness.map((y) => y.slug), 'diamond'].map((slug, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/${slug}/` })),
    },
    breadcrumbLd([['Produk', 'produk/']]),
  ];

  return shell({
    depth,
    current: 'produk',
    path: 'produk/',
    title: 'Bandingkan Kaca Film Mobil V-KOOL | V-KOOL Surabaya',
    description: 'Bandingkan semua kaca film mobil V-KOOL: V-KOOL 70, 40, 30, X15, VIP, 10, X05 dan V12 Diamond. Lihat tingkat gelap, tolak panas, dan tolak UV.',
    jsonld: ld,
    main,
  });
}

/* ---------- page: contact ---------- */
function contactPage() {
  const depth = 1;
  const p = P(depth);
  const hours = site.hours
    ? `<ul class="hours">${site.hours.map((h) => `<li><span>${h.days}</span><span>${h.time}</span></li>`).join('')}</ul>`
    : `<p>Konfirmasi jam buka dan jadwal pemasangan via <a href="${wa('Halo, saya ingin tanya jam operasional dan jadwal pemasangan.')}" ${ext} data-wa-source="kontak-jam">WhatsApp</a>.</p>`;

  const main = `    ${breadcrumb(depth, [['Kontak', '']])}

    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        <p class="kicker">Kontak &amp; lokasi</p>
        <h1 id="page-title" class="display">Konsultasi gratis, tanpa antre</h1>
        <p class="lead">Chat WhatsApp adalah cara tercepat. Ceritakan mobil dan kebutuhan Anda, tim kami balas dengan rekomendasi dan estimasi harga.</p>
      </div>
    </section>

    <section class="section section--tight" aria-label="Saluran kontak">
      <div class="container">
        <ul class="channels">
          <li>
            <a class="channel channel--wa" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.')}" ${ext} data-wa-source="kontak-channel">
              <span class="channel__icon">${icon('wa')}</span>
              <span class="channel__label">WhatsApp</span>
              <span class="channel__value">${site.phoneDisplay}</span>
              <span class="channel__hint">Paling cepat dibalas</span>
            </a>
          </li>
          <li>
            <a class="channel" href="tel:${site.phone}">
              <span class="channel__icon">${icon('phone')}</span>
              <span class="channel__label">Telepon</span>
              <span class="channel__value">${site.phoneDisplay}</span>
              <span class="channel__hint">Bicara langsung dengan tim</span>
            </a>
          </li>
          <li>
            <a class="channel" href="mailto:${site.email}">
              <span class="channel__icon">${icon('mail')}</span>
              <span class="channel__label">Email</span>
              <span class="channel__value">${site.email}</span>
              <span class="channel__hint">Untuk proyek gedung &amp; penawaran resmi</span>
            </a>
          </li>
        </ul>
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="form-title">
      <div class="container contact">
        <form class="wa-form" id="minta-penawaran" data-wa-form novalidate>
          <h2 id="form-title" class="h3">Minta penawaran</h2>
          <p class="wa-form__hint">Isi singkat, lalu pesan Anda terbuka di WhatsApp. Tidak perlu daftar, tidak ada data yang kami simpan di situs.</p>
          <div class="field">
            <label for="f-nama">Nama</label>
            <input id="f-nama" name="nama" autocomplete="name" required>
            <p class="field__error" id="f-nama-err" hidden>Isi nama Anda.</p>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="f-layanan">Layanan</label>
              <select id="f-layanan" name="layanan">
                <option value="mobil">Kaca film mobil</option>
                <option value="gedung">Kaca film gedung / rumah</option>
                <option value="ppf">Paint Protection Film (PPF)</option>
                <option value="coating">Nano Ceramic Coating</option>
                <option value="saran">Belum tahu, butuh saran</option>
              </select>
            </div>
            <div class="field">
              <label for="f-produk">Produk diminati <span class="optional">(opsional)</span></label>
              <select id="f-produk" name="produk">
                <option value="">Belum tahu</option>
${byDarkness.map((y) => `                <option>${y.name}</option>`).join('\n')}
                <option>V12 Diamond Series</option>
              </select>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="f-mobil">Mobil (merek, tipe, tahun)</label>
              <input id="f-mobil" name="mobil" placeholder="mis. Innova Zenix 2024">
            </div>
            <div class="field">
              <label for="f-tanggal">Rencana datang <span class="optional">(opsional)</span></label>
              <input id="f-tanggal" name="tanggal" type="date">
            </div>
          </div>
          <div class="field">
            <label for="f-tujuan">Kirim ke</label>
            <select id="f-tujuan" name="tujuan">
${site.team.map((t) => `              <option value="${t.wa}">${t.label} · ${t.display}</option>`).join('\n')}
            </select>
          </div>
          <div class="field">
            <label for="f-pesan">Pesan <span class="optional">(opsional)</span></label>
            <textarea id="f-pesan" name="pesan" rows="3"></textarea>
          </div>
          <button class="btn btn--wa btn--block btn--lg" type="submit">${icon('wa')}Kirim via WhatsApp</button>
        </form>

        <div class="contact__info">
          <address class="contact__block contact__block--first">
            <h2 class="h4">${icon('pin')}Workshop V-KOOL Kedungsari</h2>
            <p>${site.address.lines.join('<br>')}</p>
            <a class="btn btn--outline" href="${site.mapsUrl}" ${ext}>Buka rute di Google Maps</a>
          </address>
          <div class="contact__block">
            <h2 class="h4">${icon('clock')}Jam operasional</h2>
            ${hours}
          </div>
          <div class="contact__block">
            <h2 class="h4">Tim marketing</h2>
            <p class="muted small">Semua nomor melayani WhatsApp. Pilih salah satu, kami siap membantu.</p>
            <ul class="team">
${site.team.map((t, i) => `              <li><a href="${wa('', t.wa)}" ${ext} data-wa-source="kontak-tim-${i + 1}"><span>${t.label}</span>${t.display}</a></li>`).join('\n')}
            </ul>
          </div>
          <div class="contact__block">
            <h2 class="h4">Media sosial</h2>
            <ul class="social-inline">
${site.social.map((s) => `              <li><a href="${s.url}" ${ext}>${s.label} <span>${esc(s.handle)}</span></a></li>`).join('\n')}
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="peta-title">
      <div class="container">
        <header class="section__head section__head--split">
          <div>
            <p class="kicker">Peta</p>
            <h2 id="peta-title" class="h2">Lokasi workshop</h2>
          </div>
          <a class="link-arrow" href="${site.mapsUrl}" ${ext}>Buka di aplikasi Google Maps</a>
        </header>
        <div class="map" data-map data-src="https://www.google.com/maps?q=${encodeURIComponent(site.mapsEmbedQuery)}&amp;output=embed">
          <img class="map__bg" src="${p.asset('img/studio-coating-bay-1000.webp')}" width="1000" height="1333" loading="lazy" alt="">
          <div class="map__overlay">
            <p class="map__addr">${site.address.lines.join(' ')}</p>
            <button class="btn btn--ghost" type="button" data-map-load>Tampilkan peta interaktif</button>
            <p class="small muted">Peta dimuat dari Google hanya setelah Anda menekan tombol.</p>
          </div>
        </div>
      </div>
    </section>`;

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'ContactPage',
      url: `${site.url}/contact/`,
      about: {
        '@type': 'AutomotiveBusiness',
        '@id': `${site.url}/#business`,
        name: `${site.name} Surabaya`,
        telephone: site.phone,
        email: site.email,
        address: {
          '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.city,
          addressRegion: site.address.region, postalCode: site.address.postalCode, addressCountry: 'ID',
        },
        hasMap: site.mapsUrl,
        ...(site.hours ? { openingHours: site.hours.map((h) => h.schema) } : {}),
        contactPoint: site.team.map((t) => ({ '@type': 'ContactPoint', telephone: `+${t.wa}`, contactType: 'sales', name: t.label, availableLanguage: 'id' })),
      },
    },
    breadcrumbLd([['Kontak', 'contact/']]),
  ];

  return shell({
    depth,
    current: 'kontak',
    path: 'contact/',
    title: 'Kontak & Lokasi: V-KOOL Kedungsari Surabaya',
    description: `Hubungi V-KOOL Kedungsari via WhatsApp ${site.phoneDisplay}. Workshop di Jl. Kedungsari No.105, Tegalsari, Surabaya. Konsultasi kaca film gratis.`,
    jsonld: ld,
    main,
  });
}

/* ---------- page: layanan (PPF, coating, kaca film gedung) ---------- */
function servicePage(x) {
  const depth = 1;
  const p = P(depth);
  const img = (name, w) => p.asset(`img/${name}-${w}.webp`);
  const others = services.filter((y) => y.slug !== x.slug);
  const waBtn = (cls = 'btn--lg', src = 'hero') => `<a class="btn btn--wa ${cls}" href="${wa(x.cta.wa)}" ${ext} data-wa-source="layanan-${x.key}-${src}">${icon('wa')}${x.cta.label}</a>`;
  const formLink = `${p.page('contact')}?layanan=${x.key}#minta-penawaran`;

  const h = x.hero;
  const heroMedia = h.type === 'image'
    ? `<div class="p-hero__media${h.portrait ? ' p-hero__media--portrait' : ''}">
          <img src="${img(h.src, h.widths[1])}" srcset="${h.widths.map((w) => `${img(h.src, w)} ${w}w`).join(', ')}" sizes="(min-width: 960px) 45vw, 100vw" width="${h.w}" height="${h.h}" fetchpriority="high" alt="${esc(h.alt)}">
        </div>`
    : `<figure class="compare-view compare-view--hero" style="--vlt:${h.vlt}" data-compare>
          <div class="compare-view__stage">
            <div class="scene scene--room" aria-hidden="true"></div>
            <div class="compare-view__film" aria-hidden="true"><div class="scene scene--room scene--tinted"></div></div>
            <span class="compare-view__label compare-view__label--left" aria-hidden="true">${h.label}</span>
            <span class="compare-view__label compare-view__label--right" aria-hidden="true">Tanpa film</span>
          </div>
          <label class="compare-view__control">
            <span class="sr-only">Geser untuk membandingkan jendela dengan dan tanpa kaca film</span>
            <input type="range" min="0" max="100" value="55" data-compare-range>
          </label>
          <figcaption>Simulasi jendela dengan kaca film bening V-KOOL 70: panas ditolak, cahaya tetap masuk.</figcaption>
        </figure>`;

  const features = x.features ? `<ul class="feature-grid${x.features.length === 6 ? ' feature-grid--three' : ''}">
${x.features.map((f) => `          <li>${f.icon ? `<img class="feature-grid__icon" src="${p.asset(`img/${f.icon}.webp`)}" width="56" height="56" loading="lazy" alt="">` : ''}<h3 class="h4">${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('\n')}
        </ul>` : '';
  const checklist = x.checklist ? `<ul class="checklist">
${x.checklist.map((c) => `          <li>${icon('check')}<span>${esc(c)}</span></li>`).join('\n')}
        </ul>` : '';

  const compare = x.compare ? `
    <section class="section section--raised" aria-labelledby="beda-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Cara kerja coating</p>
          <h2 id="beda-title" class="h2">${x.compare.title}</h2>
        </header>
        <ul class="coat-compare">
${x.compare.items.map((c, i) => `          <li class="coat-compare__item${i ? ' coat-compare__item--good' : ''}">
            <img src="${p.asset(`img/${c.src}`)}" width="293" height="293" loading="lazy" alt="Diagram: ${esc(c.text)}">
            <div><h3 class="h3">${c.label}</h3><p>${esc(c.text)}</p></div>
          </li>`).join('\n')}
        </ul>
      </div>
    </section>` : '';

  const perf = x.performance ? `
    <section class="section section--raised" aria-labelledby="uji-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Teruji standar internasional</p>
          <h2 id="uji-title" class="h2">${x.performance.title}</h2>
        </header>
        <div class="table-wrap" role="region" aria-labelledby="uji-title" tabindex="0">
          <table class="spec-table spec-table--wrap">
            <thead><tr>${x.performance.columns.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
            <tbody>
${x.performance.rows.map(([a, ...r]) => `              <tr><th scope="row">${esc(a)}</th>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="note">${esc(x.performance.note)}</p>
      </div>
    </section>` : '';

  const caseBlock = x.case ? `
        <div class="case">
          <p class="kicker kicker--gold">Studi kasus</p>
          <h3 class="h3">${esc(x.case.title)}</h3>
          <p>${esc(x.case.text)}</p>
        </div>` : '';
  const uses = x.uses ? `
        <div class="best-for">
          <h3 class="h4">Cocok untuk</h3>
          <ul class="uses">
${x.uses.map((u) => `            <li>${icon('check')}${esc(u)}</li>`).join('\n')}
          </ul>
        </div>` : '';

  const main = `    ${breadcrumb(depth, [['Layanan', p.home('#layanan')], [x.short, '']])}

    <section class="p-hero" aria-labelledby="p-title">
      <div class="container p-hero__grid">
        <div class="p-hero__text">
          <p class="kicker">${esc(x.kicker)}</p>
          <h1 id="p-title" class="display">${esc(x.title)}</h1>
          <p class="lead">${esc(x.lead)}</p>
          <div class="hero__actions">
            ${waBtn()}
            <a class="btn btn--ghost btn--lg" href="${formLink}">Isi form penawaran</a>
          </div>
          ${x.logo ? `<img class="p-hero__brand" src="${p.asset(`img/${x.logo.src}`)}" width="${x.logo.w}" height="${x.logo.h}" alt="${esc(x.logo.alt)}">` : ''}
        </div>
        ${heroMedia}
      </div>
    </section>
${compare}
    <section class="section${x.compare ? '' : ' section--raised'}" aria-labelledby="intro-title">
      <div class="container${x.intro.image ? ' split' : ''}">
        <div>
          <header class="section__head">
            <p class="kicker">${esc(x.intro.kicker)}</p>
            <h2 id="intro-title" class="h2">${esc(x.intro.title)}</h2>
            <p class="section__intro">${esc(x.intro.text)}</p>
          </header>
        </div>${x.intro.image ? `
        <img class="split__img" src="${p.asset(`img/${x.intro.image.src}`)}" width="${x.intro.image.w}" height="${x.intro.image.h}" loading="lazy" alt="${esc(x.intro.image.alt)}">` : ''}
      </div>
    </section>

    <section class="section${x.compare ? ' section--raised' : ''}" aria-labelledby="fitur-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Keunggulan</p>
          <h2 id="fitur-title" class="h2">${esc(x.featuresTitle)}</h2>
        </header>
        ${features}${checklist}${caseBlock}${uses}
      </div>
    </section>
${perf}
    <section class="section" aria-labelledby="proses-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Proses</p>
          <h2 id="proses-title" class="h2">Langkah pengerjaan</h2>
        </header>
        <ol class="steps">
${x.steps.map((s) => `          <li class="step"><h3 class="h4">${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('\n')}
        </ol>
      </div>
    </section>

    <section class="section section--raised" aria-labelledby="lain-title">
      <div class="container">
        <header class="section__head">
          <p class="kicker">Layanan lain</p>
          <h2 id="lain-title" class="h2">${x.key === 'gedung' ? 'Juga untuk kendaraan Anda' : 'Lengkapi perlindungan mobil Anda'}</h2>
        </header>
        <ul class="svc-links">
          <li><a class="svc-link" href="${p.page('produk')}"><span class="svc-link__name">Kaca Film Mobil</span><span class="svc-link__meta">7 seri + V12 Diamond</span></a></li>
${others.map((y) => `          <li><a class="svc-link" href="${p.page(y.slug)}"><span class="svc-link__name">${y.name}</span><span class="svc-link__meta">${esc(y.kicker.split(' · ')[1] || y.kicker)}</span></a></li>`).join('\n')}
        </ul>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2 class="h2">Siap melindungi ${x.key === 'gedung' ? 'ruangan' : 'mobil'} Anda?</h2>
            <p>Konsultasi gratis via WhatsApp. Kirim ${x.key === 'gedung' ? 'foto jendela dan lokasi' : 'foto mobil Anda'}, tim kami balas dengan rekomendasi dan estimasi harga.</p>
          </div>
          <div class="cta-band__actions">
            ${waBtn('btn--lg', 'cta')}
            <a class="btn btn--ghost btn--lg" href="${formLink}">Isi form penawaran</a>
          </div>
        </div>
      </div>
    </section>`;

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: x.title,
      serviceType: x.name,
      description: x.lead,
      url: `${site.url}/${x.slug}/`,
      areaServed: { '@type': 'City', name: 'Surabaya' },
      provider: { '@type': 'AutomotiveBusiness', '@id': `${site.url}/#business`, name: `${site.name} Surabaya` },
    },
    breadcrumbLd([['Layanan', '#layanan'], [x.short, `${x.slug}/`]]),
  ];

  return shell({
    depth,
    current: 'layanan',
    path: `${x.slug}/`,
    title: x.meta.title,
    description: x.meta.description,
    jsonld: ld,
    preload: h.type === 'image'
      ? `  <link rel="preload" as="image" href="${img(h.src, h.widths[1])}" imagesrcset="${h.widths.map((w) => `${img(h.src, w)} ${w}w`).join(', ')}" imagesizes="(min-width: 960px) 45vw, 100vw" fetchpriority="high">\n`
      : '',
    waText: x.cta.wa,
    main,
  });
}

/* ---------- write ---------- */
const out = (rel, html) => {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log('✓', rel);
};

products.forEach((x) => out(`${x.slug}/index.html`, productPage(x)));
services.forEach((x) => out(`${x.slug}/index.html`, servicePage(x)));
out('diamond/index.html', diamondPage());
out('produk/index.html', produkPage());
out('contact/index.html', contactPage());

/* Sinkronkan blok bersama di beranda */
const homeFile = join(ROOT, 'index.html');
let home = readFileSync(homeFile, 'utf8');
const blocks = {
  header: header(0),
  footer: footer(0),
  quickbar: quickbar(),
  sprite,
  products: productGrid(0, 'h3'),
};
for (const [name, html] of Object.entries(blocks)) {
  const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(home)) throw new Error(`Marker build:${name} tidak ditemukan di index.html`);
  home = home.replace(re, `$1\n  ${html}\n  $2`);
}
writeFileSync(homeFile, home);
console.log('✓ index.html (blok bersama disinkronkan)');
