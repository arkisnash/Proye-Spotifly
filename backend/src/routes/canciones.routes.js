// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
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
  // [IA] inicio ia/2026-12-18_arkisnash_integracion-backend-reproductor.md
  for (const campo of ['album', 'audioUrl', 'videoUrl', 'portada']) {
  // [IA] fin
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

  // [IA] inicio ia/2026-12-18_arkisnash_integracion-backend-reproductor.md
  for (const campo of ['inicioAudio', 'finAudio']) {
    if (cuerpo[campo] === undefined) continue;
    if (estaVacio(cuerpo[campo])) datos[campo] = null;
    else {
      const seg = aNumero(cuerpo[campo]);
      if (!Number.isInteger(seg) || seg < 0) errores[campo] = `El campo ${campo} debe ser un entero >= 0`;
      else datos[campo] = seg;
    }
  }
  // [IA] fin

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
// [IA] fin