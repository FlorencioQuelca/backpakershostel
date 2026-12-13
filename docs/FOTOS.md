# Fotos del sitio

Las fotos publicadas están en `public/assets/img/`, ya optimizadas: reducidas, comprimidas y **sin datos GPS**.
**No subas fotos del celular directo a `public/`.** Primero pásalas por el script.

## Cambiar o agregar fotos

1. Pon las fotos originales en una carpeta, por ejemplo `originales/` (esta carpeta no se sube a GitHub), con estos nombres:

| Nombre original            | Dónde aparece                                  | Resultado                      |
|----------------------------|------------------------------------------------|--------------------------------|
| `logo.png`                 | cabecera y pie                                 | `brand/logo.png`               |
| `og-image.jpg`             | vista previa al compartir (se recorta a 1200×630) | `brand/og-image.jpg`       |
| `hero-entrada.jpg`         | portada (horizontal, idealmente ≥ 1920 px)     | `home/hero-entrada.jpg`        |
| `inicio-jardin.jpg`        | sección "Un lugar sencillo…"                   | `home/inicio-jardin.jpg`       |
| `habitaciones-portada.jpg` | sección Habitaciones                           | `home/habitaciones-portada.jpg`|
| `desayuno-cocina.jpg`      | Desayuno y cocina                              | `home/desayuno-cocina.jpg`     |
| `tours-traslados.jpg`      | Taxi, traslados y tours                        | `home/tours-traslados.jpg`     |
| `room-1.jpg` … `room-8.jpg`, `room-5_5.jpg` | tarjeta de cada habitación    | `rooms/…`                      |
| `galeria-01.jpg` … `galeria-08.jpg` | galería (foto grande + miniatura cuadrada) | `gallery/01.jpg` + `gallery/thumbs/01.jpg` |

2. Ejecuta:

```bash
./scripts/optimize-images.sh originales
./scripts/check.sh
```

Si falta una foto, se omite y la web sigue funcionando: la habitación muestra su número sobre un color.
