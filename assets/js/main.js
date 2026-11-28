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
  if (announce && store.get('announce-dismissed') !== 'hut25') {
    announce.hidden = false;
    $('[data-announce-close]', announce)?.addEventListener('click', () => {
      announce.hidden = true;
      store.set('announce-dismissed', 'hut25');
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

  /* Filter produk */
  const status = $('[data-filter-status]');
  const products = $$('[data-products] > li');
  $$('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      products.forEach((p) => {
        const match = f === 'all' || p.dataset.tone === f || p.dataset.tone === 'all';
        p.hidden = !match;
        if (match) shown += 1;
      });
      if (status) status.textContent = `Menampilkan ${shown} produk`;
    });
  });

  /* Form → pesan WhatsApp (tanpa backend, tanpa data tersimpan) */
  const form = $('[data-wa-form]');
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
    const lines = [
      `Halo V-KOOL Kedungsari, saya ${nama}.`,
      `Saya ingin minta penawaran: ${form.layanan.value}.`,
      form.mobil.value.trim() && `Mobil: ${form.mobil.value.trim()}`,
      form.pesan.value.trim() && `Catatan: ${form.pesan.value.trim()}`,
    ].filter(Boolean);
    track('wa_click', { source: 'form', service: form.layanan.value });
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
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
    const items = $$('.section__head, .service, .product, .step, .review, .promo, .combo, .about__media');
    items.forEach((el) => el.classList.add('reveal'));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  }

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
