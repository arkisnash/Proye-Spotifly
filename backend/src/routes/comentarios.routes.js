// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
import { Router } from 'express';
import { Op } from 'sequelize';
import jwt from 'jsonwebtoken';
import { Cancion, Usuario, Comentario, ComentarioLike } from '../models/index.js';
import { autenticar } from '../middlewares/autenticar.js';
import { ErrorHttp, capturar } from '../middlewares/errores.js';

const router = Router();
const MAX_CARACTERES = 1000;

function aEnteroPositivo(valor) {
  if (typeof valor === 'number') return Number.isInteger(valor) && valor > 0 ? valor : NaN;
  if (typeof valor === 'string' && valor.trim() !== '') {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0 ? n : NaN;
  }
  return NaN;
}

function obtenerUsuarioOpcional(req) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return null;
  try {
    const { id, correo, rol } = jwt.verify(token, process.env.JWT_SECRET);
    return { id, correo, rol };
  } catch {
    return null;
  }
}

function validarTexto(valor) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  if (!texto) {
    throw new ErrorHttp(400, 'Datos inválidos', {
      texto: 'El comentario no puede estar vacío.',
    });
  }
  if (texto.length > MAX_CARACTERES) {
    throw new ErrorHttp(400, 'Datos inválidos', {
      texto: `El comentario no puede superar los ${MAX_CARACTERES} caracteres.`,
    });
  }
  return texto;
}

function serializarComentario(comentario, usuarioActualId, incluirRespuestas = false) {
  const obj = comentario.toJSON();
  const likes = obj.likes || [];
  const base = {
    id: obj.id,
    texto: obj.texto,
    cancionId: obj.cancionId,
    usuarioId: obj.usuarioId,
    comentarioPadreId: obj.comentarioPadreId,
    editado: Boolean(obj.editado),
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    autor: obj.autor
      ? { id: obj.autor.id, nombre: obj.autor.nombre, rol: obj.autor.rol }
      : { id: obj.usuarioId, nombre: 'Usuario', rol: 'usuario' },
    cantidadLikes: likes.length,
    meGusta: Boolean(usuarioActualId && likes.some((l) => l.usuarioId === usuarioActualId)),
  };

  if (incluirRespuestas) {
    const respuestas = (obj.respuestas || [])
      .map((r) => serializarComentario({ toJSON: () => r }, usuarioActualId, false))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    base.respuestas = respuestas;
  }

  return base;
}

const includesComentario = () => [
  { model: Usuario, as: 'autor', attributes: ['id', 'nombre', 'rol'] },
  { model: ComentarioLike, as: 'likes', attributes: ['usuarioId'] },
];

const includesComentarioConRespuestas = () => [
  ...includesComentario(),
  {
    model: Comentario,
    as: 'respuestas',
    include: includesComentario(),
  },
];

// GET /api/comentarios?cancionId=&orden=recientes|populares
router.get(
  '/',
  capturar(async (req, res) => {
    const cancionId = aEnteroPositivo(req.query.cancionId);
    if (!Number.isInteger(cancionId)) {
      throw new ErrorHttp(400, 'Parámetro inválido', {
        cancionId: 'Debe indicar un cancionId entero positivo.',
      });
    }

    const cancion = await Cancion.findByPk(cancionId, { attributes: ['id'] });
    if (!cancion) throw new ErrorHttp(404, 'Canción no encontrada');

    const usuario = obtenerUsuarioOpcional(req);
    const orden = req.query.orden === 'populares' ? 'populares' : 'recientes';

    const lista = await Comentario.findAll({
      where: { cancionId, comentarioPadreId: null },
      include: includesComentarioConRespuestas(),
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
    });

    const serializados = lista.map((c) => serializarComentario(c, usuario?.id || null, true));

    if (orden === 'populares') {
      serializados.sort(
        (a, b) => b.cantidadLikes - a.cantidadLikes || new Date(b.createdAt) - new Date(a.createdAt)
      );
    }

    res.json({ data: serializados });
  })
);

// POST /api/comentarios (requiere JWT)
router.post(
  '/',
  autenticar,
  capturar(async (req, res) => {
    const cancionId = aEnteroPositivo(req.body.cancionId);
    if (!Number.isInteger(cancionId)) {
      throw new ErrorHttp(400, 'Datos inválidos', {
        cancionId: 'Debe indicar una canción válida.',
      });
    }

    const cancion = await Cancion.findByPk(cancionId, { attributes: ['id'] });
    if (!cancion) throw new ErrorHttp(404, 'Canción no encontrada');

    const texto = validarTexto(req.body.texto);

    let comentarioPadreId = null;
    if (req.body.comentarioPadreId !== undefined && req.body.comentarioPadreId !== null && req.body.comentarioPadreId !== '') {
      const padreId = aEnteroPositivo(req.body.comentarioPadreId);
      if (!Number.isInteger(padreId)) {
        throw new ErrorHttp(400, 'Datos inválidos', {
          comentarioPadreId: 'El comentario padre no es válido.',
        });
      }
      const padre = await Comentario.findByPk(padreId);
      if (!padre || padre.cancionId !== cancionId) {
        throw new ErrorHttp(404, 'Comentario padre no encontrado en esta canción');
      }
      // Estilo YouTube: un solo nivel de respuestas
      comentarioPadreId = padre.comentarioPadreId || padre.id;
    }

    const creado = await Comentario.create({
      texto,
      cancionId,
      usuarioId: req.usuario.id,
      comentarioPadreId,
      editado: false,
    });

    const completo = await Comentario.findByPk(creado.id, {
      include: comentarioPadreId ? includesComentario() : includesComentarioConRespuestas(),
    });

    res.status(201).json({
      data: serializarComentario(completo, req.usuario.id, !comentarioPadreId),
    });
  })
);

// PUT /api/comentarios/:id (solo autor o admin)
router.put(
  '/:id',
  autenticar,
  capturar(async (req, res) => {
    const id = aEnteroPositivo(req.params.id);
    if (!Number.isInteger(id)) throw new ErrorHttp(404, 'Comentario no encontrado');

    const comentario = await Comentario.findByPk(id);
    if (!comentario) throw new ErrorHttp(404, 'Comentario no encontrado');

    if (comentario.usuarioId !== req.usuario.id && req.usuario.rol !== 'admin') {
      throw new ErrorHttp(403, 'No tienes permiso para editar este comentario');
    }

    const texto = validarTexto(req.body.texto);
    await comentario.update({ texto, editado: true });

    const actualizado = await Comentario.findByPk(comentario.id, {
      include: comentario.comentarioPadreId ? includesComentario() : includesComentarioConRespuestas(),
    });

    res.json({
      data: serializarComentario(actualizado, req.usuario.id, !comentario.comentarioPadreId),
    });
  })
);

// DELETE /api/comentarios/:id (solo autor o admin)
router.delete(
  '/:id',
  autenticar,
  capturar(async (req, res) => {
    const id = aEnteroPositivo(req.params.id);
    if (!Number.isInteger(id)) throw new ErrorHttp(404, 'Comentario no encontrado');

    const comentario = await Comentario.findByPk(id);
    if (!comentario) throw new ErrorHttp(404, 'Comentario no encontrado');

    if (comentario.usuarioId !== req.usuario.id && req.usuario.rol !== 'admin') {
      throw new ErrorHttp(403, 'No tienes permiso para eliminar este comentario');
    }

    // Borrado explícito de respuestas y likes para no depender de PRAGMA foreign_keys en SQLite
    const respuestas = await Comentario.findAll({
      where: { comentarioPadreId: comentario.id },
      attributes: ['id'],
    });
    const idsABorrar = [comentario.id, ...respuestas.map((r) => r.id)];

    await ComentarioLike.destroy({ where: { comentarioId: { [Op.in]: idsABorrar } } });
    if (respuestas.length > 0) {
      await Comentario.destroy({ where: { comentarioPadreId: comentario.id } });
    }
    await comentario.destroy();

    res.json({ data: { id: comentario.id } });
  })
);

// POST /api/comentarios/:id/like (toggle like, requiere JWT)
router.post(
  '/:id/like',
  autenticar,
  capturar(async (req, res) => {
    const id = aEnteroPositivo(req.params.id);
    if (!Number.isInteger(id)) throw new ErrorHttp(404, 'Comentario no encontrado');

    const comentario = await Comentario.findByPk(id, { attributes: ['id'] });
    if (!comentario) throw new ErrorHttp(404, 'Comentario no encontrado');

    const existente = await ComentarioLike.findOne({
      where: { comentarioId: id, usuarioId: req.usuario.id },
    });

    let meGusta;
    if (existente) {
      await existente.destroy();
      meGusta = false;
    } else {
      await ComentarioLike.create({ comentarioId: id, usuarioId: req.usuario.id });
      meGusta = true;
    }

    const cantidadLikes = await ComentarioLike.count({ where: { comentarioId: id } });
    res.json({ data: { id, cantidadLikes, meGusta } });
  })
);

export default router;
// [IA] fin
