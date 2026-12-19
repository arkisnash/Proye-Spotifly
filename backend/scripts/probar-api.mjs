const API = process.env.API_URL || 'http://localhost:3000/api';

async function req(ruta, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API}${ruta}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, body: json };
}

function verificar(condicion, mensaje) {
  if (!condicion) throw new Error(`FALLÓ: ${mensaje}`);
  console.log(`OK - ${mensaje}`);
}

async function ejecutarPruebas() {
  const login = await req('/auth/login', {
    method: 'POST',
    body: { correo: 'usuario@bst.cl', clave: 'bst12345' },
  });
  verificar(login.status === 200 && login.body?.data?.token, 'POST /auth/login devuelve 200 y token JWT');
  const { token, id: usuarioId } = login.body.data;

  const canciones = await req('/canciones');
  verificar(canciones.status === 200 && Array.isArray(canciones.body?.data), 'GET /canciones lista el catálogo');

  const generos = await req('/generos');
  verificar(generos.status === 200 && Array.isArray(generos.body?.data), 'GET /generos lista los géneros');

  const sinToken = await req('/playlists', { method: 'POST', body: { nombre: 'Sin permiso' } });
  verificar(sinToken.status === 401, 'POST /playlists sin token rechaza con 401');

  const creada = await req('/playlists', {
    method: 'POST',
    token,
    body: { nombre: 'Test Integración', descripcion: 'Prueba N:M', cancionIds: [1, 2] },
  });
  verificar(creada.status === 201 && creada.body?.data?.cancionIds?.length === 2, 'POST /playlists crea playlist con 2 canciones');
  const playlistId = creada.body.data.id;

  const actualizada = await req(`/playlists/${playlistId}`, {
    method: 'PUT',
    token,
    body: { nombre: 'Test Editado', cancionIds: [1, 2, 3] },
  });
  verificar(actualizada.status === 200 && actualizada.body?.data?.cancionIds?.length === 3, 'PUT /playlists/:id actualiza relación N:M a 3 canciones');

  const eliminada = await req(`/playlists/${playlistId}`, { method: 'DELETE', token });
  verificar(eliminada.status === 200, 'DELETE /playlists/:id elimina la playlist de prueba');

  const perfil = await req(`/usuarios/${usuarioId}`, { token });
  verificar(perfil.status === 200 && perfil.body?.data?.clave === undefined, 'GET /usuarios/:id devuelve perfil sin campo clave');

  console.log('\nTodas las pruebas de integración pasaron correctamente.');
}

ejecutarPruebas().catch((err) => {
  console.error(`\n${err.message}`);
  process.exit(1);
});