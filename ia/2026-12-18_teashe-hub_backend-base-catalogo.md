- **Fecha:** 2026-12-18
- **Integrante:** teashe-hub
- **Herramienta:** Claude 
- **Rama:** feature/backend-base-catalogo

## Objetivo
implementar rutas

## Prompt 1
puedes eplicarme que es una ruta y como se implementan

## Respuesta 1
Una ruta es una regla que dice: "cuando llegue una petición con este método y esta URL, ejecuta esta función". Es lo que conecta lo que pide el cliente (el frontend, curl) con el código del servidor.

Las 3 partes de una ruta
js
router.get('/:id', (req, res) => {
  res.json({ data: 'hola' });
});
Método HTTP (get): qué quiere hacer el cliente.
Ruta o URL ('/:id'): a qué recurso apunta.
Handler (la función): qué responde el servidor. Recibe req (la petición) y res (la respuesta).
Métodos HTTP y su uso habitual
Método	Acción	Ejemplo en tu API
GET	Leer	GET /api/canciones
POST	Crear	POST /api/auth/registro
PUT	Reemplazar o editar	PUT /api/canciones/4
DELETE	Borrar	DELETE /api/canciones/4

La misma URL con distinto método es una ruta distinta: GET /api/canciones/4 lee la canción y DELETE /api/canciones/4 la borra.

Qué trae req y qué hace res
Para obtener	Se usa	Ejemplo
Parte variable de la URL	req.params	/canciones/4 → req.params.id es '4'
Parámetros después de ?	req.query	?busqueda=duki → req.query.busqueda
Cuerpo JSON enviado	req.body	{ "correo": "..." } (requiere express.json())
Cabeceras	req.headers	req.headers.authorization
Para responder	Se usa
JSON	res.json({ data })
Código de estado	res.status(201).json(...)
Cómo se implementa, paso a paso

1. Crear un archivo con un Router. Un router agrupa las rutas de un mismo tema:

js
import { Router } from 'express';
const router = Router();

router.get('/', (req, res) => {
  res.json({ data: [] });
});

export default router;

2. Conectarlo en app.js con un prefijo:

js
import generosRoutes from './routes/generos.routes.js';
app.use('/api/generos', generosRoutes);

La URL final suma ambas partes: el prefijo /api/generos más la ruta / da GET /api/generos.

3. Escribir la lógica del handler, normalmente con tres pasos: leer datos de la petición, trabajar con el modelo y responder.

js
router.get('/:id', capturar(async (req, res) => {
  const cancion = await Cancion.findByPk(req.params.id);   // 1 y 2
  if (!cancion) throw new ErrorHttp(404, 'Canción no encontrada');
  res.json({ data: cancion });                             // 3
}));

4. Agregar middlewares si la ruta lo necesita. Se escriben antes del handler y se ejecutan en orden:

js
router.delete('/:id', autenticar, soloAdmin, capturar(async (req, res) => {
  // solo llega aquí si el token es válido y el rol es admin
}));

Cada middleware decide si deja pasar la petición (next()) o la corta con un error.

Orden: importa

Express prueba las rutas de arriba hacia abajo y usa la primera que coincide. Por eso en app.js el manejador de "ruta no encontrada" va después de todas las rutas y el de errores va al final.

Resumen del flujo en tu proyecto
cliente → app.js → router (método + URL) → middlewares → handler → modelo → res.json

Para agregar una ruta nueva basta con una línea con router.<método>('/url', handler), y para sumar un tema nuevo (por ejemplo playlists) un archivo .routes.js más y un app.use(...) en app.js.


## Prompt 2
puedes guiarme la la implementacion a mi proyecto

## Respuesta 2
1. routes/auth.routes.js
js
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Usuario } from '../models/index.js';
import { ErrorHttp, capturar } from '../middlewares/errores.js';

const router = Router();
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function respuestaAuth(usuario) {
  const { id, nombre, correo, rol } = usuario;
  const token = jwt.sign({ id, correo, rol }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
  return { id, nombre, correo, rol, token };
}

// POST /api/auth/registro
router.post(
  '/registro',
  capturar(async (req, res) => {
    const cuerpo = req.body ?? {};
    const nombre = typeof cuerpo.nombre === 'string' ? cuerpo.nombre.trim() : '';
    const correo =
      typeof cuerpo.correo === 'string' ? cuerpo.correo.trim().toLowerCase() : '';
    const clave = typeof cuerpo.clave === 'string' ? cuerpo.clave : '';

    const errores = {};
    if (nombre.length < 2) errores.nombre = 'El nombre debe tener al menos 2 caracteres';
    if (!REGEX_CORREO.test(correo)) errores.correo = 'El correo no es válido';
    if (clave.length < 6) errores.clave = 'La clave debe tener al menos 6 caracteres';
    if (Object.keys(errores).length > 0) {
      throw new ErrorHttp(400, 'Datos inválidos', errores);
    }

    const existente = await Usuario.findOne({ where: { correo } });
    if (existente) throw new ErrorHttp(409, 'El correo ya está registrado');

    const usuario = await Usuario.create({
      nombre,
      correo,
      clave: await bcrypt.hash(clave, 10),
      rol: 'usuario',
    });

    res.status(201).json({ data: respuestaAuth(usuario) });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  capturar(async (req, res) => {
    const cuerpo = req.body ?? {};
    const correo =
      typeof cuerpo.correo === 'string' ? cuerpo.correo.trim().toLowerCase() : '';
    const clave = typeof cuerpo.clave === 'string' ? cuerpo.clave : '';

    const usuario = correo ? await Usuario.findOne({ where: { correo } }) : null;
    const claveCorrecta =
      usuario && clave ? await bcrypt.compare(clave, usuario.clave) : false;

    if (!claveCorrecta) {
      throw new ErrorHttp(401, 'Correo o contraseña incorrectos');
    }

    res.json({ data: respuestaAuth(usuario) });
  })
);

export default router;

2. routes/generos.routes.js
js
import { Router } from 'express';
import { Genero } from '../models/index.js';
import { capturar } from '../middlewares/errores.js';

const router = Router();

// GET /api/generos
router.get(
  '/',
  capturar(async (req, res) => {
    const generos = await Genero.findAll({ order: [['id', 'ASC']] });
    res.json({ data: generos });
  })
);

export default router;

3. routes/canciones.routes.js
js
import { Router } from 'express';
import { Op } from 'sequelize';
import { Cancion, Genero } from '../models/index.js';
import { autenticar } from '../middlewares/autenticar.js';
import { soloAdmin } from '../middlewares/soloAdmin.js';
import { ErrorHttp, capturar } from '../middlewares/errores.js';

const router = Router();
const incluirGenero = { model: Genero };

// Convierte número o texto numérico a número; si no se puede, devuelve NaN
function aNumero(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string' && valor.trim() !== '') return Number(valor);
  return NaN;
}

const estaVacio = (valor) => valor === null || valor === '';

// Valida el cuerpo y devuelve solo los campos permitidos (o lanza 400)
async function prepararDatos(cuerpo = {}) {
  const errores = {};
  const datos = {};

  const titulo = typeof cuerpo.titulo === 'string' ? cuerpo.titulo.trim() : '';
  if (!titulo) errores.titulo = 'El título es obligatorio';
  else datos.titulo = titulo;

  const artista = typeof cuerpo.artista === 'string' ? cuerpo.artista.trim() : '';
  if (!artista) errores.artista = 'El artista es obligatorio';
  else datos.artista = artista;

  const duracion = aNumero(cuerpo.duracion);
  if (!Number.isInteger(duracion) || duracion <= 0) {
    errores.duracion = 'La duración debe ser un entero positivo (segundos)';
  } else datos.duracion = duracion;

  const generoId = aNumero(cuerpo.generoId);
  if (!Number.isInteger(generoId) || generoId <= 0) {
    errores.generoId = 'El género es obligatorio';
  } else if (!(await Genero.findByPk(generoId))) {
    errores.generoId = 'El género no existe';
  } else datos.generoId = generoId;

  // Opcionales: si no vienen se ignoran; null o '' los deja en null
  for (const campo of ['album', 'audioUrl']) {
    if (cuerpo[campo] === undefined) continue;
    if (estaVacio(cuerpo[campo])) datos[campo] = null;
    else if (typeof cuerpo[campo] === 'string') datos[campo] = cuerpo[campo].trim();
    else errores[campo] = `El campo ${campo} debe ser texto`;
  }

  if (cuerpo.anio !== undefined) {
    if (estaVacio(cuerpo.anio)) datos.anio = null;
    else {
      const anio = aNumero(cuerpo.anio);
      const maximo = new Date().getFullYear() + 1;
      if (!Number.isInteger(anio) || anio < 1900 || anio > maximo) {
        errores.anio = `El año debe estar entre 1900 y ${maximo}`;
      } else datos.anio = anio;
    }
  }

  if (Object.keys(errores).length > 0) {
    throw new ErrorHttp(400, 'Datos inválidos', errores);
  }
  return datos;
}

async function buscarOFallar(idTexto) {
  const id = aNumero(idTexto);
  const cancion = Number.isInteger(id)
    ? await Cancion.findByPk(id, { include: incluirGenero })
    : null;
  if (!cancion) throw new ErrorHttp(404, 'Canción no encontrada');
  return cancion;
}

// GET /api/canciones?busqueda=&generoId=
router.get(
  '/',
  capturar(async (req, res) => {
    const { busqueda, generoId } = req.query;
    const where = {};

    if (typeof busqueda === 'string' && busqueda.trim()) {
      const texto = `%${busqueda.trim()}%`;
      where[Op.or] = [
        { titulo: { [Op.like]: texto } },
        { artista: { [Op.like]: texto } },
      ];
    }

    if (generoId !== undefined && generoId !== '') {
      const id = aNumero(generoId);
      if (!Number.isInteger(id)) {
        throw new ErrorHttp(400, 'Parámetro inválido', {
          generoId: 'Debe ser un número entero',
        });
      }
      where.generoId = id;
    }

    const canciones = await Cancion.findAll({
      where,
      include: incluirGenero,
      order: [['id', 'ASC']],
    });
    res.json({ data: canciones });
  })
);

// GET /api/canciones/:id
router.get(
  '/:id',
  capturar(async (req, res) => {
    res.json({ data: await buscarOFallar(req.params.id) });
  })
);

// POST /api/canciones (solo admin)
router.post(
  '/',
  autenticar,
  soloAdmin,
  capturar(async (req, res) => {
    const datos = await prepararDatos(req.body);
    const creada = await Cancion.create(datos);
    await creada.reload({ include: incluirGenero });
    res.status(201).json({ data: creada });
  })
);

// PUT /api/canciones/:id (solo admin)
router.put(
  '/:id',
  autenticar,
  soloAdmin,
  capturar(async (req, res) => {
    const cancion = await buscarOFallar(req.params.id);
    const datos = await prepararDatos(req.body);
    await cancion.update(datos);
    await cancion.reload({ include: incluirGenero });
    res.json({ data: cancion });
  })
);

// DELETE /api/canciones/:id (solo admin)
router.delete(
  '/:id',
  autenticar,
  soloAdmin,
  capturar(async (req, res) => {
    const cancion = await buscarOFallar(req.params.id);
    await cancion.destroy();
    res.json({ data: { id: cancion.id } });
  })
);

export default router;
4. app.js
js
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import generosRoutes from './routes/generos.routes.js';
import cancionesRoutes from './routes/canciones.routes.js';
import { rutaNoEncontrada, manejarErrores } from './middlewares/errores.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/salud', (req, res) => res.json({ data: { estado: 'ok' } }));
app.use('/api/auth', authRoutes);
app.use('/api/generos', generosRoutes);
app.use('/api/canciones', cancionesRoutes);

app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;

5. index.js
js
import 'dotenv/config';
import app from './app.js';
import { sequelize } from './models/index.js';

if (!process.env.JWT_SECRET) {
  throw new Error('Falta JWT_SECRET en backend/.env (copia .env.example)');
}

const PUERTO = process.env.PORT || 3000;

await sequelize.sync(); // crea las tablas si no existen (sin borrar datos)
app.listen(PUERTO, () => {
  console.log(`API escuchando en http://localhost:${PUERTO}`);
});
Probar

Desde backend/, con backend/.env creado (copia de .env.example):

bash
npm run sembrar
npm run dev

Verás API escuchando en http://localhost:3000. Si falta el .env, el servidor se detiene con el mensaje Falta JWT_SECRET. Con el servidor corriendo, en otra terminal:


## Qué se incorporó al proyecto
- se incorporaron las rutas