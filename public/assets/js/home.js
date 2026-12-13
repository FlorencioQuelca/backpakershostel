/** Página de inicio (index.html): habitaciones, precios, galería, contacto. */
(function () {
  'use strict';
  const { T, $, esc, money, convHTML, fetchRates, initLang, applyTexts, today, apiPost, waLink, hidePrices } = window.App;
  const CFG = window.CFG, ROOMS = window.ROOMS, PRICES = window.PRICES;
  const COL = ['--red', '--navy', '--grn', '--maroon'];
  const IMG = 'assets/img/';

  /** "1 persona: Bs 150<br>2–4 personas: Bs 280" a partir de los precios por nº de personas. */
  function tierText(tiers, l, t) {
    const g = [];
    tiers.forEach((p, i) => { const n = i + 1, z = g[g.length - 1]; if (z && z.p === p) z.to = n; else g.push({ a: n, to: n, p }); });
    return g.map(x => `${x.a === 1 && x.to === 1 ? t.pax1 : (x.a === x.to ? x.a : x.a + '–' + x.to) + ' ' + t.persons}: ${money(x.p, l)}`).join('<br>');
  }
  const roomNote = r => (r.unit === 'bed' ? 'sold' : r.type === 'fam' ? 'whole' : '');

  function render(l) {
    const t = T[l];
    applyTexts(l);

    $('#roomGrid').innerHTML = ROOMS.map((r, i) => {
      const sm = '<small class="inl">';
      const pr = hidePrices
        ? `<a class="pr ask" href="${esc(waLink(t.askMsg))}" target="_blank" rel="noopener">★★★ ${esc(t.askPrice)}</a>`
        : r.tiers
        ? `<div class="pr">${tierText(r.tiers, l, t)}<br>${sm}${t.perRoom}</small></div>`
        : `<div class="pr">${money(r.price, l)} ${sm}${r.unit === 'bed' ? t.perBed : t.perRoom}</small></div>`;
      const note = roomNote(r);
      return `<article class="room">
        <div class="ph" style="background:var(${COL[i % 4]})">${esc(r.n)}
          <img src="${IMG}rooms/room-${esc(r.n.replace('.', '_'))}.jpg" alt="${esc(t.room + ' ' + r.n)}" loading="lazy" decoding="async" width="900" height="1200" onerror="this.remove()">
        </div>
        <div class="b"><h3>${esc(t.room)} ${esc(r.n)}</h3><small>${esc(t[r.type])} · ${r.beds} ${esc(t.beds)}</small>${note ? `<small>${esc(t[note])}</small>` : ''}${pr}</div>
      </article>`;
    }).join('');

    $('#rows').innerHTML = PRICES.map(p => `<div class="row"><span style="background:var(${p[3]})"></span>
      <div class="t"><b>${esc(t[p[0]])}</b><small>${esc(t[p[2]])}</small></div><div class="bs">${money(p[1], l)}</div></div>`).join('');
    $('#hl').innerHTML = t.intHl.split(';').map(x => `<li>${esc(x)}</li>`).join('');
    $('#incl').innerHTML = t.incl.split(';').map(x => `<li>${esc(x)}</li>`).join('');

    const rs = $('#roomSel'), idx = rs.selectedIndex;
    rs.innerHTML = PRICES.map(p => `<option value="${esc(t[p[0]])}">${esc(t[p[0]])}</option>`).join('');
    rs.selectedIndex = Math.max(0, idx);

    const lau = l === 'ja' ? '10:00 AM〜' : `${t.from} 10:00 AM`;
    const H = [['hCheckin', CFG.hours.checkin], ['hBreakfast', CFG.hours.breakfast], ['hKitchen', CFG.hours.kitchen], ['hLaundry', lau], ['hCheckout', CFG.hours.checkout]];
    $('#hrs').innerHTML = H.filter(h => h[1]).map(h => `<div><dt>${esc(t[h[0]])}</dt><dd>${esc(h[1])}</dd></div>`).join('');
    $('#lau').textContent = t.laundryNote;
    $('#cvn').innerHTML = convHTML(l);
    $('#askWa').hidden = !hidePrices;
    $('#askWa').href = waLink(t.askMsg);
    $('#askWa').textContent = t.askPrice;
  }

  // ---- Contacto, redes y plataformas (solo si están configurados) ----------
  const links = [];
  if (CFG.email) links.push(`<a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a>`);
  if (CFG.wa) links.push(`<a href="https://wa.me/${esc(CFG.wa)}" target="_blank" rel="noopener">WhatsApp +${esc(CFG.wa)}</a>`);
  $('#cl').innerHTML = links.map(x => `<li>${x}</li>`).join('');
  const foot = [...links];
  if (CFG.fb) foot.push(`<a href="${esc(CFG.fb)}" target="_blank" rel="noopener">Facebook</a>`);
  if (CFG.ig) foot.push(`<a href="${esc(CFG.ig)}" target="_blank" rel="noopener">Instagram</a>`);
  $('#fc').insertAdjacentHTML('beforeend', foot.map(x => `<li>${x}</li>`).join(''));
  const ota = Object.entries(CFG.ota).filter(o => o[1]);
  $('#ota').innerHTML = ota.length
    ? '<span data-t="ota"></span>' + ota.map(o => `<a href="${esc(o[1])}" target="_blank" rel="noopener">${esc(o[0])}</a>`).join('') : '';

  // ---- Galería con visor ---------------------------------------------------
  const gal = $('#gal'), lb = $('#lb');
  for (let n = 1; n <= 8; n++) {
    gal.insertAdjacentHTML('beforeend', `<button class="g" type="button" data-full="${IMG}gallery/0${n}.jpg" aria-label="Foto ${n}">
      <img src="${IMG}gallery/thumbs/0${n}.jpg" alt="" loading="lazy" decoding="async" width="480" height="480" onerror="this.parentNode.remove()"></button>`);
  }
  gal.addEventListener('click', e => {
    const b = e.target.closest('.g');
    if (b) { lb.querySelector('img').src = b.dataset.full; lb.showModal(); }
  });
  lb.addEventListener('click', () => lb.close());

  // ---- Barra de disponibilidad → página de reservas ------------------------
  const min = today();
  ['#avIn', '#f [name=checkin]', '#f [name=checkout]'].forEach(s => ($(s).min = min));
  $('#av').addEventListener('submit', e => {
    e.preventDefault();
    location.href = `reservar.html?${new URLSearchParams({ in: $('#avIn').value, n: $('#avN').value, g: $('#avG').value })}`;
  });

  // ---- Formulario de consulta: por correo (vía API) o por WhatsApp ---------
  const form = $('#f'), st = $('#st'), cin = form.elements.checkin, cout = form.elements.checkout;
  function checkDates() {
    if (cin.value) cout.min = cin.value;
    cout.setCustomValidity(cin.value && cout.value && cout.value <= cin.value ? T[window.App.lang()].badDates : '');
  }
  cin.addEventListener('change', checkDates);
  cout.addEventListener('change', checkDates);

  const message = () => {
    const f = new FormData(form), t = T[window.App.lang()];
    return `Hola Oruro Backpackers! ${f.get('name') || ''} (${f.get('email') || ''})\n${t.in}: ${f.get('checkin') || '-'}\n${t.out}: ${f.get('checkout') || '-'}\n${t.guests}: ${f.get('guests')}\n${f.get('room')}\n${f.get('message') || ''}`;
  };
  const show = (cls, html) => { st.className = 'full st ' + cls; st.innerHTML = html; };
  $('#wa').addEventListener('click', () => { checkDates(); if (form.reportValidity()) window.open(waLink(message()), '_blank', 'noopener'); });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const t = T[window.App.lang()], btn = form.querySelector('.go');
    const data = Object.fromEntries(new FormData(form));
    btn.disabled = true; show('', esc(t.sending));
    try {
      await apiPost({ ...data, type: 'contact', lang: window.App.lang() });
      show('ok', esc(t.sentMail)); form.reset();
    } catch (err) {
      show('err', `${esc(t.mailErr)} <a href="${waLink(message())}" target="_blank" rel="noopener">WhatsApp</a>`);
    }
    btn.disabled = false;
  });

  initLang(render);
  render(window.App.lang());
  fetchRates(() => render(window.App.lang()));
})();
