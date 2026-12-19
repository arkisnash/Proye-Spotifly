// [IA] inicio ia/2026-12-17_arkisnash_api-fetch-jwt.md
// Capa de servicios: ÚNICO lugar que accede al backend REST.
// Todas las funciones devuelven una Promesa con { ok, status, data, error, errores }.
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const SESION_KEY = 'bst:sesion';

function obtenerToken() {
  try {
    const sesion = JSON.parse(localStorage.getItem(SESION_KEY) || 'null');
    return sesion?.token || null;
  } catch {
    return null;
  }
}

async function solicitar(ruta, opciones = {}) {
  const { params, body, headers = {}, ...resto } = opciones;
  const url = new URL(`${BASE_URL}${ruta}`, window.location.origin);

  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }

  const cabeceras = { ...headers };
  if (body !== undefined) {
    cabeceras['Content-Type'] = 'application/json';
  }
  const token = obtenerToken();
  if (token) {
    cabeceras.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(url.toString(), {
      ...resto,
      headers: cabeceras,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const payload = await res.json().catch(() => null);

    if (res.status === 401 && !ruta.startsWith('/auth/')) {
      window.dispatchEvent(new CustomEvent('bst:sesion-expirada'));
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: payload?.error || `Error ${res.status} en el servidor`,
        errores: payload?.errores || null,
      };
    }

    const data = payload && typeof payload === 'object' && 'data' in payload
      ? payload.data
      : payload;

    return { ok: true, status: res.status, data, error: null, errores: null };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'No se pudo conectar con el servidor. Verifica que el backend esté encendido.',
      errores: null,
    };
  }
}

function recurso(base) {
  return {
    listar: (filtros = {}) => solicitar(base, { params: filtros }),
    obtener: (id) => solicitar(`${base}/${id}`),
    crear: (datos) => solicitar(base, { method: 'POST', body: datos }),
    actualizar: (id, datos) => solicitar(`${base}/${id}`, { method: 'PUT', body: datos }),
    eliminar: (id) => solicitar(`${base}/${id}`, { method: 'DELETE' }),
  };
}

export const api = {
  canciones: recurso('/canciones'),
  playlists: recurso('/playlists'),
  generos: recurso('/generos'),
  usuarios: recurso('/usuarios'),
  // [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
  comentarios: {
    ...recurso('/comentarios'),
    alternarLike: (id) => solicitar(`/comentarios/${id}/like`, { method: 'POST' }),
  },
  // [IA] fin
  auth: {
    iniciarSesion: ({ correo, clave }) =>
      solicitar('/auth/login', { method: 'POST', body: { correo, clave } }),
    registrar: ({ nombre, correo, clave }) =>
      solicitar('/auth/registro', { method: 'POST', body: { nombre, correo, clave } }),
  },
};
// [IA] fin