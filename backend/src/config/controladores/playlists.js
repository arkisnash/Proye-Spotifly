/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import { Playlist, Cancion } from '../modelos/index.js';
import { playlistJSON } from '../utils/serializar.js';
import { limpiarPlaylist, validarPlaylist } from '../utils/validacion.js';

// POST /api/playlists → 201 { data: playlist } | 401 | 422
export async function crear(req, res) {
  const { cancionIds, ...datos } = limpiarPlaylist(req.body ?? {});

  // ¿Existen todas las canciones? Una sola consulta (no una por canción)
  const cancionesExisten =
    cancionIds.every(Number.isInteger) && (await Cancion.count({ where: { id: cancionIds } })) === cancionIds.length;
  const errores = validarPlaylist({ ...datos, cancionIds }, cancionesExisten);
  if (errores) return res.status(422).json({ error: 'Revisa los datos de la playlist.', errores });

  // La dueña es SIEMPRE la persona del token, nunca un usuarioId enviado en el cuerpo
  const playlist = await Playlist.create({ ...datos, usuarioId: req.usuario.id });
  await playlist.setCanciones(cancionIds);

  res.status(201).json({ data: playlistJSON(playlist, cancionIds) });
}
/* [IA] fin */