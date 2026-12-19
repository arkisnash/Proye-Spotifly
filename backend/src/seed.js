// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { sequelize, Usuario, Genero, Cancion, Playlist } from './models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARPETA_MOCKS = path.resolve(__dirname, '../../public/mocks');

async function leerMock(nombre) {
  const texto = await fs.readFile(path.join(CARPETA_MOCKS, nombre), 'utf-8');
  return JSON.parse(texto.replace(/^\uFEFF/, '')); // quita BOM si lo hubiera
}

async function sembrar() {
  const [generos, usuarios, canciones, playlists] = await Promise.all([
    leerMock('generos.json'),
    leerMock('usuarios.json'),
    leerMock('canciones.json'),
    leerMock('playlists.json'),
  ]);

  // Recrea todas las tablas desde cero
  await sequelize.sync({ force: true });

  await Genero.bulkCreate(generos);

  const usuariosConHash = await Promise.all(
    usuarios.map(async (u) => ({ ...u, clave: await bcrypt.hash(u.clave, 10) }))
  );
  await Usuario.bulkCreate(usuariosConHash);

  await Cancion.bulkCreate(canciones);

  for (const { cancionIds = [], ...datos } of playlists) {
    const playlist = await Playlist.create(datos);
    await playlist.setCanciones(cancionIds);
  }

  console.log('Base sembrada correctamente:');
  console.log(`- Géneros:    ${await Genero.count()}`);
  console.log(`- Usuarios:   ${await Usuario.count()}`);
  console.log(`- Canciones:  ${await Cancion.count()}`);
  console.log(`- Playlists:  ${await Playlist.count()}`);
}

try {
  await sembrar();
} catch (error) {
  console.error('Error al sembrar la base:', error);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
// [IA] fin