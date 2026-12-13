# Reservas con Google Sheets + Apps Script

La web no tiene base de datos propia. Todo se guarda en **una hoja de Google Sheets** de la cuenta del hostel
(`backpackers.oruro@gmail.com`), y un script publicado como "aplicación web" la conecta con la página.

```
Visitante ──► reservar.html ──GET ?action=avail──► Apps Script ──► hojas "Habitaciones" + "Reservas"
                           ──POST reserva ───────►     │
                                                       ├─► fila nueva (Estado: Pendiente)
                                                       ├─► correo para ti + correo para el huésped
                                                       └─► evento en Google Calendar (opcional)
```

## A. Actualizar el script existente (tu caso: las hojas ya existen)

1. Abre la hoja de reservas → **Extensiones → Apps Script**.
2. Selecciona todo el código de `Código.gs` y reemplázalo por el contenido de `apps-script/Codigo.gs`. Guarda (💾).
3. ⚙️ **Configuración del proyecto** → **Zona horaria: (GMT-04:00) La Paz**.
4. (Opcional) Elige la función `setup` y pulsa **Ejecutar**. **Ya no borra nada**: solo crea las hojas si faltan.
5. **Implementar → Administrar implementaciones** → elige la implementación activa → ✏️:
   - **Versión:** Nueva versión
   - **Ejecutar como:** Yo (backpackers.oruro@gmail.com)
   - **Quién tiene acceso:** **Cualquier persona**
6. Pulsa **Implementar** y acepta los permisos (Sheets, Gmail, Calendar).
7. Pruébalo en una **ventana de incógnito**: `https://script.google.com/macros/s/…/exec?action=avail`
   - ✅ Si ves texto que empieza con `{"items":[…`, funciona.
   - ❌ Si sale la pantalla "Sign in - Google Accounts", el acceso está mal configurado (revisa el paso 5).

> Si actualizas la implementación **existente**, la URL no cambia y no hay que tocar `config.js`.
> Si creas una implementación **nueva**, copia su URL en `public/assets/js/config.js` → `CFG.api`.

## B. Instalar desde cero (solo si algún día empiezas con una hoja nueva)

1. Crea una hoja en sheets.google.com con la cuenta del hostel ("Reservas Oruro").
2. **Extensiones → Apps Script**, pega `Codigo.gs`, guarda y pon la zona horaria de La Paz.
3. Ejecuta `setup` una vez. Se crean las hojas **Habitaciones** y **Reservas**.
4. Impleméntalo como **aplicación web** igual que en el paso A.5 y copia la URL en `CFG.api`.

## Estructura de las hojas

**Habitaciones** (fila 1 = encabezados, en este orden):

| id | n | type | cap | unit | price | beds | tiers |
|----|---|------|-----|------|-------|------|-------|
| h1 | 1 | priv | 1 | room | 150 | 4 | 150\|150\|280\|280 |
| h4 | 4 | dormx | 12 | bed | 70 | 12 | |

- `type`: `priv` privada · `dormw` compartida solo mujeres · `dormx` compartida mixta · `dbl` matrimonial · `fam` familiar · `sgl` individual.
- `cap`: cuántas se pueden vender por noche (camas en dormitorios, **1** en habitaciones privadas).
- `unit`: `bed` (precio por persona) o `room` (precio por habitación).
- `tiers` (opcional): precio según el número de personas, separado por `|`. Ej.: `90|150` = 1 persona Bs 90, 2 personas Bs 150.

**Reservas**: `Fecha registro | Habitacion (id) | Cantidad | Entrada | Salida | Estado | Nombre | Correo | Telefono | Mensaje | Total Bs`

## Uso diario

- Cada solicitud llega como **Pendiente** y ya ocupa su cupo.
- Para confirmarla, cambia el **Estado** a `Confirmada`. Para liberar el cupo, cámbialo a `Cancelada`.
- Si vendes una cama en recepción o en otra plataforma, agrega una fila con Estado `Confirmada` para que la web la bloquee.
- **Nunca** borres la fila de encabezados ni cambies el orden de las columnas.

## Sincronizar con Booking / Hostelworld / Airbnb (opcional, iCal)

- **Traer sus reservas:** en `Codigo.gs`, dentro de `ICAL_IN`, agrega `'h5': 'https://…ics'` (id de la habitación → enlace que exporta la plataforma).
- **Enviarles las tuyas:** dale a la plataforma la dirección `URL?action=ics&item=h5`.
- iCal solo marca fechas (no cantidad de camas) y se actualiza cada 15–60 minutos. Funciona bien para habitaciones privadas. En dormitorios, limita cuántas camas vendes en cada plataforma.

## Límites del plan gratuito (cuenta Gmail personal)

- Unos 100 correos al día enviados por el script. Cada reserva usa 2 (tú y el huésped).
- Si el correo del huésped falla (porque lo escribió mal), la reserva **igual se guarda** y la ves en la hoja.

## Códigos de error que devuelve el script

| error | significado |
|-------|-------------|
| `datos` | falta el nombre o el correo no es válido |
| `fechas` | fechas pasadas, salida antes de la llegada, o más de 60 noches |
| `habitacion` | la habitación no existe o se envió repetida |
| `cantidad` | número de camas inválido |
| `sin disponibilidad` | alguien tomó ese cupo antes (la web actualiza la disponibilidad sola) |
| `ocupado` / `server` | error temporal de Google. La web ofrece WhatsApp |
