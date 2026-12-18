# Rutas REST de Playlists con relación N:M

**Fecha:** 2026-12-17
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** backend/src/routes/playlists.js (completo)

## Objetivo
Implementar los endpoints REST de `/api/playlists` gestionando la relación N:M con `Cancion` mediante `setCanciones` y serializando `cancionIds` para mantener compatibilidad directa con las vistas del frontend.

## Conversación (texto completo, sin editar)

### Prompt 1
Necesito crear `backend/src/routes/playlists.js` para nuestro backend Express + Sequelize con CRUD completo (`GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`), manejando la relación `N:M` con `Cancion` mediante `setCanciones`, validando permisos de propietario/admin y devolviendo siempre `cancionIds: [...]` para que funcione con nuestras vistas de Alpine sin modificarlas.

### Respuesta 1
Aquí tienes el código completo para `backend/src/routes/playlists.js`:

```js
// [IA] inicio ia/2026-12-17_arkisnash_playlists-usuarios-rutas.md
import { Router } from 'express';
import { Playlist, Cancion } from '../models/index.js';
import { autenticar } from '../middlewares/auth.js';

const router = Router();

function includeCanciones() {
  const base = { model: Cancion, attributes: ['id'], through: { attributes: [] } };
  return Playlist.associations?.canciones ? [{ ...base, as: 'canciones' }] : [base];
}

function serializarPlaylist(playlist) {
  const obj = playlist.toJSON();
  const lista = obj.canciones || obj.Cancions || [];
  obj.cancionIds = lista.map((c) => c.id);
  delete obj.canciones;
  delete obj.Cancions;
  return obj;
}

async function sincronizarCanciones(playlist, cancionIds) {
  const ids = [...new Set(cancionIds.map(Number).filter(Boolean))];
  if (typeof playlist.setCanciones === 'function') {
    await playlist.setCanciones(ids);
  } else if (typeof playlist.setCancions === 'function') {
    await playlist.setCancions(ids);
  }
}

// GET /api/playlists
router.get('/', async (_req, res, next) => {
  try {
    const playlists = await Playlist.findAll({
      include: includeCanciones(),
      order: [['id', 'ASC']],
    });
    res.json({ data: playlists.map(serializarPlaylist) });
  } catch (err) {
    next(err);
  }
});

// GET /api/playlists/:id
router.get('/:id', async (req, res, next) => {
  try {
    const playlist = await Playlist.findByPk(req.params.id, {
      include: includeCanciones(),
    });
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist no encontrada' });
    }
    res.json({ data: serializarPlaylist(playlist) });
  } catch (err) {
    next(err);
  }
});

// POST /api/playlists (requiere JWT)
router.post('/', autenticar, async (req, res, next) => {
  try {
    const nombre = String(req.body.nombre || '').trim();
    const descripcion = String(req.body.descripcion || '').trim();
    const cancionIds = Array.isArray(req.body.cancionIds) ? req.body.cancionIds : [];

    if (nombre.length < 2) {
      return res.status(400).json({
        error: 'Datos inválidos',
        errores: { nombre: 'El nombre debe tener al menos 2 caracteres.' },
      });
    }

    const nueva = await Playlist.create({
      nombre,
      descripcion: descripcion || 'Playlist personalizada',
      usuarioId: req.usuario.id,
    });

    if (cancionIds.length > 0) {
      await sincronizarCanciones(nueva, cancionIds);
    }

    const completa = await Playlist.findByPk(nueva.id, {
      include: includeCanciones(),
    });

    res.status(201).json({ data: serializarPlaylist(completa) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/playlists/:id (requiere JWT)
router.put('/:id', autenticar, async (req, res, next) => {
  try {
    const playlist = await Playlist.findByPk(req.params.id);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist no encontrada' });
    }

    if (playlist.usuarioId && playlist.usuarioId !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para modificar esta playlist' });
    }

    const cambios = {};
    if (req.body.nombre !== undefined) {
      const nombre = String(req.body.nombre).trim();
      if (nombre.length < 2) {
        return res.status(400).json({
          error: 'Datos inválidos',
          errores: { nombre: 'El nombre debe tener al menos 2 caracteres.' },
        });
      }
      cambios.nombre = nombre;
    }
    if (req.body.descripcion !== undefined) {
      cambios.descripcion = String(req.body.descripcion).trim();
    }

    if (Object.keys(cambios).length > 0) {
      await playlist.update(cambios);
    }

    if (Array.isArray(req.body.cancionIds)) {
      await sincronizarCanciones(playlist, req.body.cancionIds);
    }

    const actualizada = await Playlist.findByPk(playlist.id, {
      include: includeCanciones(),
    });

    res.json({ data: serializarPlaylist(actualizada) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/playlists/:id (requiere JWT)
router.delete('/:id', autenticar, async (req, res, next) => {
  try {
    const playlist = await Playlist.findByPk(req.params.id);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist no encontrada' });
    }

    if (playlist.usuarioId && playlist.usuarioId !== req.usuario.id && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para eliminar esta playlist' });
    }

    await playlist.destroy();
    res.json({ data: null });
  } catch (err) {
    next(err);
  }
});

export default router;
// [IA] fin
```

## Qué se incorporó al proyecto
- CRUD completo de `/api/playlists` con sincronización `N:M` (`setCanciones`), validación de propietario/rol y serialización de `cancionIds` en `backend/src/routes/playlists.js`.

## Verificación
Se revisó sintaxis y compatibilidad de contratos con `src/api/index.js` y los modelos Sequelize definidos para SQLite.