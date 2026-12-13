/**
 * Utilidades compartidas por todas las páginas: textos, monedas, fechas,
 * selector de idioma, menú móvil y llamadas a la API (Google Apps Script).
 * Depende de config.js e i18n.js (cargados antes).
 */
(function () {
  'use strict';
  const CFG = window.CFG, L = window.LANGS;

  // ---- Textos -------------------------------------------------------------
  const T = {};
  L.forEach(l => (T[l] = {}));
  window.I18N_RAW.split('\n').forEach(row => {
    const p = row.split('|');
    if (p.length > L.length) L.forEach((l, i) => (T[l][p[0]] = p[i + 1]));
  });

  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  /** Escapa texto antes de insertarlo como HTML (datos que vienen de la hoja o del usuario). */
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- Idioma -------------------------------------------------------------
  const sel = $('#lang');
  const lang = () => sel.value;
  const t = k => T[lang()][k] ?? T.es[k] ?? k;
  function initLang(onChange) {
    let saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) {}
    // Idioma del navegador (ej. en-US en Estados Unidos → inglés). Si no lo tenemos → inglés.
    const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''])
      .map(x => String(x).slice(0, 2).toLowerCase()).find(x => L.includes(x));
    sel.value = L.includes(saved) ? saved : nav || 'en';
    sel.addEventListener('change', () => {
      try { localStorage.setItem('lang', sel.value); } catch (e) {}
      onChange(sel.value);
    });
  }
  /** Rellena todos los elementos con data-t="clave". */
  function applyTexts(l) {
    document.documentElement.lang = l;
    $$('[data-t]').forEach(e => (e.textContent = T[l][e.dataset.t] ?? ''));
  }

  // ---- Monedas ------------------------------------------------------------
  // Cada idioma muestra su moneda. Sin tipo de cambio en vivo se muestra USD.
  const CUR = { es: ['BOB', 'es-BO'], en: ['USD', 'en-US'], fr: ['EUR', 'fr-FR'], ja: ['JPY', 'ja-JP'], ru: ['RUB', 'ru-RU'], it: ['EUR', 'it-IT'], de: ['EUR', 'de-DE'] };
  let RATES = {};
  try {
    const c = JSON.parse(localStorage.getItem('rates') || 'null');
    if (c && Date.now() - c.t < 12 * 3600e3) RATES = c.r;   // caché de 12 h
  } catch (e) {}

  /** Bolivianos → [valor, moneda, locale] en la moneda del idioma. */
  function cv(bs, l) {
    let [c, loc] = CUR[l], v = bs;
    if (c !== 'BOB') {
      const usd = bs / CFG.usdRate;
      if (c === 'USD') v = Math.ceil(usd);
      else if (RATES[c]) { v = usd * RATES[c]; v = c === 'JPY' || c === 'RUB' ? Math.ceil(v / 10) * 10 : Math.ceil(v); }
      else { c = 'USD'; loc = 'en-US'; v = Math.ceil(usd); }
    }
    return [v, c, loc];
  }
  /** ¿La noche que empieza el día d (YYYY-MM-DD) es una fecha especial (Carnaval)? */
  const isSpecial = d => (CFG.special || []).some(r => d >= r.from && d <= r.to);
  const fmt = a => new Intl.NumberFormat(a[2], { style: 'currency', currency: a[1], maximumFractionDigits: 0 }).format(a[0]);
  const hidePrices = CFG.showPrices === false;
  const money = (bs, l) => (hidePrices ? '★★★' : fmt(cv(bs, l)));
  const converted = l => CUR[l][0] !== 'BOB';
  const convHTML = l => !hidePrices && converted(l)
    ? `${esc(T[l].convNote)} <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>` : '';
  function fetchRates(cb) {
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(r => r.json())
      .then(d => {
        const x = d && d.rates;
        if (!(x && x.EUR && x.JPY && x.RUB)) return;
        RATES = { EUR: x.EUR, JPY: x.JPY, RUB: x.RUB };
        try { localStorage.setItem('rates', JSON.stringify({ t: Date.now(), r: RATES })); } catch (e) {}
        cb();
      })
      .catch(() => {});
  }

  // ---- Fechas (siempre en hora local; Bolivia es UTC-4) --------------------
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const ymdUTC = d => d.toISOString().slice(0, 10);
  const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return ymdUTC(d); };
  const nightsBetween = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);

  // ---- API (Google Apps Script) -------------------------------------------
  // Se envía como text/plain para evitar la petición previa CORS que Apps Script no admite.
  async function apiPost(payload) {
    if (!CFG.api) throw new Error('no-api');
    const r = await fetch(CFG.api, { method: 'POST', body: JSON.stringify(payload) });
    if (!r.ok) throw new Error('http-' + r.status);
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'error');
    return d;
  }
  async function apiGet(params, timeoutMs = 12000) {
    if (!CFG.api) throw new Error('no-api');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetch(CFG.api + '?' + new URLSearchParams(params), { signal: ctl.signal });
      return await r.json();   // si la app no es pública, Google responde HTML y esto falla
    } finally { clearTimeout(tm); }
  }
  const waLink = text => `https://wa.me/${CFG.wa}?text=${encodeURIComponent(text)}`;

  // ---- Interfaz común -----------------------------------------------------
  const mb = $('#mb'), nv = $('#nv');
  if (mb && nv) {
    mb.addEventListener('click', () => mb.setAttribute('aria-expanded', nv.classList.toggle('open')));
    nv.addEventListener('click', () => { nv.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); });
  }
  $$('[data-year]').forEach(e => (e.textContent = new Date().getFullYear()));

  window.App = { T, $, $$, esc, lang, t, initLang, applyTexts, cv, fmt, money, converted, convHTML, fetchRates,
    today, addDays, nightsBetween, apiPost, apiGet, waLink, hidePrices, isSpecial };
})();
