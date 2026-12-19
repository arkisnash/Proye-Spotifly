// [IA] inicio ia/2026-12-17_arkisnash_playlists-usuarios-rutas.md
import { Router } from 'express';
// [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
import { Op } from 'sequelize';
import jwt from 'jsonwebtoken';
// [IA] fin
import { Playlist, Cancion } from '../models/index.js';
import { autenticar } from '../middlewares/autenticar.js';

const router = Router();

// [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
const VISIBILIDADES_VALIDAS = ['publica', 'privada', 'no_listada'];

function obtenerUsuarioOpcional(req) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return null;
  try {
    const { id, correo, rol } = jwt.verify(token, process.env.JWT_SECRET);
    return { id, correo, rol };
  } catch {
    return null;
  }
}
// [IA] fin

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
router.get('/', async (req, res, next) => {
  try {
    // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
    const usuario = obtenerUsuarioOpcional(req);
    const where = usuario
      ? { [Op.or]: [{ visibilidad: 'publica' }, { usuarioId: usuario.id }] }
      : { visibilidad: 'publica' };
    // [IA] fin

    const playlists = await Playlist.findAll({
      where,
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

    // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
    if (playlist.visibilidad === 'privada') {
      const usuario = obtenerUsuarioOpcional(req);
      const autorizado = usuario && (usuario.id === playlist.usuarioId || usuario.rol === 'admin');
      if (!autorizado) {
        return res.status(403).json({ error: 'Esta playlist es privada. Solo su creador puede verla.' });
      }
    }
    // [IA] fin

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
    // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
    const visibilidad = req.body.visibilidad === undefined ? 'privada' : String(req.body.visibilidad).trim();
    if (!VISIBILIDADES_VALIDAS.includes(visibilidad)) {
      return res.status(400).json({
        error: 'Datos inválidos',
        errores: { visibilidad: 'La visibilidad debe ser publica, privada o no_listada.' },
      });
    }
    // [IA] fin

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
      // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
      visibilidad,
      // [IA] fin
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
    // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
    if (req.body.visibilidad !== undefined) {
      const visibilidad = String(req.body.visibilidad).trim();
      if (!VISIBILIDADES_VALIDAS.includes(visibilidad)) {
        return res.status(400).json({
          error: 'Datos inválidos',
          errores: { visibilidad: 'La visibilidad debe ser publica, privada o no_listada.' },
        });
      }
      cambios.visibilidad = visibilidad;
    }
    // [IA] fin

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
