/** Página de reservas (reservar.html): calendario, disponibilidad en vivo y solicitud. */
(function () {
  'use strict';
  const A = window.App, { $, esc, t, lang, cv, fmt, money, converted, convHTML } = A;
  const COL = ['--red', '--navy', '--grn', '--maroon'];

  const normalize = list => list.map(i => ({
    ...i,
    n: String(i.n),
    tiers: Array.isArray(i.tiers) ? i.tiers : i.tiers ? String(i.tiers).split('|').filter(Boolean).map(Number) : null,
  }));
  const S = { items: normalize(window.ROOMS), booked: {}, in: null, out: null, view: null, qty: {}, live: false };

  const hasTiers = it => !!(it.tiers && it.tiers.length);
  const left = (it, day) => it.cap - ((S.booked[it.id] || {})[day] || 0);
  const leftRange = (it, a, b) => { let m = it.cap; for (let d = a; d < b; d = A.addDays(d, 1)) m = Math.min(m, left(it, d)); return Math.max(0, m); };
  const rangeSpecial = (a, b) => { for (let d = a; d < b; d = A.addDays(d, 1)) if (A.isSpecial(d)) return true; return false; };
  const dayFull = d => S.items.every(it => left(it, d) <= 0);
  const status = (cls, html) => { const e = $('#avst'); e.className = 'st ' + cls; e.innerHTML = html; e.hidden = !html; };

  // ---- Paso 1: calendario de 2 meses --------------------------------------
  function calendar() {
    const v = S.view, loc = lang(), min = A.today();
    let h = '', anySp = false;
    for (let k = 0; k < 2; k++) {
      const first = new Date(Date.UTC(v.y, v.m + k, 1));
      const days = new Date(Date.UTC(v.y, v.m + k + 1, 0)).getUTCDate();
      const offset = (first.getUTCDay() + 6) % 7;   // semana empieza el lunes
      let month = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
      month = month.charAt(0).toUpperCase() + month.slice(1);   // "enero de 2027" → "Enero de 2027"
      h += `<div><div class="mh">${k ? '<span></span>' : '<button type="button" data-nav="-1" aria-label="‹">‹</button>'}<span>${esc(month)}</span>${k ? '<button type="button" data-nav="1" aria-label="›">›</button>' : '<span></span>'}</div><div class="mg">`;
      for (let i = 0; i < 7; i++) h += `<span class="wd">${esc(new Intl.DateTimeFormat(loc, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))))}</span>`;
      h += '<span></span>'.repeat(offset);
      for (let d = 1; d <= days; d++) {
        const s = new Date(Date.UTC(v.y, v.m + k, d)).toISOString().slice(0, 10);
        const cls = s === S.in || s === S.out ? 'on' : S.in && S.out && s > S.in && s < S.out ? 'in' : '';
        const sp = A.isSpecial(s);
        const off = (s < min || (!sp && dayFull(s))) && s !== S.out;
        if (sp && s >= min) anySp = true;
        h += `<button type="button" class="d ${cls}${sp ? ' sp' : ''}" data-d="${s}" ${off ? 'disabled' : ''}${sp ? ` title="${esc(t('carnival'))}"` : ''}>${d}</button>`;
      }
      h += '</div></div>';
    }
    $('#cal').innerHTML = h;
    $('#spl').hidden = !anySp;
    $('#spl').innerHTML = `<i></i>${esc(t('carnival'))}`;
    $('#rng').textContent = S.in && S.out ? `${S.in} → ${S.out} · ${A.nightsBetween(S.in, S.out)} ${t('nightsN')}` : '';
  }

  // ---- Paso 2: habitaciones disponibles -----------------------------------
  function rooms() {
    const ok = S.in && S.out;
    const sp = ok && rangeSpecial(S.in, S.out);
    const box = $('#spbox');
    box.hidden = !sp;
    if (sp) box.innerHTML = `<b>${esc(t('carnival'))}</b><p>${esc(t('carnivalMsg'))}</p>
      <a class="btn wa" href="${esc(A.waLink(`${t('carnivalAsk')} ${S.in} → ${S.out}, ${t('guests')}: ${$('#g').value}`))}" target="_blank" rel="noopener">${esc(t('carnivalWa'))}</a>`;
    $('#s2').hidden = !ok || sp;
    if (sp) { $('#s3').hidden = true; S.qty = {}; return; }
    if (!ok) { $('#s3').hidden = true; return; }
    const l = lang();
    let any = false;
    $('#items').innerHTML = S.items.map((it, i) => {
      const a = leftRange(it, S.in, S.out), tr = hasTiers(it) ? it.tiers : null;
      if (a > 0) any = true;
      const q = tr ? (a ? S.qty[it.id] || 0 : 0) : Math.min(S.qty[it.id] || 0, a);
      S.qty[it.id] = q;
      const label = `${t('room')} ${it.n}`;
      const lo = tr ? Math.min(...tr) : 0, hi = tr ? Math.max(...tr) : 0;
      const price = A.hidePrices ? '★★★' : tr ? (lo === hi ? money(lo, l) : `${money(lo, l)} – ${money(hi, l)}`) : money(it.price, l);
      const ctl = !a
        ? `<input type="number" value="0" disabled aria-label="${esc(label)}">`
        : tr
          ? `<select data-id="${esc(it.id)}" data-tier="1" aria-label="${esc(label)}"><option value="0">—</option>${tr.map((p, k) => `<option value="${k + 1}" ${q === k + 1 ? 'selected' : ''}>${k ? (k + 1) + ' ' + esc(t('persons')) : esc(t('pax1'))}${A.hidePrices ? '' : ' · ' + money(p, l)}</option>`).join('')}</select>`
          : `<input type="number" min="0" max="${a}" value="${q}" data-id="${esc(it.id)}" aria-label="${esc(label)}">`;
      return `<div class="it ${a ? '' : 'off'}" style="--c:var(${COL[i % 4]})">
        <div><b>${esc(label)} · ${esc(t(it.type))}</b><small>${esc(it.beds)} ${esc(t('beds'))} · ${a ? `${a} ${esc(t('left'))}` : esc(t('full'))}</small></div>
        <div><b class="price">${price}</b><small>${esc(t(it.unit === 'bed' ? 'perBed' : 'perRoom'))}</small></div>${ctl}</div>`;
    }).join('');
    $('#none').hidden = any;
    summary();
  }

  // ---- Paso 3: resumen y total -------------------------------------------
  function summary() {
    const l = lang(), nights = A.nightsBetween(S.in, S.out);
    let total = 0, last = null, h = '';
    S.items.forEach(it => {
      const v = S.qty[it.id] || 0;
      if (!v) return;
      const tr = hasTiers(it) ? it.tiers : null, q = tr ? 1 : v;
      const unit = tr ? tr[Math.min(v, tr.length) - 1] : it.price;
      const a = cv(q * unit * nights, l);
      total += a[0]; last = a;
      const tag = tr ? ` · ${v > 1 ? v + ' ' + t('persons') : t('pax1')}` : '';
      h += `<div><span>${esc(`${t('room')} ${it.n} · ${t(it.type)}${tag} × ${q} × ${nights} ${t('nightsN')}`)}</span><span>${A.hidePrices ? '★★★' : fmt(a)}</span></div>`;
    });
    if (A.hidePrices) {
      $('#sum').innerHTML = h + (last ? `<div class="tt"><span>${esc(t('total'))}</span><span>★★★</span></div>
        <p class="hi">${esc(t('askTotal'))} <a href="${esc(A.waLink(t('askMsg')))}" target="_blank" rel="noopener">${esc(t('askPrice'))}</a></p>` : '');
      $('#s3').hidden = !last;
      return;
    }
    $('#sum').innerHTML = h
      + (last ? `<div class="tt"><span>${esc(t('total'))}</span><span>${fmt([total, last[1], last[2]])}</span></div>` : '')
      + (converted(l) ? `<p class="hi">${convHTML(l)}</p>` : '');
    $('#s3').hidden = !last;
  }

  // ---- Eventos ------------------------------------------------------------
  $('#cal').addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const d = new Date(Date.UTC(S.view.y, S.view.m + Number(nav.dataset.nav), 1)), now = new Date();
      if (d >= new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))) S.view = { y: d.getUTCFullYear(), m: d.getUTCMonth() };
      return calendar();
    }
    const b = e.target.closest('.d');
    if (!b) return;
    const s = b.dataset.d;
    if (!S.in || S.out || s <= S.in) { S.in = s; S.out = null; } else S.out = s;
    calendar(); rooms();
  });
  $('#items').addEventListener('input', e => {
    const i = e.target;
    if (!i.dataset.id) return;
    const v = Number(i.value) || 0;
    S.qty[i.dataset.id] = i.dataset.tier ? v : Math.max(0, Math.min(Number(i.max), v));
    summary();
  });

  // ---- Datos en vivo desde Google Sheets ----------------------------------
  async function loadAvailability() {
    if (!window.CFG.api) return;
    status('', esc(t('loadingAvail')));
    try {
      const d = await A.apiGet({ action: 'avail' });
      if (d.items && d.items.length) S.items = normalize(d.items);
      S.booked = d.booked || {};
      S.live = true;
      status('', '');
    } catch (e) {
      S.live = false;
      status('warn', esc(t('availOffline')));
    }
  }

  function booking() {
    const f = new FormData($('#f')), chosen = S.items.filter(i => S.qty[i.id]);
    const items = chosen.map(i => (hasTiers(i) ? { id: i.id, qty: 1, pax: S.qty[i.id] } : { id: i.id, qty: S.qty[i.id] }));
    const desc = chosen.map(i => `${t('room')} ${i.n} (${t(i.type)}) x${hasTiers(i) ? 1 : S.qty[i.id]}${hasTiers(i) ? ` [${S.qty[i.id] > 1 ? S.qty[i.id] + ' ' + t('persons') : t('pax1')}]` : ''}`).join(', ');
    const pay = { name: f.get('name'), email: f.get('email'), phone: f.get('phone'), message: f.get('message'),
      checkin: S.in, checkout: S.out, guests: $('#g').value, items, lang: lang(), website: f.get('website') };
    const msg = `Hola Oruro Backpackers! ${pay.name} (${pay.email}, ${pay.phone})\n${S.in} → ${S.out}\n${desc}\n${t('guests')}: ${pay.guests}\n${pay.message || ''}`;
    return { pay, url: A.waLink(msg) };
  }
  const result = (cls, html) => { $('#ok').className = 'st ' + cls; $('#ok').innerHTML = html; };

  $('#wa').addEventListener('click', () => { if ($('#f').reportValidity()) window.open(booking().url, '_blank', 'noopener'); });
  $('#f').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('.go'), B = booking();
    btn.disabled = true; result('', esc(t('sending')));
    try {
      await A.apiPost(B.pay);
      result('ok', esc(t('sentMail')));
      S.qty = {}; e.target.reset();
      await loadAvailability(); calendar(); rooms();
      $('#s3').hidden = false;            // deja visible el mensaje de confirmación
    } catch (err) {
      if (/disponibilidad/.test(err.message)) {   // otro huésped reservó ese cupo mientras tanto
        await loadAvailability(); calendar(); rooms();
        result('err', esc(t('soldOut')));
      } else {
        result('err', `${esc(t('mailErr'))} <a href="${B.url}" target="_blank" rel="noopener">WhatsApp</a>`);
      }
    }
    btn.disabled = false;
  });

  function render(l) { A.applyTexts(l); calendar(); rooms(); }

  // ---- Inicio -------------------------------------------------------------
  (async () => {
    A.initLang(render);
    const q = new URLSearchParams(location.search), min = A.today();
    if (q.get('g')) $('#g').value = Math.max(1, Math.min(30, Number(q.get('g')) || 1));
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('in') || '') && q.get('in') >= min) {
      S.in = q.get('in');
      S.out = A.addDays(S.in, Math.max(1, Math.min(60, Number(q.get('n')) || 1)));
    }
    const base = new Date((S.in || min) + 'T00:00:00Z');
    S.view = { y: base.getUTCFullYear(), m: base.getUTCMonth() };
    render(lang());
    await loadAvailability();
    render(lang());
    A.fetchRates(() => render(lang()));
  })();
})();
