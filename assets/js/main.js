/* V-KOOL Kedungsari — progressive enhancement.
   Halaman tetap berfungsi penuh tanpa JavaScript; skrip ini hanya menambah kenyamanan. */
(() => {
  'use strict';
  const WA_NUMBER = '6281326527770';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage diblokir: abaikan */ } },
  };

  /* Pengumuman promo (bisa ditutup) */
  const announce = $('[data-announce]');
  const promoId = announce?.dataset.announce || 'promo';
  if (announce && store.get('announce-dismissed') !== promoId) {
    announce.hidden = false;
    $('[data-announce-close]', announce)?.addEventListener('click', () => {
      announce.hidden = true;
      store.set('announce-dismissed', promoId);
    });
  }

  /* Header: garis bawah saat discroll */
  const header = $('[data-header]');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile: disclosure yang aksesibel */
  const toggle = $('[data-nav-toggle]');
  const menu = $('[data-nav-menu]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* Filter generik: <div class="filter" data-filter-group="[selector daftar]">.
     Item cocok bila data-tags/data-tone memuat nilai filter, atau bertanda "all". */
  $$('.filter').forEach((group) => {
    const list = $(group.dataset.filterGroup || '[data-products]');
    if (!list) return;
    const items = [...list.children];
    const status = group.nextElementSibling?.matches('[data-filter-status]') ? group.nextElementSibling : null;
    const noun = group.dataset.noun || 'produk';
    $$('[data-filter]', group).forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = btn.dataset.filter;
        $$('[data-filter]', group).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        let shown = 0;
        items.forEach((it) => {
          const tags = (it.dataset.tags || it.dataset.tone || '').split(' ');
          const match = f === 'all' || tags.includes(f) || tags.includes('all');
          it.hidden = !match;
          if (match) shown += 1;
        });
        if (status) status.textContent = `Menampilkan ${shown} ${noun}`;
      });
    });
  });

  /* Form → pesan WhatsApp (tanpa backend, tanpa data tersimpan) */
  const form = $('[data-wa-form]');
  /* Prefill dari halaman layanan: /contact/?layanan=ppf */
  const pre = new URLSearchParams(location.search).get('layanan');
  const sel = form?.elements.layanan;
  if (pre && sel && [...sel.options].some((o) => o.value === pre)) sel.value = pre;
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = form.nama.value.trim();
    const err = $('#f-nama-err');
    if (!nama) {
      form.nama.setAttribute('aria-invalid', 'true');
      form.nama.setAttribute('aria-describedby', 'f-nama-err');
      err.hidden = false;
      form.nama.focus();
      return;
    }
    form.nama.removeAttribute('aria-invalid');
    err.hidden = true;
    const val = (name) => (form.elements[name]?.value || '').trim();
    const tanggal = val('tanggal')
      ? new Date(`${val('tanggal')}T00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    const layanan = form.elements.layanan?.selectedOptions[0]?.text || val('layanan');
    const lines = [
      `Halo V-KOOL Kedungsari, saya ${nama}.`,
      `Saya ingin minta penawaran: ${layanan}.`,
      val('produk') && `Produk yang diminati: ${val('produk')}`,
      val('mobil') && `Mobil: ${val('mobil')}`,
      tanggal && `Rencana datang: ${tanggal}`,
      val('pesan') && `Catatan: ${val('pesan')}`,
    ].filter(Boolean);
    const to = /^62\d{8,13}$/.test(val('tujuan')) ? val('tujuan') : WA_NUMBER;
    track('wa_click', { source: 'form', service: layanan, product: val('produk') });
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });

  /* Analytics hook: kirim event klik WhatsApp ke GA4/GTM bila terpasang */
  function track(event, params) {
    if (typeof window.gtag === 'function') window.gtag('event', event, params);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event, ...params });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-wa-source]');
    if (a) track('wa_click', { source: a.dataset.waSource });
  });

  /* Reveal saat discroll (dihormati: prefers-reduced-motion) */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const items = $$('.section__head, .service, .product, .step, .review, .promo, .combo, .about__media, .feature-grid li, .mini-product, .channel, .tier, .cta-band, .post-card, .project, .award');
    items.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* Slider pembanding dengan/tanpa kaca film */
  $$('[data-compare]').forEach((fig) => {
    const range = $('[data-compare-range]', fig);
    const stage = $('.compare-view__stage', fig);
    const set = () => stage.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', set);
    set();
  });

  /* Tabel yang bisa diurutkan */
  $$('table[data-sortable]').forEach((table) => {
    const tbody = table.tBodies[0];
    const live = $('[data-sort-status]');
    $$('[data-sort]', table).forEach((btn) => {
      btn.addEventListener('click', () => {
        const th = btn.closest('th');
        const col = Number(btn.dataset.sort);
        const dir = th.getAttribute('aria-sort') === 'descending' ? 'ascending' : 'descending';
        $$('th[aria-sort]', table).forEach((h) => h.setAttribute('aria-sort', 'none'));
        th.setAttribute('aria-sort', dir);
        const rows = [...tbody.rows].sort((a, b) => {
          const va = Number(a.cells[col].dataset.v);
          const vb = Number(b.cells[col].dataset.v);
          return dir === 'ascending' ? va - vb : vb - va;
        });
        rows.forEach((r) => tbody.appendChild(r));
        if (live) live.textContent = `Diurutkan menurut ${btn.textContent.trim()}, ${dir === 'ascending' ? 'terkecil ke terbesar' : 'terbesar ke terkecil'}`;
      });
    });
  });

  /* Peta Google dimuat hanya saat diminta (hemat data & privasi) */
  $$('[data-map]').forEach((map) => {
    $('[data-map-load]', map)?.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = map.dataset.src;
      iframe.title = 'Peta lokasi V-KOOL Kedungsari';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      map.replaceChildren(iframe);
      iframe.focus();
    });
  });

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
