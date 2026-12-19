# Conexión de capa API con fetch real y token JWT

**Fecha:** 2026-12-17
**Integrante:** Benjamín Ayala (@arkisnash)
**Herramienta y modelo:** Gemini
**Archivos afectados:** src/api/index.js (completo), src/main.js (líneas 20-34)

## Objetivo
Reemplazar los mocks en localStorage de `src/api/index.js` por llamadas HTTP reales (`fetch`) hacia el backend Express/SQLite, adjuntando el token JWT en `Authorization: Bearer` y cerrando sesión automáticamente ante respuestas `401`.

## Conversación (texto completo, sin editar)

### Prompt 1
Necesito tu ayuda, necesito q me ayudes a reemplazar los mocks en localStorage de `src/api/index.js` por llamadas `fetch()` reales hacia `http://localhost:3000/api` (usando `VITE_API_URL`), adjuntando el header `Authorization: Bearer <token>` desde `bst:sesion`, manteniendo el mismo formato `{ ok, status, data, error, errores }` y manejando en `src/main.js` cuando el backend responda `401` por sesión expirada.

### Respuesta 1
Aquí tienes el código completo para `src/api/index.js` y el listener de sesión expirada en `src/main.js`:

```js
// [IA] inicio ia/2026-12-17_arkisnash_api-fetch-jwt.md
// Capa de servicios: ÚNICO lugar que accede al backend REST.
// Todas las funciones devuelven una Promesa con { ok, status, data, error, errores }.
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');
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
  const url = new URL(`${BASE_URL}${ruta}`);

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
  auth: {
    iniciarSesion: ({ correo, clave }) =>
      solicitar('/auth/login', { method: 'POST', body: { correo, clave } }),
    registrar: ({ nombre, correo, clave }) =>
      solicitar('/auth/registro', { method: 'POST', body: { nombre, correo, clave } }),
  },
};
// [IA] fin
```

```js
// [IA] inicio ia/2026-12-17_arkisnash_api-fetch-jwt.md
window.addEventListener('bst:sesion-expirada', () => {
  if (Alpine.store('sesion').usuario) {
    Alpine.store('toast').mostrar('Tu sesión expiró, vuelve a iniciar sesión');
    Alpine.store('sesion').salir();
  }
});
// [IA] fin
```

## Qué se incorporó al proyecto
- Reemplazo de `localStorage` por peticiones `fetch()` reales con envío de `Authorization: Bearer` en `src/api/index.js`.
- Manejo centralizado de errores de red y respuestas HTTP (`400`, `401`, `403`, `404`, `409`, `500`).
- Cierre automático de sesión con notificación toast cuando el servidor devuelve `401` en `src/main.js`.

## Verificación
Se ejecutó `npm run build` sin errores y se verificó en navegador que, con el backend apagado, el login muestra el mensaje de error de conexión sin quedarse bloqueado.