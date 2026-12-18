/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
// Cada recurso tiene dos funciones:
//   limpiarX(cuerpo)  → toma SOLO los campos permitidos y los normaliza (nadie puede colar un "rol": "admin")
//   validarX(datos)   → null si todo está bien, o { campo: 'mensaje' } → el controlador responde 422
// Los nombres de campo (titulo, generoId...) son los mismos que usan los formularios del frontend.
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const esTexto = (valor, min, max) => typeof valor === 'string' && valor.length >= min && valor.length <= max;
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const textoOpcional = (valor) => (typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : null);
const resultado = (errores) => (Object.keys(errores).length > 0 ? errores : null);

// ---------- Auth ----------
export function limpiarRegistro(cuerpo) {
  return {
    nombre: texto(cuerpo.nombre),
    correo: texto(cuerpo.correo).toLowerCase(),
    clave: typeof cuerpo.clave === 'string' ? cuerpo.clave : '',
  };
}

export function validarRegistro(datos) {
  const errores = {};
  if (!esTexto(datos.nombre, 2, 80)) errores.nombre = 'El nombre debe tener entre 2 y 80 caracteres.';
  if (!CORREO.test(datos.correo)) errores.correo = 'Ingresa un correo válido.';
  // 72 = límite de bcrypt (ignora lo que sobra)
  if (!esTexto(datos.clave, 6, 72)) errores.clave = 'La contraseña debe tener entre 6 y 72 caracteres.';
  return resultado(errores);
}

// ---------- Canciones ----------
export function limpiarCancion(cuerpo) {
  return {
    titulo: texto(cuerpo.titulo),
    artista: texto(cuerpo.artista),
    album: textoOpcional(cuerpo.album),
    anio: cuerpo.anio === undefined || cuerpo.anio === '' ? null : cuerpo.anio,
    duracion: cuerpo.duracion,
    generoId: cuerpo.generoId,
    audioUrl: textoOpcional(cuerpo.audioUrl),
  };
}

export function validarCancion(datos, generoExiste) {
  const errores = {};
  if (!esTexto(datos.titulo, 1, 120)) errores.titulo = 'El título es obligatorio (máximo 120 caracteres).';
  if (!esTexto(datos.artista, 1, 120)) errores.artista = 'El artista es obligatorio (máximo 120 caracteres).';
  if (datos.album !== null && datos.album.length > 120) errores.album = 'El álbum admite hasta 120 caracteres.';
  if (datos.anio !== null && (!Number.isInteger(datos.anio) || datos.anio < 1900 || datos.anio > 2030))
    errores.anio = 'Ingresa un año válido (1900 - 2030).';
  if (!Number.isInteger(datos.duracion) || datos.duracion < 1)
    errores.duracion = 'La duración debe ser un número entero de segundos, mayor a 0.';
  if (!Number.isInteger(datos.generoId)) errores.generoId = 'Elige un género.';
  else if (!generoExiste) errores.generoId = 'El género elegido no existe.';
  return resultado(errores);
}

// ---------- Playlists ----------
export function limpiarPlaylist(cuerpo) {
  return {
    nombre: texto(cuerpo.nombre),
    descripcion: textoOpcional(cuerpo.descripcion),
    // cancionIds es opcional: una playlist puede crearse vacía
    cancionIds: Array.isArray(cuerpo.cancionIds) ? [...new Set(cuerpo.cancionIds)] : [],
  };
}

export function validarPlaylist(datos, cancionesExisten) {
  const errores = {};
  if (!esTexto(datos.nombre, 1, 80)) errores.nombre = 'El nombre es obligatorio (máximo 80 caracteres).';
  if (datos.descripcion !== null && datos.descripcion.length > 300)
    errores.descripcion = 'La descripción admite hasta 300 caracteres.';
  if (!datos.cancionIds.every(Number.isInteger)) errores.cancionIds = 'La lista de canciones no es válida.';
  else if (!cancionesExisten) errores.cancionIds = 'Alguna de las canciones elegidas no existe.';
  return resultado(errores);
}
/* [IA] fin */