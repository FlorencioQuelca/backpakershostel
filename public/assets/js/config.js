/**
 * CONFIGURACIÓN ÚNICA DEL SITIO
 * Es el único archivo que hay que tocar para cambiar datos de contacto, la URL de reservas
 * o las habitaciones. Lo usan index.html y reservar.html.
 * Deja '' en lo que no uses: no aparecerá en la web.
 */
window.CFG = {
  // URL de la "Aplicación web" de Google Apps Script (ver docs/RESERVAS.md).
  // Sirve para la disponibilidad en vivo, las reservas y el formulario de contacto.
  // Si queda vacía, los formularios ofrecen enviar la solicitud por WhatsApp.
  api: 'https://script.google.com/macros/s/AKfycbxLhNJwvMno_o--tBMgJ16UoF4hapcqq0N9bFASTB5NpiWytXEH6A_qUkS72_Dgn4ecTg/exec',

  wa: '59168096194',                       // WhatsApp sin "+" ni espacios
  email: 'backpackers.oruro@gmail.com',
  fb: '',                                  // https://facebook.com/...
  ig: '',                                  // https://instagram.com/...
  ota: { 'Booking.com': '', 'Hostelworld': '', 'Expedia': '' },  // enlaces a tus fichas

  address: 'Calle J nro 381, Av. Reynaldo Vásquez 381B',
  city: 'Oruro, Bolivia',
  maps: 'https://www.google.com/maps/search/?api=1&query=Backpackers+Oruro+B%26B+Oruro+Bolivia',

  hours: { checkin: '7:00 AM – 11:59 PM', breakfast: '', kitchen: '10:00 AM – 8:00 PM', checkout: '' },

  // Fechas especiales (noches, desde/hasta inclusive): salen en ROJO en el calendario
  // y no se reservan en línea; se atienden por WhatsApp.
  special: [{ from: '2027-02-04', to: '2027-02-07' }],   // Carnaval de Oruro 2027
  showPrices: false,                      // false = la web NO muestra precios (pone ★ y envía a WhatsApp)
  usdRate: 11.5,                           // regla del hostel: 1 USD = 11,50 Bs (redondeo hacia arriba)
};

/**
 * HABITACIONES (valores por defecto).
 * Si la API responde, reservar.html usa los datos de la hoja "Habitaciones" de Google Sheets
 * y estos quedan solo como respaldo. Mantenlos iguales a la hoja.
 *  id     identificador (igual que en la hoja)    n      número visible
 *  type   priv | dormw | dormx | dbl | fam | sgl  cap    cupo vendible (camas en dormitorios, 1 en privadas)
 *  unit   'bed' (por cama) | 'room' (por hab.)    price  Bs por noche
 *  beds   camas físicas                           tiers  precio por nº de personas (opcional)
 */
window.ROOMS = [
  { id: 'h1',  n: '1',   type: 'priv',  cap: 1,  unit: 'room', price: 150, beds: 4,  tiers: [150, 150, 280, 280] },
  { id: 'h2',  n: '2',   type: 'dormw', cap: 6,  unit: 'bed',  price: 70,  beds: 6 },
  { id: 'h3',  n: '3',   type: 'dormw', cap: 4,  unit: 'bed',  price: 70,  beds: 4 },
  { id: 'h4',  n: '4',   type: 'dormx', cap: 12, unit: 'bed',  price: 70,  beds: 12 },
  { id: 'h5',  n: '5',   type: 'dbl',   cap: 1,  unit: 'room', price: 150, beds: 2 },
  { id: 'h55', n: '5.5', type: 'fam',   cap: 1,  unit: 'room', price: 400, beds: 5 },
  { id: 'h6',  n: '6',   type: 'sgl',   cap: 1,  unit: 'room', price: 90,  beds: 1 },
  { id: 'h7',  n: '7',   type: 'dbl',   cap: 1,  unit: 'room', price: 90,  beds: 2,  tiers: [90, 150] },
  { id: 'h8',  n: '8',   type: 'dormw', cap: 4,  unit: 'bed',  price: 70,  beds: 4 },
];

/** Tabla de precios de la portada (igual al tarifario PDF). [clave de texto, Bs, unidad, color] */
window.PRICES = [
  ['p1', 70,  'perBed',  '--red'],
  ['p2', 100, 'perBed',  '--navy'],
  ['p3', 150, 'perRoom', '--yel'],
  ['p4', 200, 'perRoom', '--grn'],
  ['p5', 260, 'perRoom', '--red'],
  ['p6', 260, 'perRoom', '--navy'],
];
