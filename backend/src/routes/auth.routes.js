// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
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
// [IA] fin