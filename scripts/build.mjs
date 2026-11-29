#!/usr/bin/env node
/**
 * Static site generator V-KOOL Kedungsari (tanpa dependency, Node 18+).
 *
 * Sumber: data/*.json · Ikon: scripts/icons.json (Lucide, ISC) · Gambar: assets/img/**.webp
 * Output: index.html, <slug>/index.html, 404.html, sitemap.xml, robots.txt
 *
 * Jalankan: node scripts/build.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const site = read('data/site.json');
const products = read('data/products.json');
const services = read('data/services.json');
const posts = read('data/blog.json').sort((a, b) => b.date.localeCompare(a.date));
const portfolio = read('data/portfolio.json');
const ICONS = read('scripts/icons.json');

/* ========================================================================== */
/* Helpers                                                                     */
/* ========================================================================== */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nb = (s) => String(s).replace(/V-KOOL/g, '<span class="nowrap">V-KOOL</span>');
const fmt = (n) => String(n).replace('.', ',');
const wa = (text, num = site.whatsapp) => `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const ext = 'target="_blank" rel="noopener"';
const byDarkness = [...products].sort((a, b) => b.specs.vlt - a.specs.vlt);
const toneLabel = { terang: 'Terang', sedang: 'Sedang', gelap: 'Gelap' };
const fitDesc = (base, suffix = '') => ((base + suffix).length <= 155 ? base + suffix : base.length <= 155 ? base : `${base.slice(0, 152).replace(/\s+\S*$/, '')}…`);
const dateID = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const readMin = (w) => Math.max(1, Math.round(w / 200));

/* Ikon: hanya yang dipakai halaman ini yang disisipkan sebagai sprite */
let usedIcons = new Set();
const WA_PATH = '<path fill="currentColor" stroke="none" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/>';
const icon = (id, cls = '') => {
  if (id !== 'wa' && !ICONS[id]) throw new Error(`Ikon tidak ada: ${id}`);
  usedIcons.add(id);
  return `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
};
const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
${[...usedIcons].sort().map((id) => `    <symbol id="i-${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${id === 'wa' ? WA_PATH : ICONS[id]}</symbol>`).join('\n')}
  </svg>`;

/* Gambar: baca ukuran dari header WebP agar width/height selalu akurat (anti layout shift) */
const sizeCache = new Map();
function webpSize(file) {
  if (sizeCache.has(file)) return sizeCache.get(file);
  const b = readFileSync(file);
  const type = b.toString('ascii', 12, 16);
  let w; let h;
  if (type === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
  else if (type === 'VP8L') { const b0 = b[21]; const b1 = b[22]; const b2 = b[23]; const b3 = b[24]; w = 1 + (((b1 & 0x3f) << 8) | b0); h = 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)); }
  else if (type === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
  else throw new Error(`Bukan WebP: ${file}`);
  sizeCache.set(file, { w, h });
  return { w, h };
}
/** Semua varian lebar dari sebuah gambar dasar, mis. 'real/store-facade' → [800, 1600] */
function variants(base) {
  const dir = join(ROOT, 'assets/img', dirname(base));
  const name = base.split('/').pop();
  const re = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:-(\\d+))?\\.webp$`);
  const sub = dirname(base) === '.' ? '' : `${dirname(base)}/`;
  const list = readdirSync(dir).map((f) => f.match(re)).filter(Boolean).map((m) => ({ w: Number(m[1] || 0), file: join(dir, m[0]), rel: `${sub}${m[0]}` }));
  if (!list.length) throw new Error(`Gambar tidak ada: ${base}`);
  return list.sort((a, b) => a.w - b.w);
}
/**
 * <img> responsif. opts: alt, sizes, eager, cls, max (lebar maksimum varian untuk src)
 */
function img(P, base, opts = {}) {
  const v = variants(base);
  const largest = v[v.length - 1];
  const { w, h } = webpSize(largest.file);
  const srcset = v.length > 1 ? ` srcset="${v.map((x) => `${P.asset(`img/${x.rel}`)} ${webpSize(x.file).w}w`).join(', ')}" sizes="${opts.sizes || '100vw'}"` : '';
  const src = opts.max ? (v.filter((x) => x.w <= opts.max).pop() || v[0]) : largest;
  return `<img${opts.cls ? ` class="${opts.cls}"` : ''} src="${P.asset(`img/${src.rel}`)}"${srcset} width="${w}" height="${h}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} alt="${esc(opts.alt ?? '')}">`;
}
const shot = (P, base, caption, opts = {}) => `<figure class="shot${opts.cls ? ` ${opts.cls}` : ''}">${img(P, base, { alt: opts.alt ?? caption, sizes: opts.sizes || '(min-width: 900px) 25vw, 50vw' })}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;

/** Path helper. depth 0 = root, 1 = /slug/, 'abs' = absolut (404) */
const P = (depth) => {
  if (depth === 'abs') return { asset: (p) => `/assets/${p}`, home: (h = '') => `/${h}`, page: (s) => `/${s}/` };
  const up = depth ? '../' : '';
  return { asset: (p) => `${up}assets/${p}`, home: (h = '') => (depth ? `../${h}` : h || './'), page: (s) => `${up}${s}/` };
};

/* ========================================================================== */
/* Shell: head, header, footer, quickbar                                       */
/* ========================================================================== */
function head({ title, description, path, depth, image = 'assets/img/og-image.jpg', jsonld = [], preload = '', noindex = false }) {
  const p = P(depth);
  const url = `${site.url}/${path}`;
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
${noindex ? '  <meta name="robots" content="noindex">\n' : ''}  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0f1215">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="${esc(site.name)} Surabaya">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site.url}/${image}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${p.asset('img/favicon.svg')}" type="image/svg+xml">
  <link rel="preload" href="${p.asset('fonts/archivo-var.woff2')}" as="font" type="font/woff2" crossorigin>
${preload}  <link rel="stylesheet" href="${p.asset('css/styles.css')}">
  <script src="${p.asset('js/main.js')}" defer></script>
${jsonld.map((j) => `  <script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>`;
}

const NAV = [
  ['layanan', 'Layanan', (p) => p.home('#layanan')],
  ['produk', 'Kaca film mobil', (p) => p.page('produk')],
  ['portofolio', 'Portofolio', (p) => p.page('portfolio')],
  ['tentang', 'Tentang', (p) => p.page('tentang')],
  ['blog', 'Blog', (p) => p.page('blog')],
  ['kontak', 'Kontak', (p) => p.page('contact')],
];

function header(depth, current = '') {
  const p = P(depth);
  return `<a class="skip-link" href="#main">Langsung ke konten</a>
  <div class="announce" data-announce="${site.promo.id}" hidden>
    <div class="container announce__inner">
      <p><strong>HUT ke-25<span class="hide-sm"> V-KOOL Kedungsari</span>:</strong> diskon hingga 30%<span class="hide-sm"> + cashback Rp250.000</span>. <a href="${p.home('#promo')}">Lihat promo</a></p>
      <button class="announce__close" type="button" aria-label="Tutup pengumuman" data-announce-close>${icon('x')}</button>
    </div>
  </div>
  <header class="site-header" data-theme="ink" data-header>
    <div class="container site-header__inner">
      <a class="brand" href="${p.home()}" aria-label="V-KOOL Kedungsari, ke beranda">
        <img src="${p.asset('img/logo-vkool-kedungsari.webp')}" width="326" height="118" alt="V-KOOL Kedungsari">
      </a>
      <nav class="nav" aria-label="Navigasi utama">
        <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="nav-menu" data-nav-toggle>${icon('menu', 'icon--menu')}${icon('x', 'icon--x')}<span>Menu</span></button>
        <ul class="nav__menu" id="nav-menu" data-nav-menu>
${NAV.map(([k, label, href]) => `          <li><a href="${href(p)}"${k === current ? ' aria-current="page"' : ''}>${label}${icon('arrow')}</a></li>`).join('\n')}
          <li class="nav__cta"><a class="btn btn--wa btn--sm" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.')}" ${ext} data-wa-source="header">${icon('wa')}Konsultasi gratis</a></li>
        </ul>
      </nav>
    </div>
  </header>`;
}

function footer(depth) {
  const p = P(depth);
  return `<footer class="site-footer" data-theme="ink">
    <div class="container">
      <div class="site-footer__top">
        <div class="site-footer__brand">
          <img src="${p.asset('img/logo-vkool-kedungsari.webp')}" width="326" height="118" loading="lazy" alt="V-KOOL Kedungsari">
          <p>Dealer resmi V-KOOL di Surabaya sejak 2000. Kaca film mobil & gedung, PPF, dan coating, dikerjakan di workshop sendiri.</p>
          <a class="btn btn--wa mt-5" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi.')}" ${ext} data-wa-source="footer">${icon('wa')}Chat WhatsApp</a>
        </div>
        <div class="site-footer__cols">
          <details class="fnav" open>
            <summary class="footer__title">Kaca film mobil${icon('plus')}</summary>
            <nav aria-label="Produk"><ul>
${byDarkness.map((x) => `              <li><a href="${p.page(x.slug)}">${x.name}</a></li>`).join('\n')}
              <li><a href="${p.page('diamond')}">V12 Diamond</a></li>
            </ul></nav>
          </details>
          <details class="fnav" open>
            <summary class="footer__title">Layanan${icon('plus')}</summary>
            <nav aria-label="Layanan"><ul>
              <li><a href="${p.page('produk')}">Bandingkan kaca film</a></li>
${services.map((s) => `              <li><a href="${p.page(s.slug)}">${s.name}</a></li>`).join('\n')}
            </ul></nav>
          </details>
          <details class="fnav" open>
            <summary class="footer__title">Info${icon('plus')}</summary>
            <nav aria-label="Info"><ul>
              <li><a href="${p.page('tentang')}">Tentang kami</a></li>
              <li><a href="${p.page('portfolio')}">Portofolio</a></li>
              <li><a href="${p.page('blog')}">Blog</a></li>
              <li><a href="${p.home('#promo')}">Promo</a></li>
              <li><a href="${p.home('#faq')}">FAQ</a></li>
            </ul></nav>
          </details>
          <div class="site-footer__contact-col">
            <h2 class="footer__title">Kontak</h2>
            <ul class="site-footer__contact">
              <li>${icon('pin')}<span>${site.address.lines.join('<br>')}</span></li>
              <li>${icon('phone')}<a href="tel:${site.phone}">${site.phoneDisplay}</a></li>
              <li>${icon('mail')}<a href="mailto:${site.email}">${site.email}</a></li>
              <li>${icon('instagram')}<a href="${site.social[0].url}" ${ext}>${site.social[0].handle}</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div class="site-footer__base">
        <p>© <span data-year>2026</span> V-KOOL Kedungsari</p>
        <p>*Seri tertentu · V-KOOL adalah merek dagang milik pemiliknya</p>
      </div>
    </div>
  </footer>`;
}

const quickbar = (waText = 'Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.') => `<nav class="quickbar" aria-label="Aksi cepat">
    <a href="tel:${site.phone}">${icon('phone')}Telepon</a>
    <a class="quickbar__wa" href="${wa(waText)}" ${ext} data-wa-source="quickbar">${icon('wa')}WhatsApp</a>
    <a href="${site.mapsUrl}" ${ext}>${icon('pin')}Rute</a>
  </nav>`;

function shell({ depth, current, main, waText, hasHero = false, bodyExtra = '', ...meta }) {
  // header/footer dirender lebih dulu agar ikonnya ikut terdaftar sebelum sprite dibuat
  const h = header(depth, current);
  const f = footer(depth);
  const q = quickbar(waText);
  return `${head({ depth, ...meta })}
<body${hasHero ? ' class="has-hero"' : ''} data-theme="paper">
  ${bodyExtra}${h}
  <main id="main">
${main}
  </main>
  ${f}
  ${q}
  ${sprite()}
</body>
</html>
`;
}

/* ========================================================================== */
/* Komponen bersama                                                            */
/* ========================================================================== */
const label = (idx, text) => `<p class="label">${idx ? `<span class="label__idx">${idx}</span>` : ''}${text}</p>`;

const breadcrumb = (p, trail) => {
  const items = [['Beranda', p.home()], ...trail];
  return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${items.map(([l, href], i) => (i === items.length - 1 ? `<li><span aria-current="page">${l}</span></li>` : `<li><a href="${href}">${l}</a></li>`)).join('')}</ol></nav>`;
};
const breadcrumbLd = (trail) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['Beranda', ''], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site.url}/${path}` })),
});

const filterGroup = (labelText, target, options, noun) => `<div class="filter" role="group" aria-label="${labelText}" data-filter-group="${target}" data-noun="${noun}">
${options.map(([v, l, extra = ''], i) => `          <button type="button" class="filter__btn" aria-pressed="${i === 0}" data-filter="${v}">${extra}${l}</button>`).join('\n')}
        </div>
        <p class="sr-only" aria-live="polite" data-filter-status></p>`;

const tintFilter = (target) => filterGroup('Saring berdasarkan tingkat gelap', target, [
  ['all', 'Semua'],
  ['terang', 'Terang', '<span class="swatch" style="--o:.25"></span>'],
  ['sedang', 'Sedang', '<span class="swatch" style="--o:.6"></span>'],
  ['gelap', 'Gelap', '<span class="swatch" style="--o:.9"></span>'],
], 'produk');

/** Kartu produk dengan visual resmi, bar tingkat gelap, dan meter spesifikasi */
function pcard(x, p, h = 'h3') {
  const s = x.specs;
  return `<article class="pcard" data-tags="${x.tone}" data-animate>
            <div class="pcard__media">${img(p, `kv-${x.slug}`, { sizes: '(min-width: 1100px) 30vw, 80vw', max: 880 })}<span class="pcard__tag">${esc(x.badge || toneLabel[x.tone])}</span></div>
            <div class="pcard__body">
              <div>
                <${h} class="pcard__name"><a href="${p.page(x.slug)}">${x.name}</a></${h}>
                <p class="pcard__desc">${esc(x.tagline)} · ${esc(x.short)}</p>
              </div>
              <div class="tint" style="--vlt:${s.vlt / 100}" aria-label="Cahaya tembus ${fmt(s.vlt)} persen">
                <div class="tint__labels"><span>Bening</span><span>VLT ${fmt(s.vlt)}%</span><span>Gelap</span></div>
                <div class="tint__bar"></div>
              </div>
              <div class="specs">
                <div class="spec"><div class="spec__row"><span class="spec__k">Tolak panas</span><span class="spec__v">${fmt(s.tser)}%</span></div><div class="meter meter--heat"><i style="--v:${s.tser}%"></i></div></div>
                <div class="spec"><div class="spec__row"><span class="spec__k">Tolak UV</span><span class="spec__v">${fmt(s.uv)}%</span></div><div class="meter"><i style="--v:${s.uv}%"></i></div></div>
              </div>
              <p class="pcard__foot">Lihat detail ${icon('arrow')}</p>
            </div>
          </article>`;
}
const diamondCard = (p, h = 'h3') => `<article class="pcard pcard--diamond" data-tags="all" data-theme="ink">
            <div class="pcard__media">${img(p, 'v12-diamond', { alt: '' })}<span class="pcard__tag">Seri tertinggi</span></div>
            <div class="pcard__body">
              <div>
                <${h} class="pcard__name"><a href="${p.page('diamond')}">V12 Diamond</a></${h}>
                <p class="pcard__desc">Multi-layered metal diperkuat emas*. Pantulan panas terbaik, kekuatan dan daya tahan tertinggi. Tersedia Diamond Plus.</p>
              </div>
              <p class="pcard__foot">Lihat Diamond Series ${icon('arrow')}</p>
            </div>
          </article>`;

function productRail(p, { title = 'h3', id = 'rail' } = {}) {
  return `<div class="rail" data-rail>
          <div class="rail__head">
            ${tintFilter(`#${id}`)}
            <div class="rail__controls">
              <button class="rail__btn" type="button" data-rail-prev aria-label="Geser ke kiri">${icon('chev-l')}</button>
              <button class="rail__btn" type="button" data-rail-next aria-label="Geser ke kanan">${icon('chev-r')}</button>
            </div>
          </div>
          <div class="rail__track" id="${id}" data-rail-track tabindex="0" role="region" aria-label="Daftar kaca film mobil V-KOOL, geser untuk melihat semua">
          ${byDarkness.map((x) => pcard(x, p, title)).join('\n          ')}
          ${diamondCard(p, title)}
          </div>
        </div>`;
}

/** "Mulai dari kebutuhan": tiga situasi nyata → seri yang direkomendasikan */
const NEEDS = [
  ['photo/heat-problem', 'heat', 'Kabin cepat panas?', 'Pilih penolakan panas tertinggi.', 'v-kool-10'],
  ['photo/privacy-mirror', 'privacy', 'Butuh privasi?', 'Gelap, dengan 96% panas inframerah ditolak.', 'v-kool-vip'],
  ['photo/sunroof', 'sun', 'Ingin kabin tetap terang?', 'Bening seperti tanpa film, tetap sejuk.', 'v-kool-70'],
];
const needs = (p) => `<ul class="needs" tabindex="0" aria-label="Rekomendasi berdasarkan kebutuhan, geser untuk melihat semua">
${NEEDS.map(([im, ic, t, d, slug]) => { const x = products.find((y) => y.slug === slug); return `          <li class="need"><a href="${p.page(slug)}">${img(p, im, { alt: '', sizes: '(min-width: 900px) 33vw, 90vw', max: 800 })}<span class="need__body"><span class="need__icon">${icon(ic)}</span><strong class="need__q">${t}</strong><span>${d}</span><span class="need__pick">${x.name} · VLT ${fmt(x.specs.vlt)}% · TSER ${fmt(x.specs.tser)}% ${icon('arrow')}</span></span></a></li>`; }).join('\n')}
        </ul>`;

/** Diagram cara kerja: IR dipantulkan, UV diblok, cahaya tampak diteruskan */
const diagram = () => `<figure class="diagram" data-animate>
          <svg viewBox="0 0 560 320" role="img" aria-labelledby="dg-t dg-d">
            <title id="dg-t">Cara kerja kaca film V-KOOL</title>
            <desc id="dg-d">Sinar matahari mengenai kaca. Panas inframerah dipantulkan kembali, sinar ultraviolet diblokir, dan cahaya tampak diteruskan ke dalam kabin.</desc>
            <circle cx="70" cy="70" r="34" fill="#f2c14e"/>
            <g stroke="#f2c14e" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `<line x1="${(70 + Math.cos(r) * 44).toFixed(1)}" y1="${(70 + Math.sin(r) * 44).toFixed(1)}" x2="${(70 + Math.cos(r) * 56).toFixed(1)}" y2="${(70 + Math.sin(r) * 56).toFixed(1)}"/>`; }).join('')}</g>
            <rect x="300" y="20" width="22" height="280" rx="4" fill="currentColor" opacity=".08"/>
            <rect x="296" y="20" width="6" height="280" rx="2" fill="#2d6a9f"/>
            <text x="286" y="312" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="12" fill="currentColor" opacity=".6">KACA + V-KOOL</text>
            <text x="440" y="312" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="12" fill="currentColor" opacity=".6">KABIN</text>
            <path class="ray ray--ir" d="M110 96 L294 150 L150 236"/>
            <path class="ray ray--uv" d="M112 112 L294 196"/>
            <path class="ray ray--vis" d="M108 80 L294 110 L520 150"/>
            <circle cx="294" cy="196" r="7" fill="#7a5cc8"/>
            <text x="150" y="258" font-family="IBM Plex Mono, monospace" font-size="13" fill="#d9663a">IR dipantulkan</text>
            <text x="200" y="214" font-family="IBM Plex Mono, monospace" font-size="13" fill="#7a5cc8">UV diblok</text>
            <text x="372" y="176" font-family="IBM Plex Mono, monospace" font-size="13" fill="#a87a08">Cahaya tampak masuk</text>
          </svg>
          <ul class="diagram__legend">
            <li><span><i class="key" style="background:#d9663a"></i>Inframerah</span><strong><small>hingga</small> 98%</strong>ditolak</li>
            <li><span><i class="key" style="background:#7a5cc8"></i>Ultraviolet</span><strong>99%</strong>diblok</li>
            <li><span><i class="key" style="background:#e9b949"></i>Cahaya tampak</span><strong><small>hingga</small> 70%</strong>diteruskan</li>
          </ul>
        </figure>`;

/** Fitur teknologi V-KOOL (dari materi resmi di situs lama) */
const TECH = [
  ['heat', 'Optimum temperature', 'Menolak hingga 98% panas inframerah, menjaga kabin tetap sejuk dan nyaman.'],
  ['layers', 'Stealth technology', 'Proses complex sputter metalized multi-layer dielectric coating.'],
  ['shield', 'Reflect heat', 'Menolak panas dan sinar ultraviolet, sehingga berkendara lebih nyaman.'],
  ['gem', '7 lapis dengan emas*', 'Tujuh lapis multi-layered dielectric rare metals yang diperkuat emas.'],
  ['tech', 'Teknologi XIR', 'Proses sputtering eksklusif, dikembangkan di Silicon Valley dan diproduksi di Dresden, Jerman.'],
  ['clarity', 'Spectrally-selective', 'Panas ditolak, cahaya tampak tetap masuk. Pandangan tetap jernih, bahkan dengan seri bening.'],
];
const featureMatrix = (items) => `<ul class="features">
${items.map(([ic, t, d, stat]) => `          <li class="feature"><span class="feature__icon">${icon(ic)}</span>${stat ? `<span class="feature__stat">${stat}</span>` : ''}<h3 class="h4">${esc(t)}</h3><p>${esc(d)}</p></li>`).join('\n')}
        </ul>`;

const REVIEWS = [
  ['Saya selalu memasang kaca film V-KOOL di sini. Teknisinya sudah sangat berpengalaman, pemasangannya bagus dan rapi.', 'Liongky Sidharta'],
  ['Pemasangan baik, staff cepat respon, pemasangan juga bersih. Teknisi jujur dan baik.', 'Andrean Pratama'],
  ['Pasang kaca film di sini sudah pasti terjamin ori, pelayanan ramah dan cepat, ruang tunggu nyaman.', 'Theresia Evelyn'],
  ['Pelayanan baik dan sales menjelaskan dengan detail. Sudah langganan, dealer resmi di Surabaya terlama.', 'Vanessa Valerienne'],
  ['Tempat setelah renovasi sangat bagus dan nyaman. Pemasangan juga baik, teknisi handal.', 'Synrivia Gunawan'],
  ['Ada ruang tunggu, pelayanan cepat. Penanganan keluhan tidak banyak persyaratan.', 'Ariawan Wangsa Seputera'],
];
const quotes = (list) => `<div class="quotes" tabindex="0" role="region" aria-label="Ulasan pelanggan, geser untuk melihat semua">
${list.map(([q, n]) => `          <figure class="quote">${icon('quote', 'quote__mark')}<blockquote><p>${esc(q)}</p></blockquote><figcaption>${esc(n)} · Ulasan Google</figcaption></figure>`).join('\n')}
        </div>`;

const STEPS = [
  ['message', 'Konsultasi', 'Chat WhatsApp atau datang langsung. Ceritakan mobil dan kebutuhan Anda.'],
  ['sample', 'Lihat sampel', 'Bandingkan tingkat gelap dan penolakan panas secara langsung di showroom.'],
  ['wrench', 'Pemasangan', 'Dikerjakan teknisi berpengalaman, biasanya selesai dalam beberapa jam.'],
  ['badge', 'Cek hasil', 'Periksa hasil bersama teknisi sebelum mobil Anda bawa pulang.'],
];
const steps = (list) => `<ol class="steps">
${list.map(([ic, t, d]) => `          <li class="step"><span class="step__icon">${icon(ic)}</span><h3 class="h4">${esc(t)}</h3><p>${esc(d)}</p></li>`).join('\n')}
        </ol>`;

const FAQ = [
  ['Berapa lama waktu pemasangan kaca film?', 'Biasanya selesai dalam beberapa jam, tergantung jenis kendaraan dan jumlah kaca. Anda bisa menunggu di ruang tunggu kami.'],
  ['Apa yang membuat V-KOOL berbeda dari kaca film lain?', 'V-KOOL memakai teknologi sputtered spectrally-selective: panas inframerah ditolak, sementara cahaya tampak tetap masuk sehingga pandangan tetap jernih, bahkan pada seri bening seperti V-KOOL 70.'],
  ['Seri mana yang cocok untuk kaca depan?', 'Umumnya dipilih seri terang seperti V-KOOL 70 agar pandangan tetap jelas, terutama di malam hari. Tim kami merekomendasikan sesuai mobil Anda.'],
  ['Bisakah kaca film dipasang saat mobil basah atau hujan?', 'Bisa. Pemasangan kaca film V-KOOL tetap dapat dilakukan saat mobil basah atau cuaca hujan.'],
  ['Apakah promo berlaku untuk semua produk?', 'Promo berlaku untuk berbagai produk V-KOOL untuk mobil, rumah, dan bisnis. Tanyakan syarat dan periode promo ke tim kami.'],
];
const faqList = (list) => `<div class="faq__list">
${list.map(([q, a]) => `          <details><summary>${esc(q)}${icon('plus')}</summary><p>${esc(a)}</p></details>`).join('\n')}
        </div>`;

const topicLabel = { 'kaca-film': 'Kaca film', ppf: 'PPF', coating: 'Coating' };
function postCard(x, p, { featured = false, h = 'h3' } = {}) {
  return `<article class="post${featured ? ' post--featured' : ''}" data-tags="${x.topic}">
            <div class="post__media">${x.image ? img(p, `blog/${x.image}`, { sizes: featured ? '(min-width: 960px) 58vw, 100vw' : '(min-width: 960px) 30vw, 100vw', eager: featured }) : ''}</div>
            <div>
              <p class="post__meta"><span class="tag tag--${x.topic}">${topicLabel[x.topic]}</span><time datetime="${x.date}">${dateID(x.date)}</time><span>${readMin(x.words)} menit</span></p>
              <${h} class="post__title"><a href="${p.page(x.slug)}">${nb(esc(x.title))}</a></${h}>
              ${featured ? `<p class="post__excerpt mt-5">${esc(x.excerpt)}</p>` : ''}
            </div>
          </article>`;
}

const promoSection = (p, source) => `<section class="section" data-theme="ink" id="promo" aria-labelledby="promo-title">
      <div class="container promo">
        <div class="promo__visual">
          ${shot(p, 'photo/promo-hut25', 'Poster promo HUT ke-25', { sizes: '(min-width: 960px) 25vw, 50vw' })}
          ${shot(p, 'photo/promo-merch', 'Bonus untuk pelanggan', { alt: 'Merchandise bonus: mug, bantal jok, dan kit perawatan V-KOOL' })}
          ${shot(p, 'photo/store-merch', 'Showroom Kedungsari', { alt: 'Merchandise di showroom V-KOOL Kedungsari' })}
        </div>
        <div>
          <p class="promo__badge">${site.promo.kicker}</p>
          <h2 id="promo-title" class="h2">Diskon hingga <span class="gold">30%</span> + cashback Rp250.000</h2>
          <p class="lead">Untuk pemasangan full kaca film V-KOOL di workshop Kedungsari.</p>
          <ul class="promo__perks">
            <li>${icon('percent')}Diskon hingga 30% untuk pemasangan full kaca film</li>
            <li>${icon('tag')}Cashback Rp250.000</li>
            <li>${icon('car-wash')}Gratis cuci mobil</li>
            <li>${icon('gift')}Gratis coating kaca depan</li>
          </ul>
          <a class="btn btn--wa btn--lg" href="${wa('Halo, saya ingin klaim promo HUT ke-25 V-KOOL Kedungsari.')}" ${ext} data-wa-source="promo-${source}">${icon('wa')}Klaim promo</a>
          <p class="promo__fine">${site.promo.fine}</p>
        </div>
      </div>
    </section>`;

const hoursText = () => (site.hours ? site.hours.map((h) => `${h.days} ${h.time}`).join(' · ') : 'Konfirmasi jam buka via WhatsApp');

const visitSection = (p) => `<section class="section" data-theme="ink" aria-labelledby="visit-title">
      <div class="container visit">
        <div class="visit__media">${img(p, 'real/store-facade', { alt: 'Fasad showroom V-KOOL Kedungsari di Jl. Kedungsari', sizes: '(min-width: 960px) 55vw, 100vw' })}</div>
        <div class="visit__info">
          ${label('', 'Kunjungi workshop')}
          <h2 id="visit-title" class="h2">Mampir ke Kedungsari 105</h2>
          <ul class="info-list">
            <li>${icon('pin')}<p><strong>Alamat</strong><span>${site.address.lines.join(' ')}</span></p></li>
            <li>${icon('clock')}<p><strong>Jam buka</strong><span>${hoursText()}</span></p></li>
            <li>${icon('phone')}<p><strong>Telepon / WhatsApp</strong><span>${site.phoneDisplay} · 3 nomor marketing lain di halaman kontak</span></p></li>
          </ul>
          <div class="page-hero__actions">
            <a class="btn btn--wa" href="${wa('Halo, saya ingin datang ke workshop V-KOOL Kedungsari.')}" ${ext} data-wa-source="visit">${icon('wa')}Atur jadwal datang</a>
            <a class="btn btn--ghost" href="${site.mapsUrl}" ${ext}>${icon('pin')}Buka rute</a>
          </div>
        </div>
      </div>
    </section>`;

/* ========================================================================== */
/* Beranda                                                                     */
/* ========================================================================== */
function homePage() {
  const depth = 0;
  const p = P(depth);
  const marqueeItems = portfolio.filter((x, i, a) => a.findIndex((y) => y.name === x.name) === i).map((x) => `<span class="marquee__item">${icon('building')}<strong>${esc(x.name)}</strong>${esc(x.location.split(',').pop().trim())}</span>`).join('');
  const svcRows = [
    { s: services.find((x) => x.key === 'gedung'), main: 'real/bldg-install', mainAlt: 'Tim V-KOOL Kedungsari memasang kaca film di jendela gedung tinggi', inset: 'real/apt-window', label: 'Rumah, apartemen, kantor', feats: [['heat', 'Ruangan lebih sejuk'], ['uv', 'Furnitur tidak cepat pudar'], ['glare', 'Silau berkurang'], ['zap', 'Beban AC lebih ringan']] },
    { s: services.find((x) => x.key === 'ppf'), main: 'photo/ppf-headlight', mainAlt: 'Pemasangan paint protection film pada lampu depan mobil', inset: 'real/ppf-hood', label: 'Paint Protection Film', feats: [['heal', 'Tru-Heal: baret halus pulih sendiri'], ['droplets', 'Aqua-Coat hidrofobik'], ['chemical', 'Tahan bahan kimia'], ['shield', 'Lulus uji kerikil SAE J400']] },
    { s: services.find((x) => x.key === 'coating'), main: 'real/bay-polish', mainAlt: 'Teknisi memoles mobil hitam di coating bay V-KOOL Kedungsari', inset: 'photo/coating-beads', label: 'Nano Ceramic Coating VProTec', feats: [['droplets', 'Air & minyak tidak menempel'], ['sparkles', 'Kilap ekstra'], ['sun', 'Tahan panas & hujan'], ['brush', 'Mudah dibersihkan']] },
  ];

  const main = `    <section class="hero" data-theme="ink" aria-labelledby="hero-title">
      <div class="hero__media">
        ${img(p, 'real/store-facade', { eager: true, alt: '', sizes: '100vw' })}
        <video data-hero-video muted loop playsinline preload="none" aria-hidden="true">
          <source data-src="${p.asset('media/hero-loop.webm')}" type="video/webm">
          <source data-src="${p.asset('media/hero-loop.mp4')}" type="video/mp4">
        </video>
      </div>
      <button class="hero__pause" type="button" aria-pressed="false" data-hero-pause hidden>${icon('pause', 'icon--pause')}${icon('play', 'icon--play')}<span data-label>Jeda video</span></button>
      <div class="container">
        ${label('', `${icon('badge')}Dealer resmi V-KOOL · Surabaya · sejak 2000`)}
        <h1 id="hero-title" class="h1 mt-5">Kabin sejuk, pandangan tetap jernih.</h1>
        <p class="lead">Kaca film V-KOOL asli, dipasang teknisi berpengalaman di workshop kami di Jl. Kedungsari. Konsultasi gratis, selesai dalam hitungan jam.</p>
        <div class="hero__actions" data-hero-cta>
          <a class="btn btn--wa btn--lg" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi dan cek harga kaca film.')}" ${ext} data-wa-source="hero">${icon('wa')}Cek harga via WhatsApp</a>
          <a class="btn btn--ghost btn--lg" href="#produk">Pilih kaca film ${icon('arrow-down', 'icon--arrow')}</a>
        </div>
        <ul class="hero__strip">
          <li>${icon('heat')}<span><strong>98%</strong>panas inframerah ditolak</span></li>
          <li>${icon('uv')}<span><strong>99%</strong>sinar UV diblok</span></li>
          <li>${icon('award')}<span><strong>25 th</strong>dealer resmi di Surabaya</span></li>
          <li>${icon('rain')}<span><strong>Hujan?</strong>tetap bisa dipasang</span></li>
        </ul>
      </div>
    </section>

    <div class="marquee" aria-label="Contoh gedung yang memakai kaca film V-KOOL">
      <div class="marquee__track">${marqueeItems}<span class="marquee__dup" aria-hidden="true">${marqueeItems}</span></div>
    </div>

    <section class="section" id="teknologi" aria-labelledby="tech-title">
      <div class="container">
        <div class="howit">
          <div>
            ${label('01', 'Teknologi')}
            <h2 id="tech-title" class="h2 mt-5">Panas ditolak, cahaya tetap masuk.</h2>
            <p class="lead mt-5">Kaca film biasa membuat kabin gelap agar terasa sejuk. V-KOOL bekerja selektif: ia memantulkan panas inframerah dan memblok UV, tapi tetap meneruskan cahaya tampak. Hasilnya, kabin sejuk tanpa harus gelap.</p>
            <a class="link mt-5" href="${p.page('tentang')}#teknologi">Tentang teknologi XIR ${icon('arrow')}</a>
          </div>
          ${diagram()}
        </div>
        <div class="mt-7">${featureMatrix(TECH)}</div>
      </div>
    </section>

    <section class="section" data-theme="ink" id="produk" aria-labelledby="produk-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('02', 'Kaca film mobil')}
          <h2 id="produk-title" class="h2">Tujuh tingkat gelap. Satu standar penolakan panas.</h2>
          <p class="sec-head__side">Semua seri menolak 99% UV. Pilih berdasarkan seberapa gelap yang Anda mau (VLT) dan seberapa sejuk kabinnya (TSER).</p>
        </header>
        <h3 class="h3">Mulai dari kebutuhan Anda</h3>
        <div class="mt-5">${needs(p)}</div>
        <h3 class="h3 mt-7" style="margin-bottom:var(--s5)">Atau lihat semua seri</h3>
        ${productRail(p)}
        <div class="split mt-7">
          ${img(p, 'photo/carv12', { alt: 'Contoh kombinasi: kaca depan V-KOOL 70, samping V-KOOL VIP, belakang V-KOOL X15', sizes: '(min-width: 960px) 45vw, 100vw' })}
          <div>
            <h3 class="h3">Tidak harus satu jenis untuk semua kaca</h3>
            <p class="muted mt-5">Kombinasi yang sering dipilih: <strong>depan V-KOOL 70</strong> agar tetap terang di malam hari, <strong>samping VIP</strong> untuk privasi, dan <strong>belakang X15</strong>.</p>
            <a class="link mt-5" href="${p.page('produk')}#bandingkan">Bandingkan semua angka di tabel ${icon('arrow')}</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="layanan" aria-labelledby="layanan-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('03', 'Layanan lain')}
          <h2 id="layanan-title" class="h2">Bukan hanya kaca film mobil.</h2>
          <p class="sec-head__side">Gedung, cat, dan kilap mobil Anda juga bisa dilindungi. Semuanya dikerjakan tim yang sama di Kedungsari.</p>
        </header>
        <div class="svc-list">
${svcRows.map((r) => `          <article class="svc">
            <div class="svc__media">
              <div class="main">${img(p, r.main, { alt: r.mainAlt, sizes: '(min-width: 960px) 55vw, 100vw' })}</div>
              <div class="svc__inset">${img(p, r.inset, { alt: '', sizes: '20vw' })}</div>
            </div>
            <div class="svc__body">
              ${label('', r.label)}
              <h3 class="h2">${esc(r.s.title)}</h3>
              <p>${esc(r.s.lead)}</p>
              <ul class="mini-features">${r.feats.map(([ic, t]) => `<li>${icon(ic)}${esc(t)}</li>`).join('')}</ul>
              <div class="page-hero__actions">
                <a class="btn btn--accent" href="${p.page(r.s.slug)}">Pelajari<span class="sm-sr"> ${esc(r.s.short)}</span> ${icon('arrow', 'icon--arrow')}</a>
                <a class="btn btn--ghost" href="${wa(r.s.cta.wa)}" ${ext} data-wa-source="home-${r.s.key}">${icon('wa')}Tanya harga</a>
              </div>
            </div>
          </article>`).join('\n')}
        </div>
      </div>
    </section>

    ${promoSection(p, 'home')}

    <section class="section" id="tentang" aria-labelledby="ws-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('04', 'Workshop Kedungsari')}
          <h2 id="ws-title" class="h2">25 tahun di Jalan Kedungsari.</h2>
          <p class="sec-head__side">Dealer resmi V-KOOL sejak tahun 2000. Workshop sendiri dengan coating bay, ruang tunggu nyaman, dan tim yang juga mengerjakan proyek gedung.</p>
        </header>
        <dl class="stats">
          <div class="stat"><dt class="sr-only">Tahun berdiri</dt><dd class="stat__num">2000</dd><dd class="stat__label">Tahun berdiri</dd></div>
          <div class="stat"><dt class="sr-only">Pengalaman</dt><dd class="stat__num"><span data-count="25">25</span> th</dd><dd class="stat__label">Pengalaman pemasangan</dd></div>
          <div class="stat"><dt class="sr-only">Seri kaca film</dt><dd class="stat__num" data-count="${products.length}">${products.length}</dd><dd class="stat__label">Seri kaca film mobil + Diamond</dd></div>
          <div class="stat"><dt class="sr-only">Proyek gedung</dt><dd class="stat__num" data-count="${portfolio.length}">${portfolio.length}</dd><dd class="stat__label">Gedung di portofolio V-KOOL</dd></div>
        </dl>
        <div class="mosaic mt-7">
          ${shot(p, 'real/store-facade', 'Fasad showroom', { cls: 'shot--wide', alt: 'Fasad showroom V-KOOL Kedungsari', sizes: '(min-width: 900px) 50vw, 100vw' })}
          ${shot(p, 'real/bay-shine', 'Coating bay', { cls: 'shot--tall', alt: 'Mobil hitam mengilap di coating bay' })}
          ${shot(p, 'real/bldg-ladder', 'Proyek gedung', { cls: 'shot--tall', alt: 'Teknisi memasang kaca film di gedung tinggi' })}
          ${shot(p, 'real/showroom-consult', 'Meja konsultasi', { alt: 'Konsultasi pelanggan di showroom' })}
          ${shot(p, 'real/tint-window-install', 'Pemasangan kaca samping', { alt: 'Teknisi memasang kaca film pada jendela samping mobil' })}
          ${shot(p, 'real/awards-trophy', 'Lemari penghargaan', { cls: 'shot--wide', alt: 'Lemari trofi penghargaan di showroom', sizes: '(min-width: 900px) 50vw, 100vw' })}
        </div>
        <p class="mt-6"><a class="link" href="${p.page('tentang')}">Tentang kami & penghargaan ${icon('arrow')}</a></p>
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="proses-title">
      <div class="container">
        <header class="sec-head">
          ${label('05', 'Cara kerja')}
          <h2 id="proses-title" class="h2">Dari chat sampai mobil siap dibawa pulang.</h2>
        </header>
        ${steps(STEPS)}
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="ulasan-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('06', 'Ulasan Google')}
          <h2 id="ulasan-title" class="h2">Kata pelanggan di Kedungsari.</h2>
          <p class="sec-head__side"><a class="link" href="${site.mapsUrl}" ${ext}>Baca semua ulasan di Google Maps ${icon('arrow-ur')}</a></p>
        </header>
        ${quotes(REVIEWS)}
      </div>
    </section>

    <section class="section" id="faq" aria-labelledby="faq-title">
      <div class="container split" style="align-items:start">
        <header>
          ${label('07', 'FAQ')}
          <h2 id="faq-title" class="h2 mt-5">Yang sering ditanyakan</h2>
          <p class="muted mt-5">Belum terjawab? <a class="text-link" href="${wa('Halo, saya punya pertanyaan soal kaca film.')}" ${ext} data-wa-source="faq">Tanya langsung via WhatsApp</a>.</p>
          ${shot(p, 'photo/tint-wet', 'Pemasangan basah: tetap bisa saat hujan', { cls: 'mt-6 faq__shot', alt: 'Teknisi memasang kaca film dengan metode basah', sizes: '(min-width: 960px) 40vw, 100vw' })}
        </header>
        ${faqList(FAQ)}
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="blog-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('08', 'Blog')}
          <h2 id="blog-title" class="h2">Tips &amp; panduan terbaru</h2>
          <p class="sec-head__side"><a class="link" href="${p.page('blog')}">Semua ${posts.length} artikel ${icon('arrow')}</a></p>
        </header>
        <div class="posts posts--rail" tabindex="0" role="region" aria-label="Artikel terbaru, geser untuk melihat semua">
          ${posts.slice(0, 3).map((x) => postCard(x, p)).join('\n          ')}
        </div>
      </div>
    </section>

    ${visitSection(p)}`;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'AutomotiveBusiness', '@id': `${site.url}/#business`,
      name: `${site.name} Surabaya`, description: 'Dealer resmi kaca film V-KOOL di Surabaya sejak 2000. Kaca film mobil dan gedung, paint protection film (PPF), dan coating.',
      url: `${site.url}/`, image: `${site.url}/assets/img/og-image.jpg`, logo: `${site.url}/assets/img/logo-vkool-kedungsari.png`,
      telephone: site.phone, email: site.email, foundingDate: '2000',
      address: { '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.city, addressRegion: site.address.region, postalCode: site.address.postalCode, addressCountry: 'ID' },
      hasMap: site.mapsUrl, areaServed: 'Surabaya', sameAs: site.social.map((s) => s.url),
      ...(site.hours ? { openingHours: site.hours.map((h) => h.schema) } : {}),
    },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  const posterSrc = variants('real/store-facade');
  return shell({
    depth, current: '', hasHero: true, path: '',
    title: 'Kaca Film V-KOOL Surabaya, Dealer Resmi sejak 2000',
    description: 'Dealer resmi V-KOOL Surabaya sejak 2000: kaca film mobil & gedung, PPF, coating. Tolak hingga 98% panas inframerah & 99% UV. Konsultasi gratis.',
    jsonld: ld,
    preload: `  <link rel="preload" as="image" href="${p.asset(`img/${posterSrc[posterSrc.length - 1].rel}`)}" imagesrcset="${posterSrc.map((x) => `${p.asset(`img/${x.rel}`)} ${webpSize(x.file).w}w`).join(', ')}" imagesizes="100vw" fetchpriority="high">\n`,
    main,
  });
}

/* ========================================================================== */
/* Produk                                                                      */
/* ========================================================================== */
const FEATURE_ICON = (t) => {
  const s = t.toLowerCase();
  if (s.includes('silau')) return 'glare';
  if (s.includes('uv')) return 'uv';
  if (s.includes('inframerah') || s.includes('panas') || s.includes('tser')) return 'heat';
  if (s.includes('jernih') || s.includes('optik')) return 'clarity';
  if (s.includes('metal') || s.includes('lapis')) return 'layers';
  if (s.includes('amerika') || s.includes('jerman')) return 'tech';
  return 'shield';
};

const gauge = (labelText, abbr, v, hint, mod, ic) => `<div class="gauge${mod ? ` gauge--${mod}` : ''}" style="--v:${v / 100}" data-animate>
              <svg viewBox="0 0 120 70" aria-hidden="true"><path class="gauge__track" d="M10 62 A50 50 0 0 1 110 62"/><path class="gauge__fill" d="M10 62 A50 50 0 0 1 110 62"/></svg>
              <span class="gauge__value"><span data-count="${v}">${fmt(v)}</span>%</span>
              <span class="gauge__label">${icon(ic)}${labelText} <abbr title="${labelText}" class="muted small">${abbr}</abbr></span>
              <span class="gauge__hint">${hint}</span>
            </div>`;

function productPage(x) {
  const depth = 1;
  const p = P(depth);
  const s = x.specs;
  const idx = byDarkness.findIndex((y) => y.slug === x.slug);
  const neighbors = [byDarkness[idx - 1], x, byDarkness[idx + 1]].filter(Boolean);
  const waAsk = `Halo, saya ingin tanya harga ${x.name} untuk mobil saya.`;
  const kv2 = existsSync(join(ROOT, `assets/img/photo/kv2-${x.slug}-600.webp`)) ? `photo/kv2-${x.slug}` : `kv-${x.slug}`;

  const main = `    <section class="container p-hero" aria-labelledby="p-title">
      <div>
        ${breadcrumb(p, [['Kaca film mobil', p.page('produk')], [x.name, '']])}
        ${label('', `${esc(x.tagline)} · kaca film ${toneLabel[x.tone].toLowerCase()}`)}
        <h1 id="p-title" class="h1 mt-5">${nb(x.name)}</h1>
        <p class="lead">${esc(x.description)}</p>
        <ul class="p-hero__chips" aria-label="Ringkasan spesifikasi">
          <li class="chip">${icon('eye')}VLT <strong>${fmt(s.vlt)}%</strong></li>
          <li class="chip">${icon('heat')}TSER <strong>${fmt(s.tser)}%</strong></li>
          <li class="chip">${icon('uv')}UV <strong>${fmt(s.uv)}%</strong></li>${s.irr ? `\n          <li class="chip">${icon('cool')}IR <strong>${s.irr}%</strong></li>` : ''}
        </ul>
        <div class="page-hero__actions">
          <a class="btn btn--wa btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="detail-${x.slug}">${icon('wa')}Tanya harga</a>
          <a class="btn btn--ghost btn--lg" href="${p.page('produk')}#bandingkan">Bandingkan semua</a>
        </div>
      </div>
      <div class="p-hero__visual">
        <div class="main">${img(p, kv2, { eager: true, alt: `Mobil dengan kaca film ${x.name}`, sizes: '(min-width: 960px) 50vw, 100vw' })}</div>
        <div class="badge">${img(p, `kv-${x.slug}`, { alt: `Logo seri ${x.name}`, sizes: '20vw', max: 480 })}</div>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="spek-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('01', 'Spesifikasi')}
          <h2 id="spek-title" class="h2">Empat angka yang menentukan rasa di kabin.</h2>
          <p class="sec-head__side">Data resmi V-KOOL. Geser simulator untuk membayangkan tingkat gelapnya.</p>
        </header>
        <div class="gauges">
          ${gauge('Cahaya tembus', 'VLT', s.vlt, 'Makin kecil, makin gelap.', '', 'eye')}
          ${gauge('Tolak panas', 'TSER', s.tser, 'Makin besar, kabin makin sejuk.', 'heat', 'heat')}
          ${gauge('Pantulan', 'VLR', s.vlr, 'Makin kecil, makin tidak seperti cermin.', 'vlr', 'scan')}
          ${gauge('Tolak UV', 'UVR', s.uv, 'Melindungi kulit dan interior.', 'uv', 'uv')}
        </div>
        <figure class="sim mt-7" style="--vlt:${s.vlt / 100}" data-sim>
          <div class="sim__stage">
            ${img(p, 'photo/sunroof', { alt: '', sizes: '100vw' })}
            <div class="sim__film" aria-hidden="true">${img(p, 'photo/sunroof', { alt: '', sizes: '100vw' })}</div>
            <div class="sim__handle" aria-hidden="true"><span>${icon('chev-l')}</span></div>
            <span class="sim__label sim__label--l">Dengan ${x.name}</span>
            <span class="sim__label sim__label--r">Tanpa film</span>
          </div>
          <label><span class="sr-only">Geser untuk membandingkan pandangan dengan dan tanpa ${x.name}</span><input type="range" min="0" max="100" value="55"></label>
          <figcaption>Simulasi tingkat gelap berdasarkan VLT ${fmt(s.vlt)}%. Warna aktual bisa berbeda, jadi lihat sampelnya langsung di showroom.</figcaption>
        </figure>
      </div>
    </section>

    <section class="section" aria-labelledby="fitur-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('02', 'Keunggulan')}
          <h2 id="fitur-title" class="h2">Kenapa memilih ${nb(x.name)}</h2>
          <div class="sec-head__side">
            <p class="h4">Umumnya dipilih untuk</p>
            <ul class="checklist mt-5">${x.bestFor.map((b) => `<li>${icon('check')}${esc(b)}</li>`).join('')}</ul>
          </div>
        </header>
        ${featureMatrix(x.features.map((f) => [FEATURE_ICON(`${f.title} ${f.text}`), f.title, f.text]))}
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="banding-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('03', 'Perbandingan')}
          <h2 id="banding-title" class="h2">${nb(x.name)} dan seri terdekat</h2>
          <p class="sec-head__side"><a class="link" href="${p.page('produk')}#bandingkan">Tabel semua produk ${icon('arrow')}</a></p>
        </header>
        <div class="table-wrap" role="region" aria-labelledby="banding-title" tabindex="0">
          <table class="spec-table">
            <thead><tr><th scope="col">Produk</th><th scope="col">VLT</th><th scope="col">TSER</th><th scope="col">VLR</th><th scope="col">Tolak UV</th></tr></thead>
            <tbody>
${neighbors.map((y) => `              <tr${y.slug === x.slug ? ' class="is-current"' : ''}><th scope="row">${y.slug === x.slug ? `${y.name}<span class="pill">Halaman ini</span>` : `<a href="${p.page(y.slug)}">${y.name}</a>`}<span class="spec-table__sub">${esc(y.tagline)}</span></th><td>${fmt(y.specs.vlt)}%</td><td>${fmt(y.specs.tser)}%</td><td>${fmt(y.specs.vlr)}%</td><td>${fmt(y.specs.uv)}%</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="lain-title">
      <div class="container">
        <header class="sec-head">
          ${label('04', 'Seri lain')}
          <h2 id="lain-title" class="h2">Masih menimbang?</h2>
        </header>
        ${productRail(p, { id: 'rail-lain' })}
      </div>
    </section>

    <section class="section" aria-label="Konsultasi">
      <div class="container">
        <div class="cta-panel">
          <div>
            <h2 class="h2">Lihat sampel ${nb(x.name)} langsung</h2>
            <p>Datang ke showroom Kedungsari untuk membandingkan sampel di kaca sungguhan, atau tanya dulu via WhatsApp.</p>
          </div>
          <div class="cta-panel__actions">
            <a class="btn btn--wa btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="detail-cta-${x.slug}">${icon('wa')}Tanya harga</a>
            <a class="btn btn--ghost btn--lg" href="${site.mapsUrl}" ${ext}>${icon('pin')}Rute ke showroom</a>
          </div>
        </div>
      </div>
    </section>`;

  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'Product', name: x.name, description: x.description, category: 'Kaca film otomotif',
      brand: { '@type': 'Brand', name: 'V-KOOL' }, image: `${site.url}/assets/img/kv-${x.slug}-880.webp`, url: `${site.url}/${x.slug}/`,
      additionalProperty: [['Visible Light Transmission (VLT)', s.vlt], ['Total Solar Energy Rejection (TSER)', s.tser], ['Visible Light Reflectance (VLR)', s.vlr], ['UV Rejection', s.uv]]
        .map(([name, value]) => ({ '@type': 'PropertyValue', name, value, unitText: '%' })),
    },
    breadcrumbLd([['Kaca film mobil', 'produk/'], [x.name, `${x.slug}/`]]),
  ];
  return shell({
    depth, current: 'produk', path: `${x.slug}/`,
    title: `${x.name} ${x.tagline} | V-KOOL Surabaya`,
    description: fitDesc(`${x.name}: VLT ${fmt(s.vlt)}%, tolak panas ${fmt(s.tser)}%, UV ${fmt(s.uv)}%. ${x.short}`, ' Dealer resmi V-KOOL Surabaya.'),
    jsonld: ld, waText: waAsk, main,
  });
}

function diamondPage() {
  const depth = 1;
  const p = P(depth);
  const waAsk = 'Halo, saya ingin tanya V12 Diamond Series dan Diamond Plus.';
  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="p-title">
      <div class="page-hero__bg">${img(p, 'photo/night-car', { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${breadcrumb(p, [['Kaca film mobil', p.page('produk')], ['V12 Diamond', '']])}
        <p class="label gold">${icon('gem')}Seri tertinggi V-KOOL</p>
        <h1 id="p-title" class="h1 mt-5">V12 Diamond Series</h1>
        <p class="lead">Rangkaian kaca film V-KOOL terbaik yang bisa Anda dapatkan. Multi-layered metal yang diperkuat emas*, sangat baik memantulkan panas sekaligus meningkatkan kekuatan dan daya tahan.</p>
        <div class="page-hero__actions">
          <a class="btn btn--gold btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="detail-diamond">${icon('wa')}Konsultasi Diamond</a>
          <a class="btn btn--ghost btn--lg" href="${p.page('produk')}">Lihat seri lain</a>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="tier-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('01', 'Pilihan seri')}
          <h2 id="tier-title" class="h2">Diamond &amp; Diamond Plus</h2>
          <p class="sec-head__side">Spesifikasi teknis tiap varian bisa Anda lihat bersama sampelnya di showroom, atau tanyakan ke tim kami.</p>
        </header>
        <div class="split">
          <div class="split__media">${img(p, 'v12-diamond', { alt: 'Logo V12 Diamond' })}</div>
          <ul class="checklist">
            <li>${icon('gem')}<span><strong>Diamond</strong>: multi-layered metal diperkuat emas* untuk pantulan panas yang sangat baik dan daya tahan tinggi.</span></li>
            <li>${icon('award')}<span><strong>Diamond Plus</strong>: rangkaian kaca film V-KOOL terbaik. Tidak ada kompromi untuk kualitas.</span></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="fitur-title">
      <div class="container">
        <header class="sec-head">
          ${label('02', 'Keunggulan')}
          <h2 id="fitur-title" class="h2">Dibuat untuk yang tidak mau kompromi.</h2>
        </header>
        ${featureMatrix([
          ['layers', 'Multi-layered metal', 'Lapisan logam bertingkat yang diperkuat emas* untuk memantulkan panas.'],
          ['heat', 'Pantulan panas terbaik', 'Dirancang untuk kenyamanan kabin maksimal di iklim tropis.'],
          ['shield', 'Kuat dan tahan lama', 'Struktur berlapis meningkatkan kekuatan dan daya tahan film.'],
          ['tech', 'Teknologi XIR', 'Proses sputtering eksklusif dari Silicon Valley, diproduksi di Dresden, Jerman.'],
        ])}
      </div>
    </section>

    <section class="section" aria-label="Konsultasi">
      <div class="container">
        <div class="cta-panel">
          <div><h2 class="h2">Lihat sampel Diamond langsung</h2><p>Datang ke showroom Kedungsari untuk melihat dan merasakan perbedaannya.</p></div>
          <div class="cta-panel__actions">
            <a class="btn btn--wa btn--lg" href="${wa(waAsk)}" ${ext} data-wa-source="diamond-cta">${icon('wa')}Chat WhatsApp</a>
            <a class="btn btn--ghost btn--lg" href="${site.mapsUrl}" ${ext}>${icon('pin')}Rute ke showroom</a>
          </div>
        </div>
      </div>
    </section>`;
  return shell({
    depth, current: 'produk', hasHero: true, path: 'diamond/',
    title: 'V12 Diamond Series, Seri Tertinggi | V-KOOL Surabaya',
    description: 'V12 Diamond dan Diamond Plus: kaca film multi-layered metal diperkuat emas, seri tertinggi V-KOOL. Konsultasi di dealer resmi V-KOOL Surabaya.',
    jsonld: [breadcrumbLd([['Kaca film mobil', 'produk/'], ['V12 Diamond', 'diamond/']])], waText: waAsk, main,
  });
}

function produkPage() {
  const depth = 1;
  const p = P(depth);
  const sortTh = (i, l) => `<th scope="col" aria-sort="none"><button type="button" data-sort="${i}">${l}<span aria-hidden="true" class="sort-ind"></span></button></th>`;
  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="page-title">
      <div class="page-hero__bg">${img(p, 'photo/tinted-windows', { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${breadcrumb(p, [['Kaca film mobil', '']])}
        ${label('', `${products.length} seri + V12 Diamond`)}
        <h1 id="page-title" class="h1 mt-5">Temukan kaca film yang pas untuk mobil Anda</h1>
        <p class="lead">Dari bening seperti tanpa film sampai paling gelap. Semua menolak 99% sinar UV. Saring berdasarkan tingkat gelap, lalu bandingkan angkanya.</p>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="pilih-title">
      <div class="container">
        <h2 id="pilih-title" class="h3">Mulai dari kebutuhan Anda</h2>
        <div class="mt-5">${needs(p)}</div>
        <h2 class="h3 mt-7" style="margin-bottom:var(--s5)">Semua seri</h2>
        ${productRail(p)}
      </div>
    </section>

    <section class="section" id="bandingkan" aria-labelledby="tabel-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('01', 'Bandingkan')}
          <h2 id="tabel-title" class="h2">Semua angka dalam satu tabel</h2>
          <p class="sec-head__side">Ketuk judul kolom untuk mengurutkan. Data dari spesifikasi resmi V-KOOL.</p>
        </header>
        <div class="table-wrap" role="region" aria-labelledby="tabel-title" tabindex="0">
          <table class="spec-table" data-sortable>
            <thead><tr><th scope="col">Produk</th>${sortTh(1, 'VLT')}${sortTh(2, 'TSER')}${sortTh(3, 'VLR')}${sortTh(4, 'Tolak UV')}<th scope="col">Tingkat</th></tr></thead>
            <tbody>
${byDarkness.map((y) => `              <tr><th scope="row"><a href="${p.page(y.slug)}">${y.name}</a><span class="spec-table__sub">${esc(y.tagline)}</span></th><td data-v="${y.specs.vlt}">${fmt(y.specs.vlt)}%</td><td data-v="${y.specs.tser}">${fmt(y.specs.tser)}%</td><td data-v="${y.specs.vlr}">${fmt(y.specs.vlr)}%</td><td data-v="${y.specs.uv}">${fmt(y.specs.uv)}%</td><td>${toneLabel[y.tone]}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="sr-only" aria-live="polite" data-sort-status></p>
        <div class="features mt-7" style="border-top:0">
          <div class="feature"><span class="feature__icon">${icon('eye')}</span><h3 class="h4">VLT · Visible Light Transmission</h3><p>Persentase cahaya yang tembus. Makin kecil, makin gelap.</p></div>
          <div class="feature"><span class="feature__icon">${icon('heat')}</span><h3 class="h4">TSER · Total Solar Energy Rejection</h3><p>Total energi panas matahari yang ditolak. Makin besar, kabin makin sejuk.</p></div>
          <div class="feature"><span class="feature__icon">${icon('scan')}</span><h3 class="h4">VLR · Visible Light Reflectance</h3><p>Seberapa banyak cahaya dipantulkan. Makin kecil, kaca makin tidak seperti cermin.</p></div>
        </div>
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="kombinasi-title">
      <div class="container split">
        ${img(p, 'photo/carv12', { alt: 'Contoh kombinasi: kaca depan V-KOOL 70, samping V-KOOL VIP, belakang V-KOOL X15', sizes: '(min-width: 960px) 45vw, 100vw' })}
        <div>
          ${label('02', 'Kombinasi')}
          <h2 id="kombinasi-title" class="h2 mt-5">Tidak harus satu jenis untuk semua kaca</h2>
          <p class="lead mt-5">Kombinasi yang sering dipilih: depan V-KOOL 70, samping VIP, belakang X15. Kami bantu menyesuaikan dengan mobil dan kebiasaan berkendara Anda.</p>
          <a class="btn btn--wa mt-6" href="${wa('Halo, saya butuh rekomendasi kombinasi kaca film untuk mobil saya.')}" ${ext} data-wa-source="produk-kombinasi">${icon('wa')}Minta rekomendasi</a>
        </div>
      </div>
    </section>

    ${promoSection(p, 'produk')}`;
  return shell({
    depth, current: 'produk', hasHero: true, path: 'produk/',
    title: 'Bandingkan Kaca Film Mobil V-KOOL | V-KOOL Surabaya',
    description: 'Bandingkan semua kaca film mobil V-KOOL: V-KOOL 70, 40, 30, X15, VIP, 10, X05 dan V12 Diamond. Lihat tingkat gelap, tolak panas, dan tolak UV.',
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Kaca film mobil V-KOOL', itemListElement: [...byDarkness.map((y) => y.slug), 'diamond'].map((slug, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site.url}/${slug}/` })) },
      breadcrumbLd([['Kaca film mobil', 'produk/']]),
    ],
    main,
  });
}

/* ========================================================================== */
/* Layanan                                                                     */
/* ========================================================================== */
const SERVICE_MEDIA = {
  ppf: { hero: 'photo/ppf-headlight', gallery: [['real/ppf-hood', 'Pemasangan PPF di kap mesin'], ['photo/ppf-trim', 'Merapikan tepi film'], ['real/ppf-door', 'PPF pada pintu'], ['photo/ppf-spray', 'Pemasangan basah']] },
  coating: { hero: 'real/bay-polish', gallery: [['real/bay-shine', 'Hasil kilap setelah coating'], ['real/raize-bay', 'Toyota Raize di coating bay'], ['real/coat-applicator', 'Aplikasi coating'], ['real/bay-fortuner', 'Fortuner di coating bay']] },
  gedung: { hero: 'real/bldg-install', gallery: [['real/bldg-ladder', 'Pemasangan di gedung tinggi'], ['real/bldg-lift', 'Kaca lift kaca'], ['real/apt-window', 'Jendela apartemen'], ['real/apt-view', 'Pemandangan tetap jernih']] },
};
const SERVICE_ICONS = {
  ppf: ['droplets', 'heal', 'shield', 'chemical', 'palette', 'sparkles'],
  gedung: ['heat', 'uv', 'glare', 'clarity'],
};
const SERVICE_STEPS = {
  ppf: ['message', 'sparkles', 'wrench', 'badge'],
  coating: ['message', 'brush', 'sparkles', 'badge'],
  gedung: ['message', 'ruler', 'sample', 'wrench'],
};

function servicePage(x) {
  const depth = 1;
  const p = P(depth);
  const m = SERVICE_MEDIA[x.key];
  const others = services.filter((y) => y.slug !== x.slug);
  const formLink = `${p.page('contact')}?layanan=${x.key}#minta-penawaran`;
  const waBtn = (src, cls = 'btn--lg') => `<a class="btn btn--wa ${cls}" href="${wa(x.cta.wa)}" ${ext} data-wa-source="layanan-${x.key}-${src}">${icon('wa')}${x.cta.label}</a>`;
  const featureItems = x.features
    ? x.features.map((f, i) => [SERVICE_ICONS[x.key]?.[i] || 'shield', f.title, f.text])
    : null;

  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="p-title">
      <div class="page-hero__bg">${img(p, m.hero, { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${breadcrumb(p, [['Layanan', p.home('#layanan')], [x.short, '']])}
        ${label('', esc(x.kicker))}
        <h1 id="p-title" class="h1 mt-5">${nb(esc(x.title))}</h1>
        <p class="lead">${esc(x.lead)}</p>
        <div class="page-hero__actions">${waBtn('hero')}<a class="btn btn--ghost btn--lg" href="${formLink}">Isi form penawaran</a></div>
      </div>
    </section>

    <section class="section" aria-labelledby="intro-title">
      <div class="container split">
        <div>
          ${label('01', esc(x.intro.kicker))}
          <h2 id="intro-title" class="h2 mt-5">${esc(x.intro.title)}</h2>
          <p class="lead mt-5">${esc(x.intro.text)}</p>
          ${x.logo ? `<span class="brand-chip mt-6"><img src="${p.asset(`img/${x.logo.src}`)}" width="${x.logo.w}" height="${x.logo.h}" loading="lazy" alt="${esc(x.logo.alt)}"></span>` : ''}
        </div>
        <div class="mosaic" style="grid-auto-rows:200px">
          ${m.gallery.map(([b, c], i) => shot(p, b, c, { cls: i === 0 ? 'shot--tall' : '', sizes: '(min-width: 960px) 22vw, 50vw' })).slice(0, 3).join('\n          ')}
        </div>
      </div>
    </section>
${x.compare ? `
    <section class="section section--flush-top" aria-labelledby="beda-title">
      <div class="container">
        <header class="sec-head">${label('02', 'Cara kerja coating')}<h2 id="beda-title" class="h2">${x.compare.title}</h2></header>
        <ul class="coat-compare">
${x.compare.items.map((c) => `          <li><img src="${p.asset(`img/${c.src}`)}" width="293" height="293" loading="lazy" alt="Diagram: ${esc(c.text)}"><div><h3 class="h3">${c.label}</h3><p>${esc(c.text)}</p></div></li>`).join('\n')}
        </ul>
      </div>
    </section>` : ''}

    <section class="section" data-theme="ink" aria-labelledby="fitur-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label(x.compare ? '03' : '02', 'Keunggulan')}
          <h2 id="fitur-title" class="h2">${esc(x.featuresTitle)}</h2>
          ${x.uses ? `<div class="sec-head__side"><p class="h4">Cocok untuk</p><ul class="checklist mt-5">${x.uses.map((u, i) => `<li>${icon(['house', 'building', 'store', 'grid'][i] || 'check')}${esc(u)}</li>`).join('')}</ul></div>` : ''}
        </header>
        ${featureItems ? featureMatrix(featureItems) : ''}
        ${x.checklist ? `<ul class="checklist checklist--2">${x.checklist.map((c, i) => `<li>${icon(['droplets', 'sparkles', 'brush', 'shield', 'sun', 'check', 'chemical'][i] || 'check')}<span>${esc(c)}</span></li>`).join('')}</ul>` : ''}
        ${x.case ? `<div class="cta-panel mt-7" style="background:var(--bg-2)"><div>${label('', 'Studi kasus')}<h3 class="h3 mt-5">${esc(x.case.title)}</h3><p>${esc(x.case.text)}</p></div>${img(p, 'real/apt-view', { alt: 'Pemandangan dari apartemen setelah kaca film terpasang', sizes: '30vw' })}</div>` : ''}
      </div>
    </section>
${x.performance ? `
    <section class="section" aria-labelledby="uji-title">
      <div class="container">
        <header class="sec-head sec-head--split">${label('03', 'Teruji standar internasional')}<h2 id="uji-title" class="h2">${x.performance.title}</h2><p class="sec-head__side">${esc(x.performance.note)}</p></header>
        <div class="table-wrap" role="region" aria-labelledby="uji-title" tabindex="0">
          <table class="spec-table spec-table--wrap spec-table--stack">
            <thead><tr>${x.performance.columns.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
            <tbody>
${x.performance.rows.map(([a, ...r]) => `              <tr><th scope="row">${esc(a)}</th>${r.map((v, i) => `<td data-label="${esc(x.performance.columns[i + 1])}">${esc(v)}</td>`).join('')}</tr>`).join('\n')}
            </tbody>
          </table>
        </div>
      </div>
    </section>` : ''}

    <section class="section${x.performance ? ' section--flush-top' : ''}" aria-labelledby="proses-title">
      <div class="container">
        <header class="sec-head">${label('', 'Proses')}<h2 id="proses-title" class="h2">Langkah pengerjaan</h2></header>
        ${steps(x.steps.map((s, i) => [SERVICE_STEPS[x.key][i] || 'check', s.title, s.text]))}
        <div class="mosaic mt-7">
          ${m.gallery.map(([b, c]) => shot(p, b, c)).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="lain-title">
      <div class="container">
        <div class="cta-panel">
          <div>
            <h2 id="lain-title" class="h2">Siap melindungi ${x.key === 'gedung' ? 'ruangan' : 'mobil'} Anda?</h2>
            <p>Kirim ${x.key === 'gedung' ? 'foto jendela dan lokasi' : 'foto mobil Anda'} via WhatsApp. Tim kami membalas dengan rekomendasi dan estimasi harga.</p>
          </div>
          <div class="cta-panel__actions">${waBtn('cta')}<a class="btn btn--ghost btn--lg" href="${formLink}">Isi form penawaran</a></div>
        </div>
        <ul class="features mt-7">
          <li class="feature"><span class="feature__icon">${icon('car')}</span><h3 class="h4"><a class="link" href="${p.page('produk')}">Kaca film mobil ${icon('arrow')}</a></h3><p>${products.length} seri + V12 Diamond</p></li>
${others.map((y) => `          <li class="feature"><span class="feature__icon">${icon(y.key === 'ppf' ? 'shield' : y.key === 'coating' ? 'sparkles' : 'building')}</span><h3 class="h4"><a class="link" href="${p.page(y.slug)}">${esc(y.name)} ${icon('arrow')}</a></h3><p>${esc(y.kicker.split(' · ')[1] || y.kicker)}</p></li>`).join('\n')}
        </ul>
      </div>
    </section>`;

  return shell({
    depth, current: 'layanan', hasHero: true, path: `${x.slug}/`,
    title: x.meta.title, description: x.meta.description,
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'Service', name: x.title, serviceType: x.name, description: x.lead, url: `${site.url}/${x.slug}/`, areaServed: { '@type': 'City', name: 'Surabaya' }, provider: { '@type': 'AutomotiveBusiness', '@id': `${site.url}/#business`, name: `${site.name} Surabaya` } },
      breadcrumbLd([['Layanan', '#layanan'], [x.short, `${x.slug}/`]]),
    ],
    waText: x.cta.wa, main,
  });
}

/* ========================================================================== */
/* Tentang, Portofolio                                                         */
/* ========================================================================== */
const AWARDS = [
  ['image-77', 'ISO 9001:2000', 'Sistem manajemen mutu terdaftar'],
  ['image-79', 'Popular Science', 'Top 100 Invention of the Millennium (1999)'],
  ['image-80', 'Superbrands', 'Singapore’s Choice 2002/2003'],
  ['image-81', 'Auto Bild', 'Award 2009'],
  ['image-82', 'ENERGY STAR', 'Program efisiensi energi'],
  ['image-83', 'TFM 2003', 'Readers’ Choice Award Winner'],
  ['image-84', 'Top Brand', 'Merek pilihan konsumen'],
];

function tentangPage() {
  const depth = 1;
  const p = P(depth);
  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="page-title">
      <div class="page-hero__bg">${img(p, 'real/showroom-consult', { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${breadcrumb(p, [['Tentang', '']])}
        ${label('', 'Tentang kami')}
        <h1 id="page-title" class="h1 mt-5">Dealer resmi ${nb('V-KOOL')} di Surabaya sejak 2000</h1>
        <p class="lead">V-KOOL Kedungsari adalah dealer resmi produk V-KOOL yang berdiri sejak tahun 2000. Dengan teknisi berpengalaman dan ahli di bidangnya, kami terus berkomitmen memberikan pelayanan terbaik untuk setiap pelanggan.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="ws-title">
      <div class="container">
        <dl class="stats">
          <div class="stat"><dt class="sr-only">Tahun berdiri</dt><dd class="stat__num">2000</dd><dd class="stat__label">Tahun berdiri</dd></div>
          <div class="stat"><dt class="sr-only">Pengalaman</dt><dd class="stat__num"><span data-count="25">25</span> th</dd><dd class="stat__label">Pengalaman</dd></div>
          <div class="stat"><dt class="sr-only">Seri</dt><dd class="stat__num" data-count="${products.length}">${products.length}</dd><dd class="stat__label">Seri kaca film mobil</dd></div>
          <div class="stat"><dt class="sr-only">Layanan</dt><dd class="stat__num" data-count="${services.length + 1}">${services.length + 1}</dd><dd class="stat__label">Layanan perlindungan</dd></div>
        </dl>
        <div class="split mt-7">
          <div>
            ${label('01', 'Workshop')}
            <h2 id="ws-title" class="h2 mt-5">Dikerjakan di workshop sendiri.</h2>
            <p class="lead mt-5">Mobil Anda dikerjakan di area kerja tertutup yang bersih, lengkap dengan coating bay khusus. Sambil menunggu, Anda bisa bersantai di ruang tunggu.</p>
            <ul class="checklist mt-6">
              <li>${icon('badge')}Produk asli dari dealer resmi V-KOOL</li>
              <li>${icon('users')}Teknisi berpengalaman sejak tahun 2000</li>
              <li>${icon('sparkles')}Coating bay dan area detailing khusus</li>
              <li>${icon('sofa')}Ruang tunggu nyaman</li>
            </ul>
          </div>
          <div class="mosaic" style="grid-auto-rows:190px">
            ${shot(p, 'real/bay-wide', 'Coating bay', { cls: 'shot--tall' })}
            ${shot(p, 'real/showroom-consult', 'Meja konsultasi')}
            ${shot(p, 'real/tint-rear-install', 'Pemasangan kaca belakang')}
          </div>
        </div>
      </div>
    </section>

    <section class="section" data-theme="ink" id="teknologi" aria-labelledby="merek-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('02', 'Tentang merek V-KOOL')}
          <h2 id="merek-title" class="h2">Teknologi kaca film kelas dunia.</h2>
          <p class="sec-head__side">V-KOOL, merek dari Eastman Chemical Company, diakui secara global sebagai pemimpin kaca film sputtered spectrally-selective untuk otomotif dan arsitektural. Kualitasnya sudah dibuktikan ratusan ribu pelanggan di Indonesia.</p>
        </header>
        <div class="howit">${diagram()}${featureMatrix(TECH.slice(0, 4))}</div>
      </div>
    </section>

    <section class="section" id="penghargaan" aria-labelledby="award-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('03', 'Penghargaan')}
          <h2 id="award-title" class="h2">Diakui di tingkat internasional.</h2>
          <p class="sec-head__side">Penghargaan dan sertifikasi yang diraih merek V-KOOL secara global. Sebagian trofinya dipajang di showroom kami.</p>
        </header>
        <div class="mosaic" style="grid-auto-rows:220px">
          ${shot(p, 'real/awards-cabinet', 'Lemari penghargaan di showroom', { cls: 'shot--wide', sizes: '(min-width: 900px) 50vw, 100vw' })}
          ${shot(p, 'real/awards-trophy', 'Trofi & plakat', { cls: 'shot--wide', sizes: '(min-width: 900px) 50vw, 100vw' })}
        </div>
        <ul class="awards mt-6">
${AWARDS.map(([f, t, d]) => `          <li class="award"><span class="award__logo"><img src="${p.asset(`img/awards/${f}.webp`)}" width="120" height="120" loading="lazy" alt=""></span><h3 class="h4">${t}</h3><p>${d}</p></li>`).join('\n')}
        </ul>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="ulasan-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('04', 'Ulasan')}
          <h2 id="ulasan-title" class="h2">Dipercaya pelanggan Surabaya.</h2>
          <p class="sec-head__side"><a class="link" href="${site.mapsUrl}" ${ext}>Semua ulasan di Google ${icon('arrow-ur')}</a></p>
        </header>
        ${quotes(REVIEWS.slice(0, 3))}
      </div>
    </section>

    ${visitSection(p).replace('data-theme="ink"', 'data-theme="paper"')}`;
  return shell({
    depth, current: 'tentang', hasHero: true, path: 'tentang/',
    title: 'Tentang Kami: Dealer Resmi V-KOOL Surabaya sejak 2000',
    description: 'V-KOOL Kedungsari, dealer resmi V-KOOL di Surabaya sejak 2000. Workshop sendiri, teknisi berpengalaman, dan teknologi kaca film XIR kelas dunia.',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'AboutPage', url: `${site.url}/tentang/`, about: { '@type': 'AutomotiveBusiness', '@id': `${site.url}/#business`, name: `${site.name} Surabaya`, foundingDate: '2000' } }, breadcrumbLd([['Tentang', 'tentang/']])],
    main,
  });
}

const filmLabel = { 70: 'V-KOOL 70', 40: 'V-KOOL 40', vip: 'V-KOOL VIP', ique53: 'iQUE 53', ique73: 'iQUE 73', x05: 'V-KOOL X05', x15: 'V-KOOL X15' };
function portfolioPage() {
  const depth = 1;
  const p = P(depth);
  const cities = new Set(portfolio.map((x) => x.location.split(',').pop().trim()));
  const types = new Set(portfolio.map((x) => x.type));
  const tags = (x) => [...x.films, ...(x.films.some((f) => f.startsWith('x')) ? ['x'] : [])].join(' ');
  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="page-title">
      <div class="page-hero__bg">${img(p, 'photo/building-glass', { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${breadcrumb(p, [['Portofolio', '']])}
        ${label('', 'Portofolio kaca film gedung')}
        <h1 id="page-title" class="h1 mt-5">Dipakai gedung-gedung ternama di Indonesia</h1>
        <p class="lead">Kaca film V-KOOL menolak panas matahari, membantu menurunkan biaya AC, tetap bening sehingga cahaya alami tidak hilang, dan melindungi penghuni serta furnitur dari 99% sinar UV.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="lokal-title">
      <div class="container split">
        <div>
          ${label('01', 'Dikerjakan tim Kedungsari')}
          <h2 id="lokal-title" class="h2 mt-5">Dari gedung tinggi sampai apartemen.</h2>
          <p class="lead mt-5">Dokumentasi pemasangan kaca film arsitektur oleh tim V-KOOL Kedungsari: jendela gedung bertingkat, lift kaca, dan unit apartemen.</p>
          <a class="btn btn--accent mt-6" href="${p.page('kaca-film-arsitektur')}">Kaca film gedung ${icon('arrow', 'icon--arrow')}</a>
        </div>
        <div class="mosaic" style="grid-auto-rows:200px">
          ${shot(p, 'real/bldg-install', 'Gedung bertingkat', { cls: 'shot--tall' })}
          ${shot(p, 'real/bldg-lift', 'Lift kaca')}
          ${shot(p, 'real/apt-window', 'Apartemen')}
        </div>
      </div>
    </section>

    <section class="section section--flush-top" aria-labelledby="proyek-title">
      <div class="container">
        <header class="sec-head sec-head--split">
          ${label('02', 'Referensi merek V-KOOL')}
          <h2 id="proyek-title" class="h2">${portfolio.length} gedung, ${cities.size} kota, ${types.size} jenis bangunan</h2>
          <p class="sec-head__side">Gedung yang memakai kaca film arsitektur V-KOOL dan iQUE by V-KOOL. Saring berdasarkan seri yang dipakai.</p>
        </header>
        ${filterGroup('Saring berdasarkan seri kaca film', '#proyek', [['all', 'Semua'], ['70', 'V-KOOL 70'], ['40', 'V-KOOL 40'], ['vip', 'VIP'], ['ique53', 'iQUE 53'], ['ique73', 'iQUE 73'], ['x', 'X05 / X15']], 'proyek')}
        <ul class="portfolio mt-6" id="proyek">
${portfolio.map((x) => `          <li class="project" data-tags="${tags(x)}">
            <div class="project__media"><img src="${p.asset(`img/portfolio/${x.img}.webp`)}" width="232" height="${x.h}" loading="lazy" decoding="async" alt="${esc(x.name)}, ${esc(x.location)}"></div>
            <h3 class="project__name">${esc(x.name)}</h3>
            <p class="project__meta">${icon('pin')}${esc(x.location)} · ${esc(x.type)}</p>
            <ul class="project__films" aria-label="Kaca film yang dipakai">${x.films.map((f) => `<li>${filmLabel[f]}</li>`).join('')}</ul>
          </li>`).join('\n')}
        </ul>
      </div>
    </section>

    <section class="section" data-theme="ink">
      <div class="container">
        <div class="cta-panel">
          <div><h2 class="h2">Punya proyek gedung atau rumah?</h2><p>Kirim foto jendela dan lokasi Anda. Tim kami bantu survei, rekomendasi film, dan estimasi biaya.</p></div>
          <div class="cta-panel__actions">
            <a class="btn btn--wa btn--lg" href="${wa('Halo, saya ingin konsultasi kaca film untuk proyek gedung/rumah. Lokasi saya di ')}" ${ext} data-wa-source="portofolio-cta">${icon('wa')}Konsultasi proyek</a>
          </div>
        </div>
      </div>
    </section>`;
  return shell({
    depth, current: 'portofolio', hasHero: true, path: 'portfolio/',
    title: 'Portofolio Kaca Film Gedung V-KOOL | V-KOOL Surabaya',
    description: `${portfolio.length} proyek kaca film gedung V-KOOL & iQUE: hotel, apartemen, perkantoran, dan gedung publik. Konsultasi proyek di V-KOOL Kedungsari Surabaya.`,
    jsonld: [breadcrumbLd([['Portofolio', 'portfolio/']])], main,
  });
}

/* ========================================================================== */
/* Blog & artikel                                                              */
/* ========================================================================== */
function blogIndexPage() {
  const depth = 1;
  const p = P(depth);
  const [first, ...rest] = posts;
  const main = `    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        ${breadcrumb(p, [['Blog', '']])}
        ${label('', `${posts.length} artikel`)}
        <h1 id="page-title" class="h1 mt-5">Tips &amp; panduan perawatan mobil</h1>
        <p class="lead">Seputar kaca film, PPF, dan coating: cara memilih, manfaat, dan perawatannya.</p>
      </div>
    </section>
    <section class="section section--flush-top" aria-labelledby="artikel-title">
      <div class="container">
        <h2 id="artikel-title" class="sr-only">Artikel</h2>
        <div class="posts">${postCard(first, p, { featured: true })}</div>
        <hr class="rule mt-7">
        <div class="mt-6">${filterGroup('Saring berdasarkan topik', '#artikel', [['all', 'Semua'], ['kaca-film', 'Kaca film'], ['ppf', 'PPF'], ['coating', 'Coating']], 'artikel')}</div>
        <div class="posts mt-6" id="artikel">
          ${rest.map((x) => postCard(x, p)).join('\n          ')}
        </div>
      </div>
    </section>`;
  return shell({
    depth, current: 'blog', path: 'blog/',
    title: 'Blog: Tips Kaca Film, PPF & Coating | V-KOOL Surabaya',
    description: 'Artikel dan panduan seputar kaca film mobil & gedung, paint protection film (PPF), dan coating dari V-KOOL Kedungsari Surabaya.',
    jsonld: [
      { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog V-KOOL Kedungsari', url: `${site.url}/blog/`, blogPost: posts.map((x) => ({ '@type': 'BlogPosting', headline: x.title, url: `${site.url}/${x.slug}/`, datePublished: x.date })) },
      breadcrumbLd([['Blog', 'blog/']]),
    ],
    main,
  });
}

const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const topicPage = { 'kaca-film': ['produk', 'Lihat pilihan kaca film'], ppf: ['ppf', 'Pelajari PPF V-KOOL'], coating: ['coating', 'Pelajari coating VProTec'] };

function articlePage(x) {
  const depth = 1;
  const p = P(depth);
  const toc = [];
  const html = x.html
    .replace(/href="\/([^"]*)"/g, (_, rest) => `href="../${rest}"`)
    .replace(/<h2>(.*?)<\/h2>/g, (_, t) => {
      let id = slugify(t) || `bagian-${toc.length + 1}`;
      if (toc.some((y) => y.id === id)) id += `-${toc.length}`;
      toc.push({ id, text: t.replace(/<[^>]+>/g, '') });
      return `<h2 id="${id}">${t}</h2>`;
    });
  const [svcSlug, svcLabel] = topicPage[x.topic];
  const related = [...posts.filter((y) => y.slug !== x.slug && y.topic === x.topic), ...posts.filter((y) => y.slug !== x.slug && y.topic !== x.topic)].slice(0, 3);
  const url = `${site.url}/${x.slug}/`;
  const main = `    <article data-article>
      <header class="container article__head">
        ${breadcrumb(p, [['Blog', p.page('blog')], [esc(x.title.length > 44 ? `${x.title.slice(0, 42)}…` : x.title), '']])}
        <p class="post__meta"><span class="tag tag--${x.topic}">${topicLabel[x.topic]}</span><time datetime="${x.date}">${dateID(x.date)}</time><span>${readMin(x.words)} menit baca</span></p>
        <h1 class="article__title">${nb(esc(x.title))}</h1>
        <p class="lead">${esc(x.excerpt)}</p>
      </header>
${x.image ? `      <div class="container">${img(p, `blog/${x.image}`, { cls: 'article__hero', eager: true, alt: x.imageAlt && x.imageAlt.length > 12 ? x.imageAlt : '', sizes: '(min-width: 1240px) 1240px, 100vw' })}</div>` : ''}
      <div class="container article__layout">
        <div class="prose">
          ${html}
          <div class="article__end">
            <p class="muted">Bermanfaat? Bagikan ke teman.</p>
            <a class="btn btn--ghost btn--sm" href="https://wa.me/?text=${encodeURIComponent(`${x.title} ${url}`)}" ${ext}>${icon('share')}Bagikan via WhatsApp</a>
          </div>
        </div>
        <aside class="article__aside" aria-label="Navigasi artikel">
          ${toc.length >= 2 ? `<nav class="toc" aria-labelledby="toc-title"><h2 id="toc-title" class="toc__title">Daftar isi</h2><ol>${toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></nav>` : ''}
          <div class="aside-cta">
            <p class="aside-cta__title">Konsultasi gratis</p>
            <p>Tanya rekomendasi dan harga ${topicLabel[x.topic].toLowerCase()} untuk mobil Anda.</p>
            <a class="btn btn--wa btn--block" href="${wa(`Halo, saya baru membaca artikel "${x.title}" dan ingin konsultasi.`)}" ${ext} data-wa-source="artikel-${x.topic}">${icon('wa')}Chat WhatsApp</a>
            <a class="link" href="${p.page(svcSlug)}">${svcLabel} ${icon('arrow')}</a>
          </div>
        </aside>
      </div>
    </article>
    <section class="section" data-theme="ink" aria-labelledby="terkait-title">
      <div class="container">
        <header class="sec-head sec-head--split">${label('', 'Baca juga')}<h2 id="terkait-title" class="h2">Artikel terkait</h2><p class="sec-head__side"><a class="link" href="${p.page('blog')}">Semua artikel ${icon('arrow')}</a></p></header>
        <div class="posts posts--rail" tabindex="0" role="region" aria-label="Artikel terkait, geser untuk melihat semua">${related.map((y) => postCard(y, p)).join('')}</div>
      </div>
    </section>`;
  return shell({
    depth, current: 'blog', path: `${x.slug}/`,
    title: `${x.title} | V-KOOL Surabaya`.length <= 60 ? `${x.title} | V-KOOL Surabaya` : x.title,
    description: x.excerpt,
    image: x.image ? `assets/img/blog/${x.image}-1200.webp` : undefined,
    bodyExtra: '<div class="progress" data-progress aria-hidden="true"></div>\n  ',
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: x.title, description: x.excerpt, datePublished: x.date, dateModified: x.modified, mainEntityOfPage: url,
        ...(x.image ? { image: `${site.url}/assets/img/blog/${x.image}-1200.webp` } : {}),
        author: { '@type': 'Organization', name: `${site.name} Surabaya`, url: site.url },
        publisher: { '@type': 'Organization', name: `${site.name} Surabaya`, logo: { '@type': 'ImageObject', url: `${site.url}/assets/img/logo-vkool-kedungsari.png` } },
      },
      breadcrumbLd([['Blog', 'blog/'], [x.title, `${x.slug}/`]]),
    ],
    waText: `Halo, saya ingin konsultasi ${topicLabel[x.topic].toLowerCase()}.`,
    main,
  });
}

/* ========================================================================== */
/* Kontak & 404                                                                */
/* ========================================================================== */
function contactPage() {
  const depth = 1;
  const p = P(depth);
  const main = `    <section class="page-hero" aria-labelledby="page-title">
      <div class="container">
        ${breadcrumb(p, [['Kontak', '']])}
        ${label('', 'Kontak & lokasi')}
        <h1 id="page-title" class="h1 mt-5">Konsultasi gratis, tanpa antre</h1>
        <p class="lead">Chat WhatsApp adalah cara tercepat. Ceritakan mobil dan kebutuhan Anda, tim kami membalas dengan rekomendasi dan estimasi harga.</p>
        <ul class="channels mt-7">
          <li><a class="channel channel--wa" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi kaca film.')}" ${ext} data-wa-source="kontak-channel"><span class="channel__icon">${icon('wa')}</span><span class="channel__label">WhatsApp</span><span class="channel__value">${site.phoneDisplay}</span><span class="channel__hint">Paling cepat dibalas</span></a></li>
          <li><a class="channel" href="tel:${site.phone}"><span class="channel__icon">${icon('phone')}</span><span class="channel__label">Telepon</span><span class="channel__value">${site.phoneDisplay}</span><span class="channel__hint">Bicara langsung dengan tim</span></a></li>
          <li><a class="channel" href="mailto:${site.email}"><span class="channel__icon">${icon('mail')}</span><span class="channel__label">Email</span><span class="channel__value">${site.email}</span><span class="channel__hint">Proyek gedung & penawaran resmi</span></a></li>
        </ul>
      </div>
    </section>

    <section class="section" data-theme="ink" aria-labelledby="form-title">
      <div class="container contact">
        <form class="form form-card" id="minta-penawaran" data-wa-form novalidate>
          <h2 id="form-title" class="h3">Minta penawaran</h2>
          <p class="muted small">Isi singkat, lalu pesan Anda terbuka di WhatsApp. Tidak perlu daftar, dan tidak ada data yang disimpan di situs ini.</p>
          <div class="field"><label for="f-nama">Nama</label><input id="f-nama" name="nama" autocomplete="name" required><p class="field__error" id="f-nama-err" hidden>Isi nama Anda.</p></div>
          <div class="field-row">
            <div class="field"><label for="f-layanan">Layanan</label><select id="f-layanan" name="layanan"><option value="mobil">Kaca film mobil</option><option value="gedung">Kaca film gedung / rumah</option><option value="ppf">Paint Protection Film (PPF)</option><option value="coating">Nano Ceramic Coating</option><option value="saran">Belum tahu, butuh saran</option></select></div>
            <div class="field"><label for="f-produk">Produk <span class="optional">(opsional)</span></label><select id="f-produk" name="produk"><option value="">Belum tahu</option>${byDarkness.map((y) => `<option>${y.name}</option>`).join('')}<option>V12 Diamond Series</option></select></div>
          </div>
          <div class="field-row">
            <div class="field"><label for="f-mobil">Mobil (merek, tipe, tahun)</label><input id="f-mobil" name="mobil" placeholder="mis. Innova Zenix 2024"></div>
            <div class="field"><label for="f-tanggal">Rencana datang <span class="optional">(opsional)</span></label><input id="f-tanggal" name="tanggal" type="date"></div>
          </div>
          <div class="field"><label for="f-tujuan">Kirim ke</label><select id="f-tujuan" name="tujuan">${site.team.map((t) => `<option value="${t.wa}">${t.label} · ${t.display}</option>`).join('')}</select></div>
          <div class="field"><label for="f-pesan">Pesan <span class="optional">(opsional)</span></label><textarea id="f-pesan" name="pesan" rows="3"></textarea></div>
          <button class="btn btn--wa btn--lg btn--block" type="submit">${icon('wa')}Kirim via WhatsApp</button>
        </form>
        <div>
          <ul class="info-list">
            <li>${icon('pin')}<p><strong>Workshop V-KOOL Kedungsari</strong><span>${site.address.lines.join('<br>')}</span><a class="link" href="${site.mapsUrl}" ${ext}>Buka rute di Google Maps ${icon('arrow-ur')}</a></p></li>
            <li>${icon('clock')}<p><strong>Jam operasional</strong><span>${site.hours ? site.hours.map((h) => `${h.days}: ${h.time}`).join('<br>') : `Konfirmasi jam buka dan jadwal pemasangan via <a class="text-link" href="${wa('Halo, saya ingin tanya jam operasional dan jadwal pemasangan.')}" ${ext} data-wa-source="kontak-jam">WhatsApp</a>.`}</span></p></li>
            <li>${icon('users')}<div><strong>Tim marketing</strong><span>Semua nomor melayani WhatsApp.</span><ul class="team mt-5">${site.team.map((t, i) => `<li><a href="${wa('', t.wa)}" ${ext} data-wa-source="kontak-tim-${i + 1}"><span>${t.label}</span>${t.display}</a></li>`).join('')}</ul></div></li>
            <li>${icon('instagram')}<p><strong>Media sosial</strong><span>${site.social.map((s) => `<a class="text-link" href="${s.url}" ${ext}>${s.label} ${esc(s.handle)}</a>`).join(' · ')}</span></p></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="peta-title">
      <div class="container">
        <header class="sec-head sec-head--split">${label('', 'Peta')}<h2 id="peta-title" class="h2">Lokasi workshop</h2><p class="sec-head__side"><a class="link" href="${site.mapsUrl}" ${ext}>Buka di aplikasi Google Maps ${icon('arrow-ur')}</a></p></header>
        <div class="map" data-map data-src="https://www.google.com/maps?q=${encodeURIComponent(site.mapsEmbedQuery)}&amp;output=embed">
          ${img(p, 'real/store-facade', { cls: 'map__bg', alt: '', sizes: '100vw' })}
          <div class="map__overlay">
            <p class="h3">${site.address.lines.join(' ')}</p>
            <button class="btn btn--ghost" type="button" data-map-load>${icon('pin')}Tampilkan peta interaktif</button>
            <p class="small">Peta dimuat dari Google hanya setelah Anda menekan tombol.</p>
          </div>
        </div>
      </div>
    </section>`;
  return shell({
    depth, current: 'kontak', path: 'contact/',
    title: 'Kontak & Lokasi: V-KOOL Kedungsari Surabaya',
    description: `Hubungi V-KOOL Kedungsari via WhatsApp ${site.phoneDisplay}. Workshop di Jl. Kedungsari No.105, Tegalsari, Surabaya. Konsultasi kaca film gratis.`,
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'ContactPage', url: `${site.url}/contact/`,
        about: {
          '@type': 'AutomotiveBusiness', '@id': `${site.url}/#business`, name: `${site.name} Surabaya`, telephone: site.phone, email: site.email,
          address: { '@type': 'PostalAddress', streetAddress: site.address.street, addressLocality: site.address.city, addressRegion: site.address.region, postalCode: site.address.postalCode, addressCountry: 'ID' },
          hasMap: site.mapsUrl, ...(site.hours ? { openingHours: site.hours.map((h) => h.schema) } : {}),
          contactPoint: site.team.map((t) => ({ '@type': 'ContactPoint', telephone: `+${t.wa}`, contactType: 'sales', name: t.label, availableLanguage: 'id' })),
        },
      },
      breadcrumbLd([['Kontak', 'contact/']]),
    ],
    main,
  });
}

function notFoundPage() {
  const depth = 'abs';
  const p = P(depth);
  const main = `    <section class="page-hero page-hero--media" data-theme="ink" aria-labelledby="page-title">
      <div class="page-hero__bg">${img(p, 'photo/night-stars', { eager: true, alt: '', sizes: '100vw' })}</div>
      <div class="container">
        ${label('', 'Error 404')}
        <h1 id="page-title" class="h1 mt-5">Halaman tidak ditemukan</h1>
        <p class="lead">Halaman yang Anda cari mungkin sudah dipindah. Coba tautan di bawah, atau tanya langsung ke tim kami.</p>
        <div class="page-hero__actions">
          <a class="btn btn--wa btn--lg" href="${wa('Halo V-KOOL Kedungsari, saya ingin konsultasi.')}" ${ext} data-wa-source="404">${icon('wa')}Chat WhatsApp</a>
          <a class="btn btn--ghost btn--lg" href="${p.home()}">Ke beranda</a>
        </div>
        <ul class="hero__strip">
          <li>${icon('car')}<a class="link" href="${p.page('produk')}">Kaca film mobil</a></li>
          <li>${icon('building')}<a class="link" href="${p.page('kaca-film-arsitektur')}">Kaca film gedung</a></li>
          <li>${icon('book')}<a class="link" href="${p.page('blog')}">Blog</a></li>
          <li>${icon('pin')}<a class="link" href="${p.page('contact')}">Kontak</a></li>
        </ul>
      </div>
    </section>`;
  return shell({ depth, hasHero: true, path: '404', noindex: true, title: 'Halaman tidak ditemukan | V-KOOL Surabaya', description: 'Halaman tidak ditemukan.', main });
}

/* ========================================================================== */
/* Tulis output                                                                */
/* ========================================================================== */
const sitemapUrls = [];
const out = (rel, render) => {
  usedIcons = new Set(); // sprite ikon per halaman
  const html = render();
  if (rel.endsWith('index.html')) sitemapUrls.push(rel.replace(/index\.html$/, ''));
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log('✓', rel);
};

out('index.html', homePage);
products.forEach((x) => out(`${x.slug}/index.html`, () => productPage(x)));
services.forEach((x) => out(`${x.slug}/index.html`, () => servicePage(x)));
out('diamond/index.html', diamondPage);
out('produk/index.html', produkPage);
out('contact/index.html', contactPage);
out('tentang/index.html', tentangPage);
out('portfolio/index.html', portfolioPage);
out('blog/index.html', blogIndexPage);
posts.forEach((x) => out(`${x.slug}/index.html`, () => articlePage(x)));
out('404.html', notFoundPage);

const lastmod = new Map(posts.map((x) => [`${x.slug}/`, x.modified]));
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url><loc>${site.url}/${u}</loc>${lastmod.has(u) ? `<lastmod>${lastmod.get(u)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
console.log('✓ sitemap.xml, robots.txt');

/* .htaccess untuk shared hosting Apache/LiteSpeed (Hostinger, Dewaweb, Rumahweb).
   Daftar redirect diambil dari vercel.json supaya hanya ada satu sumber. */
const vercel = read('vercel.json');
const host = new URL(site.url).host;
const hostRe = host.replace(/\./g, '\\.');
const redirectRules = vercel.redirects.map((r) => {
  const src = r.source.replace(/^\/|\/$/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return `RewriteRule ^${src}/?$ ${r.destination} [R=301,L,NE]`;
}).join('\n');
writeFileSync(join(ROOT, '.htaccess'), `# Dibuat otomatis oleh scripts/build.mjs. Jangan diedit manual.
# Untuk hosting Apache/LiteSpeed (Hostinger, Dewaweb, Rumahweb, cPanel/hPanel).

Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html

<IfModule mod_rewrite.c>
RewriteEngine On

# Paksa HTTPS dan domain utama tanpa www (${host})
RewriteCond %{HTTPS} off [OR]
RewriteCond %{HTTP_HOST} ^www\\.${hostRe}(:[0-9]+)?$ [NC]
RewriteRule ^ https://${host}%{REQUEST_URI} [R=301,L]

# File sumber tidak boleh diakses publik (jika ikut ter-upload)
RewriteRule ^(scripts|data|docs|node_modules)(/|$) - [R=404,L]

# /index.html dan /x/index.html → URL bersih
RewriteCond %{THE_REQUEST} \\s/+(.*/)?index\\.html[\\s?] [NC]
RewriteRule ^ /%1 [R=301,L]

# URL lama WordPress → halaman baru
${redirectRules}
</IfModule>

<FilesMatch "^(README\\.md|vercel\\.json|\\.vercelignore|package(-lock)?\\.json)$">
  Require all denied
</FilesMatch>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  Header always set Strict-Transport-Security "max-age=31536000" env=HTTPS
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType image/svg+xml "access plus 30 days"
  ExpiresByType font/woff2 "access plus 1 year"
  ExpiresByType video/mp4 "access plus 30 days"
  ExpiresByType video/webm "access plus 30 days"
  ExpiresByType text/css "access plus 1 hour"
  ExpiresByType text/javascript "access plus 1 hour"
  ExpiresByType application/javascript "access plus 1 hour"
  ExpiresByType text/html "access plus 0 seconds"
</IfModule>

<IfModule mod_mime.c>
  AddType image/webp .webp
  AddType font/woff2 .woff2
  AddType video/webm .webm
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json image/svg+xml application/xml text/plain
</IfModule>
`);
console.log('✓ .htaccess');

/* node scripts/build.mjs --dist → salin situs siap upload ke folder dist/ (tanpa file sumber) */
if (process.argv.includes('--dist')) {
  const DIST = join(ROOT, 'dist');
  rmSync(DIST, { recursive: true, force: true });
  const skip = new Set(['scripts', 'data', 'docs', 'dist', 'node_modules', '.git', 'README.md', 'vercel.json', '.vercelignore', '.gitignore']);
  mkdirSync(DIST);
  for (const name of readdirSync(ROOT)) {
    if (!skip.has(name)) cpSync(join(ROOT, name), join(DIST, name), { recursive: true });
  }
  console.log('✓ dist/ siap di-upload ke public_html');
}
