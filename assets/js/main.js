/* V-KOOL Kedungsari — progressive enhancement.
   Semua konten & tautan berfungsi tanpa JavaScript; skrip ini menambah kenyamanan dan gerak ringan. */
(() => {
  'use strict';
  const WA_NUMBER = '6281326527770';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage diblokir */ } },
  };
  const track = (event, params) => {
    if (typeof window.gtag === 'function') window.gtag('event', event, params);
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event, ...params });
  };

  /* Pengumuman promo */
  const announce = $('[data-announce]');
  const promoId = announce?.dataset.announce || 'promo';
  if (announce && store.get('announce-dismissed') !== promoId) {
    announce.hidden = false;
    $('[data-announce-close]', announce)?.addEventListener('click', () => { announce.hidden = true; store.set('announce-dismissed', promoId); });
  }

  /* Header: solid setelah scroll, sembunyi saat scroll turun, muncul saat scroll naik */
  const header = $('[data-header]');
  let lastY = window.scrollY;
  let ticking = false;
  const navOpen = () => $('[data-nav-toggle]')?.getAttribute('aria-expanded') === 'true';
  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 24);
    if (header && !navOpen()) header.classList.toggle('is-hidden', y > 320 && y > lastY + 4);
    if (y < lastY - 4) header?.classList.remove('is-hidden');
    lastY = y;
    const bar = $('[data-progress]');
    if (bar) {
      const art = $('[data-article]');
      const r = art.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      bar.style.setProperty('--p', p.toFixed(3));
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* Quick bar (mobile): muncul setelah CTA hero terlewati, sembunyi saat footer terlihat */
  const quick = $('.quickbar');
  if (quick && 'IntersectionObserver' in window) {
    const cta = $('[data-hero-cta]') || $('main .page-hero__actions') || $('main h1');
    const foot = $('.site-footer');
    let pastCta = !cta; let footVisible = false;
    const sync = () => quick.classList.toggle('is-shown', pastCta && !footVisible);
    if (cta) new IntersectionObserver(([en]) => { pastCta = !en.isIntersecting && en.boundingClientRect.top < 0; sync(); }).observe(cta);
    if (foot) new IntersectionObserver(([en]) => { footVisible = en.isIntersecting; sync(); }, { rootMargin: '0px 0px -40% 0px' }).observe(foot);
    sync();
  } else quick?.classList.add('is-shown');

  /* Footer: akordeon hanya di mobile */
  const mqMobile = window.matchMedia('(max-width: 759px)');
  const setFooter = () => $$('.fnav').forEach((d) => {
    d.open = !mqMobile.matches;
    // Di desktop judul bukan kontrol: keluarkan dari urutan Tab
    const sm = d.querySelector('summary');
    if (mqMobile.matches) sm.removeAttribute('tabindex'); else sm.setAttribute('tabindex', '-1');
  });
  setFooter();
  mqMobile.addEventListener('change', setFooter);
  $$('.fnav summary').forEach((sm) => sm.addEventListener('click', (e) => { if (!mqMobile.matches) e.preventDefault(); }));

  /* Menu mobile */
  const toggle = $('[data-nav-toggle]');
  const menu = $('[data-nav-menu]');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    // Panel menu mulai tepat di bawah header (bar pengumuman bisa menggeser header)
    if (open) menu.style.top = `${Math.max(0, header.getBoundingClientRect().bottom)}px`;
    menu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) header?.classList.remove('is-hidden');
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(!navOpen()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && navOpen()) { setMenu(false); toggle.focus(); } });
    window.matchMedia('(min-width: 1080px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* Video hero: hanya bila tidak reduced-motion / Save-Data / koneksi lambat */
  const video = $('[data-hero-video]');
  const pauseBtn = $('[data-hero-pause]');
  const conn = navigator.connection || {};
  const allowVideo = video && !reduced && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || '');
  if (allowVideo) {
    const start = () => {
      $$('source[data-src]', video).forEach((s) => { s.src = s.dataset.src; });
      video.load();
      video.addEventListener('playing', () => { video.classList.add('is-playing'); if (pauseBtn) pauseBtn.hidden = false; }, { once: true });
      video.play().catch(() => {});
    };
    if (document.readyState === 'complete') setTimeout(start, 300);
    else window.addEventListener('load', () => setTimeout(start, 300), { once: true });
    pauseBtn?.addEventListener('click', () => {
      const playing = pauseBtn.getAttribute('aria-pressed') === 'false';
      if (playing) { video.pause(); pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.querySelector('[data-label]').textContent = 'Putar video'; }
      else { video.play(); pauseBtn.setAttribute('aria-pressed', 'false'); pauseBtn.querySelector('[data-label]').textContent = 'Jeda video'; }
    });
    new IntersectionObserver(([en]) => {
      if (pauseBtn?.getAttribute('aria-pressed') === 'true') return;
      if (en.isIntersecting) video.play().catch(() => {}); else video.pause();
    }).observe(video);
  }

  /* Filter generik */
  $$('.filter[data-filter-group]').forEach((group) => {
    const list = $(group.dataset.filterGroup);
    if (!list) return;
    const items = [...list.children];
    const status = group.nextElementSibling?.matches('[data-filter-status]') ? group.nextElementSibling : null;
    const noun = group.dataset.noun || 'item';
    $$('[data-filter]', group).forEach((btn) => btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('[data-filter]', group).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      items.forEach((it) => {
        const tags = (it.dataset.tags || '').split(' ');
        const match = f === 'all' || tags.includes(f) || tags.includes('all');
        it.hidden = !match;
        if (match) shown += 1;
      });
      if (status) status.textContent = `Menampilkan ${shown} ${noun}`;
      list.scrollTo?.({ left: 0, behavior: reduced ? 'auto' : 'smooth' });
      list.dispatchEvent(new Event('scroll'));
    }));
  });

  /* Rail: tombol prev/next */
  $$('[data-rail]').forEach((rail) => {
    const track = $('[data-rail-track]', rail);
    const prev = $('[data-rail-prev]', rail);
    const next = $('[data-rail-next]', rail);
    if (!track) return;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
    };
    const step = () => (track.firstElementChild?.getBoundingClientRect().width || 300) + 16;
    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }));
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* Reveal + animasi saat terlihat (sekali) */
  const revealSel = '.sec-head, .feature, .pcard, .post, .project, .step, .quote, .award, .svc, .shot, .stat, .channel, .gauge, .coat-compare li, .cta-panel';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      $$('[data-count]', en.target).concat(en.target.matches('[data-count]') ? [en.target] : []).forEach(countUp);
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: .05 }) : null;
  if (io && !reduced) {
    $$(revealSel).forEach((el) => {
      if (el.closest('.hero')) return;
      const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.setProperty('--i', Math.min(sib, 6));
      el.classList.add('reveal');
      io.observe(el);
    });
  }
  $$('[data-animate], [data-count]').forEach((el) => { if (io && !reduced) io.observe(el); else el.classList.add('is-in'); });

  function countUp(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split('.')[1] || '').length;
    if (reduced) return;
    const dur = 1200; const t0 = performance.now();
    const fmt = (v) => v.toFixed(dec).replace('.', ',');
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(target * e);
      if (k < 1) requestAnimationFrame(tick); else el.textContent = fmt(target);
    };
    requestAnimationFrame(tick);
  }

  /* Simulator dengan/tanpa film */
  $$('[data-sim]').forEach((fig) => {
    const range = $('input[type="range"]', fig);
    const stage = $('.sim__stage', fig);
    const set = () => stage.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', set);
    set();
  });

  /* Tabel yang bisa diurutkan */
  $$('table[data-sortable]').forEach((table) => {
    const tbody = table.tBodies[0];
    const live = $('[data-sort-status]');
    $$('[data-sort]', table).forEach((btn) => btn.addEventListener('click', () => {
      const th = btn.closest('th');
      const col = Number(btn.dataset.sort);
      const dir = th.getAttribute('aria-sort') === 'descending' ? 'ascending' : 'descending';
      $$('th[aria-sort]', table).forEach((h) => h.setAttribute('aria-sort', 'none'));
      th.setAttribute('aria-sort', dir);
      [...tbody.rows].sort((a, b) => {
        const va = Number(a.cells[col].dataset.v); const vb = Number(b.cells[col].dataset.v);
        return dir === 'ascending' ? va - vb : vb - va;
      }).forEach((r) => tbody.appendChild(r));
      if (live) live.textContent = `Diurutkan menurut ${btn.textContent.trim()}, ${dir === 'ascending' ? 'terkecil ke terbesar' : 'terbesar ke terkecil'}`;
    }));
  });

  /* Peta Google: dimuat hanya saat diminta */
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

  /* Form → WhatsApp */
  const form = $('[data-wa-form]');
  const pre = new URLSearchParams(location.search).get('layanan');
  const sel = form?.elements.layanan;
  if (pre && sel && [...sel.options].some((o) => o.value === pre)) sel.value = pre;
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (n) => (form.elements[n]?.value || '').trim();
    const nama = val('nama');
    const err = $('#f-nama-err');
    if (!nama) {
      form.nama.setAttribute('aria-invalid', 'true');
      form.nama.setAttribute('aria-describedby', 'f-nama-err');
      err.hidden = false; form.nama.focus();
      return;
    }
    form.nama.removeAttribute('aria-invalid'); err.hidden = true;
    const layanan = form.elements.layanan?.selectedOptions[0]?.text || val('layanan');
    const tanggal = val('tanggal') ? new Date(`${val('tanggal')}T00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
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
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-wa-source]');
    if (a) track('wa_click', { source: a.dataset.waSource });
  });

  /* Daftar isi artikel: tandai bagian aktif */
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const tocObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        tocLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    tocLinks.forEach((a) => { const h = document.getElementById(a.getAttribute('href').slice(1)); if (h) tocObserver.observe(h); });
  }

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
