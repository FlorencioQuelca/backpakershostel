/**
 * RESERVAS Oruro Backpackers — Google Apps Script (gratis)
 * Base de datos: Google Sheets ("Habitaciones" y "Reservas"). Avisos: Gmail. Calendario: Google Calendar.
 *
 * Instalación y actualización: ver docs/RESERVAS.md
 *  - Implementar como "Aplicación web" · Ejecutar como: Yo · Quién tiene acceso: CUALQUIER PERSONA
 *    (si eliges "Cualquier persona con cuenta de Google", la web no puede leer la disponibilidad).
 *
 * Endpoints:
 *  GET  ?action=avail            → { items, booked }   disponibilidad (sin datos personales)
 *  GET  ?action=ics&item=h5      → calendario iCal de una habitación (para Booking/Airbnb/Hostelworld)
 *  POST {type:'contact', ...}    → consulta del formulario de contacto
 *  POST {items:[...], ...}       → solicitud de reserva
 */
const OWNER_EMAIL = 'backpackers.oruro@gmail.com';   // aquí llegan los avisos
const USE_CALENDAR = true;                            // crea un evento en tu Google Calendar por reserva
const ICAL_IN = {   // opcional: id de habitación -> enlace iCal de Booking/Airbnb/Expedia (bloquea fechas)
  // 'h5': 'https://...ics',
};
const BLOCKING = ['Pendiente', 'Confirmada'];         // estados que ocupan cama/habitación
const MAX_NIGHTS = 60;
const HOSTEL = 'Oruro Backpackers Hostel B&B';

/**
 * Crea las hojas si no existen. Es SEGURO ejecutarla de nuevo: nunca borra datos ni precios.
 */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName('Habitaciones');
  if (!h) {
    h = ss.insertSheet('Habitaciones');
    h.getRange(1, 1, 1, 8).setValues([['id', 'n', 'type', 'cap', 'unit', 'price', 'beds', 'tiers']]);
    h.getRange('B:B').setNumberFormat('@');
    h.getRange('H:H').setNumberFormat('@');
    h.getRange(2, 1, 9, 8).setValues([
      ['h1', '1', 'priv', 1, 'room', 150, 4, '150|150|280|280'], ['h2', '2', 'dormw', 6, 'bed', 70, 6, ''],
      ['h3', '3', 'dormw', 4, 'bed', 70, 4, ''], ['h4', '4', 'dormx', 12, 'bed', 70, 12, ''],
      ['h5', '5', 'dbl', 1, 'room', 150, 2, ''], ['h55', '5.5', 'fam', 1, 'room', 400, 5, ''],
      ['h6', '6', 'sgl', 1, 'room', 90, 1, ''], ['h7', '7', 'dbl', 1, 'room', 90, 2, '90|150'],
      ['h8', '8', 'dormw', 4, 'bed', 70, 4, '']]);
  }
  let r = ss.getSheetByName('Reservas');
  if (!r) r = ss.insertSheet('Reservas');
  if (r.getLastRow() === 0) {
    r.appendRow(['Fecha registro', 'Habitacion (id)', 'Cantidad', 'Entrada', 'Salida', 'Estado', 'Nombre', 'Correo', 'Telefono', 'Mensaje', 'Total Bs']);
    r.getRange('D:E').setNumberFormat('@');
    r.setFrozenRows(1);
  }
}

// ============================ HTTP ============================

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === 'ics') return ics_(String(p.item || ''));
    return json_({ items: items_(), booked: booked_() });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'ocupado' });
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true });              // anti-spam: campo oculto rellenado por bots
    if (d.type === 'contact') return contact_(d);
    return booking_(d);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

// ============================ RESERVAS ============================

function booking_(d) {
  const name = clean_(d.name, 80), email = clean_(d.email, 120), phone = clean_(d.phone, 30), message = clean_(d.message, 500);
  const checkin = String(d.checkin || ''), checkout = String(d.checkout || '');
  if (!name || !isEmail_(email)) return json_({ ok: false, error: 'datos' });
  if (!isDate_(checkin) || !isDate_(checkout) || checkin < today_()) return json_({ ok: false, error: 'fechas' });
  const nights = days_(checkin, checkout);
  if (nights.length < 1 || nights.length > MAX_NIGHTS) return json_({ ok: false, error: 'fechas' });
  if (!Array.isArray(d.items) || !d.items.length || d.items.length > 20) return json_({ ok: false, error: 'datos' });

  const its = items_(), booked = booked_(), seen = {};
  let total = 0;
  const rows = [], lines = [];
  for (const x of d.items) {
    const it = its.find(i => i.id === x.id);
    if (!it || seen[it.id]) return json_({ ok: false, error: 'habitacion' });   // sin ids repetidos
    seen[it.id] = true;
    const qty = Number(x.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > it.cap) return json_({ ok: false, error: 'cantidad' });
    for (const n of nights) {
      if (it.cap - ((booked[it.id] || {})[n] || 0) < qty) return json_({ ok: false, error: 'sin disponibilidad' });
    }
    const tiers = String(it.tiers || '').split('|').filter(Boolean).map(Number);
    let unit = Number(it.price), pax = null;
    if (tiers.length) {
      pax = Math.min(Math.max(parseInt(x.pax, 10) || 1, 1), tiers.length);
      unit = tiers[pax - 1];
    }
    const sub = qty * unit * nights.length;
    total += sub;
    rows.push([new Date(), it.id, qty, checkin, checkout, 'Pendiente', name, email, phone, message, sub]);
    lines.push('Hab. ' + it.n + ' (' + it.type + ') x' + qty + (pax ? ' [' + pax + ' pers.]' : '') + ' = Bs ' + sub);
  }

  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reservas');
  rows.forEach(r => {
    const n = sh.getLastRow() + 1;
    sh.getRange(n, 4, 1, 2).setNumberFormat('@');            // fechas como texto (sin cambios de zona horaria)
    sh.getRange(n, 1, 1, r.length).setValues([r.map(safe_)]);
  });

  const guests = parseInt(d.guests, 10) || '';
  const summary = checkin + ' -> ' + checkout + ' (' + nights.length + ' noches) | Personas: ' + guests + '\n' + lines.join('\n') + '\nTotal: Bs ' + total;
  const body = 'Nueva solicitud de reserva\n\n' + name + ' | ' + email + ' | ' + phone + '\n' + summary +
    '\n\n' + message + '\n\nPara confirmar, cambia el Estado a "Confirmada" en la hoja Reservas. Para liberar el cupo, "Cancelada".';
  MailApp.sendEmail(OWNER_EMAIL, 'Nueva reserva: ' + name + ' ' + checkin, body, { replyTo: email });

  try {   // si falla el aviso al huésped (correo mal escrito), la reserva igual queda guardada
    const es = String(d.lang || 'es') === 'es';
    MailApp.sendEmail(email,
      es ? HOSTEL + ' - solicitud recibida' : HOSTEL + ' - booking request received',
      es
        ? 'Hola ' + name + ',\n\nRecibimos tu solicitud:\n' + summary + '\n\nTe confirmaremos pronto. Pago en efectivo al llegar.\nWhatsApp: +591 68096194\n\n' + HOSTEL
        : 'Hi ' + name + ',\n\nWe received your booking request:\n' + summary.replace('noches', 'nights').replace('Personas', 'Guests') +
          '\n\nWe will confirm it soon. Cash payment on arrival (Bolivianos).\nWhatsApp: +591 68096194\n\n' + HOSTEL,
      { replyTo: OWNER_EMAIL, name: HOSTEL });
  } catch (err) { console.warn('Aviso al huésped no enviado: ' + err); }

  if (USE_CALENDAR) {
    try {
      CalendarApp.getDefaultCalendar().createAllDayEvent('Reserva PENDIENTE: ' + name,
        new Date(checkin + 'T12:00:00'), new Date(checkout + 'T12:00:00'), { description: body });
    } catch (err) { console.warn('Evento de calendario no creado: ' + err); }
  }
  return json_({ ok: true, total: total });
}

// ============================ CONTACTO ============================

function contact_(d) {
  const name = clean_(d.name, 80), email = clean_(d.email, 120);
  if (!name || !isEmail_(email)) return json_({ ok: false, error: 'datos' });
  const body = 'Nueva consulta desde la web\n\n' + name + ' | ' + email + (d.phone ? ' | ' + clean_(d.phone, 30) : '') +
    '\nLlegada: ' + (clean_(d.checkin, 10) || '-') + '  Salida: ' + (clean_(d.checkout, 10) || '-') + '  Personas: ' + (clean_(d.guests, 3) || '-') +
    '\nHabitación: ' + (clean_(d.room, 80) || '-') + '\nIdioma: ' + clean_(d.lang, 2) + '\n\n' + clean_(d.message, 1000);
  MailApp.sendEmail(OWNER_EMAIL, 'Nueva consulta: ' + name, body, { replyTo: email });
  try {
    const es = String(d.lang || 'es') === 'es';
    MailApp.sendEmail(email,
      es ? HOSTEL + ' - recibimos tu consulta' : HOSTEL + ' - we received your message',
      es ? 'Hola ' + name + ',\n\nRecibimos tu consulta y te responderemos pronto por este medio.\n\n' + HOSTEL
         : 'Hi ' + name + ',\n\nWe received your message and will reply soon.\n\n' + HOSTEL,
      { replyTo: OWNER_EMAIL, name: HOSTEL });
  } catch (err) { console.warn('Aviso al huésped no enviado: ' + err); }
  return json_({ ok: true });
}

// ============================ DATOS ============================

function items_() {
  const v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Habitaciones').getDataRange().getValues();
  const k = v.shift();
  return v.filter(r => r[0]).map(r => {
    const o = {};
    k.forEach((c, i) => (o[c] = r[i]));
    o.id = String(o.id); o.n = String(o.n); o.cap = Number(o.cap); o.price = Number(o.price);
    o.tiers = o.tiers ? String(o.tiers) : '';
    return o;
  });
}

/** { idHabitacion: { 'yyyy-MM-dd': cantidadOcupada } } a partir de la hoja y de los iCal externos. */
function booked_() {
  const out = {}, add = (id, s, q) => { (out[id] = out[id] || {})[s] = (out[id][s] || 0) + q; };
  const v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reservas').getDataRange().getValues();
  v.shift();
  v.forEach(r => {
    const q = Number(r[2]);
    if (BLOCKING.indexOf(r[5]) >= 0 && q > 0) days_(ymd_(r[3]), ymd_(r[4])).forEach(d => add(String(r[1]), d, q));
  });
  const cache = CacheService.getScriptCache(), its = items_();
  Object.keys(ICAL_IN).forEach(id => {
    const it = its.find(i => i.id === id);
    if (!it) return;
    let txt = cache.get('ical_' + id);
    if (!txt) {
      try { txt = UrlFetchApp.fetch(ICAL_IN[id]).getContentText(); cache.put('ical_' + id, txt.slice(0, 90000), 600); }
      catch (e) { return; }
    }
    const re = /DTSTART[^:]*:(\d{8})[\s\S]*?DTEND[^:]*:(\d{8})/g;
    const iso = s => s.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
    let m;
    while ((m = re.exec(txt))) days_(iso(m[1]), iso(m[2])).forEach(d => add(id, d, it.cap));
  });
  return out;
}

/** Calendario iCal de TUS reservas, para que Booking/Expedia/Airbnb lo importen: <URL>?action=ics&item=h5 */
function ics_(id) {
  const v = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Reservas').getDataRange().getValues();
  v.shift();
  const f = s => s.replace(/-/g, '');
  let o = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//OruroBackpackers//ES\r\n';
  v.forEach((r, i) => {
    if (String(r[1]) !== id || BLOCKING.indexOf(r[5]) < 0) return;
    o += 'BEGIN:VEVENT\r\nUID:' + id + '-row' + (i + 2) + '@backpackershosteloruro.com\r\nDTSTAMP:20260101T000000Z\r\n' +
      'DTSTART;VALUE=DATE:' + f(ymd_(r[3])) + '\r\nDTEND;VALUE=DATE:' + f(ymd_(r[4])) + '\r\nSUMMARY:Reservado\r\nEND:VEVENT\r\n';
  });
  return ContentService.createTextOutput(o + 'END:VCALENDAR').setMimeType(ContentService.MimeType.TEXT_PLAIN);
}

// ============================ UTILIDADES ============================

function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max); }
/** Evita que un texto que empieza con = + - @ se ejecute como fórmula en la hoja. */
function safe_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function isEmail_(s) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s); }
function isDate_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T00:00:00Z')); }
function today_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function ymd_(v) { return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v); }
function days_(a, b) {
  const o = [];
  if (!isDate_(a) || !isDate_(b)) return o;
  for (let d = new Date(a + 'T00:00:00Z'); d < new Date(b + 'T00:00:00Z') && o.length <= 366; d.setUTCDate(d.getUTCDate() + 1)) o.push(d.toISOString().slice(0, 10));
  return o;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
