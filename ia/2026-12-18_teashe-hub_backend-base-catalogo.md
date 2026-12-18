- **Fecha:** 2026-12-18
- **Integrante:** teashe-hub
- **Herramienta:** Claude 
- **Rama:** feature/backend-base-catalogo

## Objetivo
Crear una forma para verificar que la base de datos este correctamente implementada 

## Prompt 1
Hola, me ayudas a crear una forma para verificar que la base de datos esta bien imlementada

## Respuesta 1

-backend/src/seed.js
js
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

-Probar
Desde backend/:

bash
npm run sembrar

Deberías ver:

Base sembrada correctamente:
- Géneros:    10
- Usuarios:   5
- Canciones:  15
- Playlists:  6

Qué hace, en orden
Lee los mocks. leerMock() abre cada archivo de public/mocks/ (generos, usuarios, canciones, playlists) y lo convierte en un arreglo de objetos con JSON.parse. También quita el BOM del inicio del archivo si lo trae, porque rompería el parseo. Promise.all los lee los cuatro a la vez.
Recrea las tablas desde cero.
js
await sequelize.sync({ force: true });

Borra todas las tablas y las vuelve a crear según los modelos, incluida la intermedia PlaylistCanciones. Por eso puedes sembrar muchas veces sin duplicar datos, pero también por eso borra todo lo que hubiera en la base.

Inserta en un orden que importa. Primero lo que no depende de nada y después lo que referencia a otros:
Genero primero, porque las canciones apuntan a él con generoId.
Usuario con las claves hasheadas: bcrypt.hash(clave, 10) convierte admin123 en un hash, así la contraseña en texto plano nunca llega a la base. El 10 es el costo del hash.
Cancion, que ya puede referenciar géneros existentes.
Playlist, que referencia usuarios.
Crea las playlists y les asocia canciones. Cada playlist del mock trae un cancionIds que no es una columna, sino una lista de ids. El código lo separa del resto:
js
for (const { cancionIds = [], ...datos } of playlists) {
  const playlist = await Playlist.create(datos);
  await playlist.setCanciones(cancionIds);
}

Playlist.create(datos) guarda la playlist, y setCanciones(cancionIds) llena la tabla intermedia PlaylistCanciones con una fila por cada canción.

Muestra un resumen y cierra. Imprime cuántos registros hay por tabla. En el finally cierra la conexión, haya funcionado o no. Si algo falla, muestra el error y marca el proceso con código de salida 1.

## Qué se incorporó al proyecto
- se incorporo la posibilidad de verificar la correcta conectibilidad de las entidades de la base de datos