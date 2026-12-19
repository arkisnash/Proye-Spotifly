# Sistema de comentarios en canciones estilo YouTube

**Fecha:** 2026-12-19
**Integrante:** TrashcodingUDP
**Herramienta y modelo:** Gemini
**Archivos afectados:** `backend/src/models/Comentario.js`, `backend/src/models/ComentarioLike.js`, `backend/src/models/index.js`, `backend/src/routes/comentarios.routes.js`, `backend/src/app.js`, `src/api/index.js`, `src/vistas/cancion.js`, `src/vistas/cancion.html`, `ia/README.md`

## Objetivo
Implementar un sistema de comentarios persistente en el detalle de cada canción (`#/cancion/:id`) con experiencia similar a YouTube: comentarios principales, respuestas (1 nivel), likes por usuario, ordenamiento (`Más recientes` / `Más populares`), edición y eliminación con confirmación.

## Qué se incorporó al proyecto
- **Backend (`backend/src/`):**
  - Modelos Sequelize `Comentario` (con `comentarioPadreId` y `editado`) y `ComentarioLike` (índice único `(comentarioId, usuarioId)`).
  - Asociaciones en `backend/src/models/index.js` con `Cancion` y `Usuario`.
  - Rutas REST en `/api/comentarios` (`GET ?cancionId=&orden=`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /:id/like`) con validación de longitud (1–1000 caracteres), permisos de autor/admin, un solo nivel de respuestas, borrado explícito de respuestas/likes y sin exponer `correo` ni `clave`.
- **Frontend (`src/`):**
  - `src/api/index.js`: servicio `api.comentarios` con método `alternarLike(id)`.
  - `src/vistas/cancion.js` y `src/vistas/cancion.html`: interfaz estilo YouTube con contador total, ordenamiento, avatares por inicial, fechas relativas, etiqueta `(editado)`, likes con toggle, respuestas colapsables, edición inline y modal de confirmación para eliminar.

## Verificación
- `node --check` exitoso en todos los archivos JS de backend y frontend tocados.
- `npm run build` exitoso (`vite build`, 22 módulos transformados).
- 12 pruebas de integración en base SQLite temporal aislada (`POST` creación/validación/auth, respuestas con 1 nivel máximo, `like`/toggle, `GET` recientes/populares/público sin exponer `correo`/`clave`, `PUT` con `(editado)`, `403` para no autor, `DELETE` en cascada de respuestas/likes y borrado por admin).
- Se activó explícitamente `timestamps: true` en `Comentario` porque `database.js` usa `define: { timestamps: false }`.
- Re-sembrado de `backend/spotifly.sqlite` tras las pruebas.
