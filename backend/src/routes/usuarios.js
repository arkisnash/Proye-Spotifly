import { Router } from 'express';
import { Usuario } from '../models/index.js';
import { autenticar } from '../middlewares/autenticar.js';

const router = Router();
const ATRIBUTOS_PUBLICOS = ['id', 'nombre', 'correo', 'rol'];

router.get('/', autenticar, async (_req, res, next) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: ATRIBUTOS_PUBLICOS,
      order: [['id', 'ASC']],
    });
    res.json({ data: usuarios });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', autenticar, async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id, {
      attributes: ATRIBUTOS_PUBLICOS,
    });
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ data: usuario });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', autenticar, async (req, res, next) => {
  try {
    const idObjetivo = Number(req.params.id);
    if (req.usuario.id !== idObjetivo && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: 'No tienes permiso para editar este perfil' });
    }

    const usuario = await Usuario.findByPk(idObjetivo);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const cambios = {};
    if (req.body.nombre !== undefined) {
      const nombre = String(req.body.nombre).trim();
      if (nombre.length < 2) {
        return res.status(400).json({
          error: 'Datos inválidos',
          errores: { nombre: 'El nombre debe tener al menos 2 caracteres.' },
        });
      }
      cambios.nombre = nombre;
    }

    if (req.body.rol !== undefined && req.usuario.rol === 'admin') {
      if (['usuario', 'admin'].includes(req.body.rol)) {
        cambios.rol = req.body.rol;
      }
    }

    await usuario.update(cambios);
    const { id, nombre, correo, rol } = usuario;
    res.json({ data: { id, nombre, correo, rol } });
  } catch (err) {
    next(err);
  }
});

export default router;