/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
// Elige campo por campo qué sale en cada respuesta. Así claveHash nunca se filtra por accidente.
const sinNulos = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null));

export function usuarioPublico(usuario) {
  const { id, nombre, correo, rol } = usuario;
  return { id, nombre, correo, rol };
}

export function cancionJSON(cancion) {
  const { id, titulo, artista, album, anio, generoId, duracion, audioUrl } = cancion;
  return sinNulos({ id, titulo, artista, album, anio, generoId, duracion, audioUrl });
}

// Mismo formato que public/mocks/playlists.json: las canciones van como lista de ids
export function playlistJSON(playlist, cancionIds) {
  const { id, nombre, descripcion, usuarioId } = playlist;
  return { id, nombre, descripcion, usuarioId, cancionIds };
}
/* [IA] fin */