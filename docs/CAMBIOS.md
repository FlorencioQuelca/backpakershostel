# Cambios de web5 (respecto a "oruro-backpackers-web 5", diciembre 2026)

## Errores corregidos

| # | Problema | Efecto en la web publicada | Solución |
|---|----------|----------------------------|----------|
| 1 | `reservar.html` tenía la URL de Apps Script **vacía** | Las reservas intentaban usar `send.php`, que no funciona en GitHub Pages: **ninguna reserva llegaba** y no se veía la disponibilidad real | Una sola configuración (`config.js`) para las dos páginas |
| 2 | La implementación de Apps Script **pide iniciar sesión de Google** | Tampoco funcionaba el formulario de contacto | Instrucciones en `docs/RESERVAS.md` (acceso: "Cualquier persona"). **Requiere tu acción** |
| 3 | El script aceptaba **cantidades negativas** | Una reserva con -5 camas "liberaba" cupo y permitía sobrevender | Validación: cantidad entera entre 1 y el cupo |
| 4 | El script aceptaba la **misma habitación repetida** en una reserva | Se podía reservar dos veces una habitación individual | Se rechazan ids repetidos |
| 5 | Aceptaba **fechas pasadas**, correos inválidos y estancias de cualquier largo | Filas basura en la hoja | Validación de fechas (máx. 60 noches) y correo |
| 6 | Un nombre que empieza con `=` se ejecutaba como **fórmula** en la hoja | Riesgo de seguridad (inyección de fórmulas) | Se guarda como texto |
| 7 | Volver a ejecutar `setup()` **borraba la hoja Habitaciones** (precios) | Pérdida de datos | `setup()` ya no borra nada |
| 8 | El "hoy" se calculaba en hora UTC | Después de las 20:00 en Bolivia no se podía reservar para esa misma noche | Fecha local |
| 9 | Si fallaba el correo al huésped, la reserva daba error aunque ya estaba guardada | El huésped reintentaba y se duplicaba | El aviso al huésped ya no bloquea la reserva |
| 10 | La imagen para compartir tenía ruta relativa y formato vertical 3000×4000 | WhatsApp/Facebook no mostraban la vista previa | URL completa y recorte 1200×630 |
| 11 | El formulario de contacto permitía una salida anterior a la llegada | Consultas con fechas imposibles | Validación en el navegador |
| 12 | `main.yml` vacío y otros 4 flujos de GitHub Actions sobrantes | Un error en cada cambio subido | Un solo flujo: `deploy.yml` (revisar + publicar) |

## Mejoras

- **Fotos: de 25 MB a 4,4 MB.** Se redujeron al tamaño que se usa, se comprimieron y se les quitaron los metadatos (4 tenían **GPS**). La galería carga miniaturas y abre la foto grande al hacer clic.
- **Código ordenado:** CSS y JS en archivos separados, sin duplicar. Los textos en un solo archivo (`i18n.js`) y la configuración en otro (`config.js`).
- **Reservas:** aviso "Cargando disponibilidad…", aviso si la disponibilidad en vivo no carga y actualización automática si alguien toma el cupo antes.
- **Correos al huésped en inglés** cuando reserva en otro idioma (antes, siempre en español).
- **SEO:** descripción en ambas páginas, `canonical`, datos estructurados de *Hostel* para Google, `sitemap.xml`, `robots.txt` y página 404.
- **Accesibilidad:** textos alternativos en las fotos, enlace "saltar al contenido" y menú móvil con `aria-controls`.
- **Seguridad:** todo dato que viene de la hoja o del usuario se escapa antes de mostrarse en la página.
- **Revisión automática** (`scripts/check.sh`) en cada Pull Request: enlaces rotos, sintaxis JS, traducciones completas y peso de las fotos.
- Se eliminaron `send.php` (no funciona en GitHub Pages) y `galeria-09.jpg` (era una copia de la 08 y no se usaba).

---

## Sugerencias pendientes de tu aprobación (no aplicadas)

1. **⚠️ Precios del Carnaval 2027.** El motor de reservas cobra la tarifa normal en cualquier fecha. Alguien puede reservar el **6 de febrero de 2027** (Carnaval) a Bs 70.
   Opciones: (a) bloquear esas fechas en la web y derivar a WhatsApp, o (b) agregar una columna de precio de temporada en la hoja.
2. **Precios distintos entre el tarifario y la hoja.** El tarifario dice "cama en habitación privada Bs 100" y "familiar Bs 200 / 260", pero las reservas usan: individual (hab. 6) Bs 90, hab. 7 Bs 90/150, familiar 5.5 Bs 400 y hab. 1 Bs 150/280. ¿Cuál es el correcto?
3. **Foto de portada de baja resolución** (1438×1080). Se ve borrosa en pantallas grandes. Conviene una foto horizontal de ≥ 1920 px.
4. **Imagen para compartir con el logo** (1200×630), más llamativa que la foto actual.
5. **Enlaces vacíos** en `config.js`: Facebook, Instagram, Booking.com, Hostelworld, horario de desayuno y check-out.
6. **Google Search Console:** dar de alta el dominio y enviar `sitemap.xml`.
7. **Estadísticas de visitas** (por ejemplo, GoatCounter, gratis y sin cookies), para saber de qué países llegan y cuántos reservan.
8. **Renombrar el repositorio** `backpakershostel` → `backpackers-hostel-oruro` (el nombre actual tiene un error de tipeo; GitHub redirige los enlaces viejos).
