# Oruro Backpackers Hostel B&B — sitio web (web5)

Sitio oficial del hostel: **https://backpackershosteloruro.com**

- **Inicio** (`index.html`): habitaciones, precios, galería, información y formulario de contacto.
- **Reservas** (`reservar.html`): calendario con **disponibilidad en vivo**, elección de habitación/camas, total y solicitud de reserva.
- **7 idiomas** (es, en, fr, ja, ru, it, de), con precios convertidos a la moneda de cada idioma.
- **Sin servidor propio y gratis**: páginas estáticas en **GitHub Pages**. Las reservas se guardan en **Google Sheets** mediante **Google Apps Script**, que también envía los correos y crea eventos en Google Calendar.

---

## Estructura

```
web5/
├── public/                     ← LO QUE SE PUBLICA (la web)
│   ├── index.html              Página de inicio
│   ├── reservar.html           Página de reservas
│   ├── 404.html                Página "no encontrada"
│   ├── CNAME                   Dominio: backpackershosteloruro.com
│   ├── robots.txt, sitemap.xml Para Google
│   └── assets/
│       ├── css/                styles.css (común) · booking.css (reservas)
│       ├── js/
│       │   ├── config.js       ⚙️  CONFIGURACIÓN: API, WhatsApp, correo, redes, habitaciones, precios
│       │   ├── i18n.js         🌐 Textos en 7 idiomas
│       │   ├── common.js       Utilidades compartidas (idioma, moneda, fechas, API)
│       │   ├── home.js         Lógica de la página de inicio
│       │   └── booking.js      Lógica de la página de reservas
│       └── img/                Fotos optimizadas (brand/, home/, rooms/, gallery/)
├── apps-script/                Backend en Google (se copia a mano a Apps Script)
│   ├── Codigo.gs
│   └── appsscript.json
├── docs/
│   ├── RESERVAS.md             Cómo instalar/actualizar Google Sheets + Apps Script
│   ├── FOTOS.md                Cómo cambiar o agregar fotos
│   └── CAMBIOS.md              Qué cambió respecto a la versión anterior
├── scripts/
│   ├── serve.sh                Ver la web en tu computadora
│   ├── check.sh                Revisión automática (enlaces, sintaxis, traducciones, peso de fotos)
│   └── optimize-images.sh      Optimizar fotos nuevas
└── .github/workflows/deploy.yml  Revisa y publica automáticamente en GitHub Pages
```

## Cambios más comunes

| Quiero cambiar…                         | Archivo                                       |
|-----------------------------------------|-----------------------------------------------|
| WhatsApp, correo, Facebook, Instagram, Booking… | `public/assets/js/config.js` → `CFG`  |
| La URL de Google Apps Script            | `public/assets/js/config.js` → `CFG.api`      |
| Precios de la tabla de inicio           | `public/assets/js/config.js` → `PRICES`       |
| Habitaciones y precios de reserva       | La hoja **Habitaciones** de Google Sheets (y `ROOMS` en `config.js` como respaldo) |
| Un texto o traducción                   | `public/assets/js/i18n.js`                    |
| Una foto                                | ver `docs/FOTOS.md`                           |

---

## 1. Trabajar en local (en tu Mac)

```bash
cd "web5"
./scripts/serve.sh            # abre http://localhost:8080 en el navegador
./scripts/check.sh            # revisa que todo esté bien antes de subir
```

> En local la web usa la misma API de Google que la versión publicada: una reserva de prueba
> **se guarda de verdad** en la hoja. Bórrala después o márcala como "Cancelada".

---

## 2. Antes de publicar: dejar lista la parte de Google (una sola vez)

Hoy la URL de Apps Script **pide iniciar sesión de Google**, por eso los formularios no funcionan.
Sigue `docs/RESERVAS.md`, sección **"Actualizar el script existente"**. En resumen:

1. Abre tu hoja de reservas → **Extensiones → Apps Script**.
2. Reemplaza el código por el de `apps-script/Codigo.gs` y guarda.
3. **Configuración del proyecto** (⚙️): zona horaria **(GMT-04:00) La Paz**.
4. **Implementar → Administrar implementaciones → ✏️ Editar**:
   - Versión: **Nueva versión**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona** ← imprescindible
5. **Implementar**. La URL no cambia. Si creaste una implementación nueva, copia la URL en `CFG.api`.
6. Verifica: abre `TU_URL?action=avail` en una ventana de incógnito. Debe mostrar texto que empieza con `{"items":[` y no una pantalla de login.

---

## 3. Publicar en GitHub (recomendado: mismo repositorio, rama nueva)

El dominio ya está configurado en el repositorio `FlorencioQuelca/backpakershostel`, así que lo más
seguro es **reemplazar su contenido mediante una rama y un Pull Request**. La web en vivo no cambia
hasta que apruebes y fusiones.

### 3.1 Subir web5 a una rama nueva

```bash
# 1) Descargar el repositorio (una sola vez)
cd "/Users/florencioquelca/Movies/Trabajos Florencio/3 Backpackers Oruro"
git clone https://github.com/FlorencioQuelca/backpakershostel.git repo-web
cd repo-web
git switch -c web5

# 2) Reemplazar el contenido por web5 (conserva el historial en .git)
git rm -r -q .
cp -R ../web5/. .
git add -A
git commit -m "web5: estructura ordenada, reservas corregidas, fotos optimizadas"

# 3) Subir la rama y abrir el Pull Request
git push -u origin web5
~/.local/bin/gh pr create --title "web5" --body "Nueva versión del sitio (ver docs/CAMBIOS.md)"
```

En el Pull Request, GitHub ejecuta la **revisión automática** (`check`). Debe salir ✅.

### 3.2 Configurar GitHub Pages (una sola vez)

En GitHub → repositorio → **Settings → Pages**:

- **Source:** `GitHub Actions` (no "Deploy from a branch").
- **Custom domain:** `backpackershosteloruro.com` y **Enforce HTTPS** ✅.

### 3.3 Publicar

1. Revisa el Pull Request y pulsa **Merge pull request**.
2. Ve a la pestaña **Actions**: el flujo **"Revisar y publicar"** tarda unos 1–2 minutos.
3. Abre https://backpackershosteloruro.com (recarga con Cmd+Shift+R) y prueba:
   - [ ] Cambiar de idioma.
   - [ ] En **Reservar**, al elegir fechas aparecen las camas disponibles (sin aviso amarillo).
   - [ ] Una reserva de prueba llega a la hoja **Reservas** y a tu correo. Después márcala "Cancelada".
   - [ ] El formulario de contacto envía el correo.
   - [ ] Al compartir el enlace por WhatsApp se ve la foto de vista previa.

### 3.4 Volver atrás si algo falla

En GitHub → **Pull requests → (el PR fusionado) → Revert**, y luego fusiona ese "revert". La versión anterior
vuelve a publicarse en 1–2 minutos.

### Publicaciones siguientes

Cualquier cambio que llegue a `main` se revisa y se publica solo. Lo ideal es trabajar siempre con una rama y un PR:

```bash
git switch -c mi-cambio
# …editar…
./scripts/check.sh
git commit -am "Describe el cambio" && git push -u origin mi-cambio
~/.local/bin/gh pr create --fill
```

---

## Tecnología

- HTML + CSS + JavaScript sin frameworks ni compilación (rápido y fácil de mantener).
- Google Apps Script + Google Sheets como base de datos y API. Gmail para avisos y Google Calendar opcional.
- Tipo de cambio en vivo: open.er-api.com (con caché de 12 h). La regla del hostel es 1 USD = 11,50 Bs.
- GitHub Actions + GitHub Pages para revisar y publicar.
