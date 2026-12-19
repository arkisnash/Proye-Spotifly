# Privacidad y visibilidad de playlists personales (pública, privada y no listada)

**Fecha:** 2026-12-18
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** `backend/src/models/Playlist.js`, `backend/src/routes/playlists.js`, `src/vistas/biblioteca.html`, `src/vistas/playlist.html`

## Objetivo
Hacer que las playlists creadas sean personales por cuenta de usuario y soporten tres niveles de visibilidad: **privada** (solo el creador o admin), **pública** (visible en listados para todas las cuentas) y **no listada** (oculta de los listados ajenos pero accesible directamente mediante su enlace `#/playlist/:id`).

## Conversación (texto completo, sin editar)

### Prompt 1
ultimo, las playlist q uno crea sean personales tipo de cada cuenta, q puedan ser privadas, publicas o no listadas(acceso si tienen el link) eso pongamoslo como ia tipo si hay q modificar archivo o algo registralo y en el readme y todo como ia

### Respuesta 1
Se incorporó el campo `visibilidad` (`'publica'`, `'privada'`, `'no_listada'`) en `Playlist.js`, control de acceso y filtrado por cuenta en `backend/src/routes/playlists.js`, y controles de visibilidad, separación entre *Mis playlists* y *Playlists públicas*, permisos de edición solo para el propietario y botón para copiar enlace en `src/vistas/biblioteca.html` y `src/vistas/playlist.html`.

## Qué se incorporó al proyecto
- Campo `visibilidad` en `backend/src/models/Playlist.js` con valor por defecto `'publica'` para las playlists iniciales del seed.
- Autenticación opcional en `GET /api/playlists` y `GET /api/playlists/:id` para mostrar solo playlists propias + públicas en el listado, bloquear con HTTP `403` playlists privadas de otros usuarios y permitir acceso por enlace a playlists `no_listada`.
- Validación de `visibilidad` en `POST /api/playlists` (por defecto `'privada'` al crear desde una cuenta) y `PUT /api/playlists/:id`.
- Selector de visibilidad al crear/editar playlists, separación de *Mis playlists* y *Playlists públicas*, ocultamiento de controles de edición para visitantes y botón **Copiar enlace** en `src/vistas/biblioteca.html` y `src/vistas/playlist.html`.

## Verificación
Se ejecutó `(cd backend && npm run sembrar)`, pruebas automatizadas con dos cuentas distintas verificando acceso `200`/`403` para los tres modos (`privada`, `no_listada`, `publica`) y `npm run build` sin errores.
