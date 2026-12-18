/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import bcrypt from 'bcryptjs';
import { Usuario } from '../modelos/index.js';
import { firmarToken } from '../utils/token.js';
import { usuarioPublico } from '../utils/serializar.js';
import { limpiarRegistro, validarRegistro } from '../utils/validacion.js';

// Hash de relleno: si el correo no existe igual se hace una comparación bcrypt,
// para que "no existe" no responda más rápido que "clave incorrecta".
const HASH_RELLENO = bcrypt.hashSync('relleno', 10);

// POST /api/auth/registro → 201 { data: { token, usuario } } | 422 | 409
export async function registrar(req, res) {
  // 1. Limpiar y validar → 422
  const datos = limpiarRegistro(req.body ?? {});
  const errores = validarRegistro(datos);
  if (errores) return res.status(422).json({ error: 'Revisa los datos del formulario.', errores });

  // 2. ¿El correo ya existe? → 409 (solo se revisa con datos ya válidos)
  if (await Usuario.count({ where: { correo: datos.correo } })) {
    return res.status(409).json({
      error: 'Ya existe una cuenta con esos datos.',
      errores: { correo: 'Ya existe una cuenta con este correo.' },
    });
  }

  // 3. Guardar el HASH, nunca la contraseña. 10 = "costo" de bcrypt.
  //    El rol NO viene del cuerpo: todo registro nuevo es "usuario".
  const usuario = await Usuario.create({
    nombre: datos.nombre,
    correo: datos.correo,
    claveHash: await bcrypt.hash(datos.clave, 10),
    rol: 'usuario',
  });

  // 4. 201 con el token (queda con la sesión iniciada) y el usuario SIN el hash
  res.status(201).json({ data: { token: firmarToken(usuario), usuario: usuarioPublico(usuario) } });
}

// POST /api/auth/login → 200 { data: { token, usuario } } | 422 | 401
export async function iniciarSesion(req, res) {
  const cuerpo = req.body ?? {};
  const correo = typeof cuerpo.correo === 'string' ? cuerpo.correo.trim().toLowerCase() : '';
  const clave = typeof cuerpo.clave === 'string' ? cuerpo.clave : '';
  if (!correo || !clave) {
    return res.status(422).json({ error: 'Ingresa tu correo y contraseña.' });
  }

  // claveHash viene en la consulta porque el modelo no lo oculta; el serializador evita que salga en la respuesta
  const usuario = await Usuario.findOne({ where: { correo } });
  const coincide = await bcrypt.compare(clave, usuario ? usuario.claveHash : HASH_RELLENO);

  // Mismo mensaje si el correo no existe o si la contraseña es incorrecta:
  // así nadie puede averiguar qué correos están registrados
  if (!usuario || !coincide) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

  res.json({ data: { token: firmarToken(usuario), usuario: usuarioPublico(usuario) } });
}

// POST /api/auth/logout → 204. Un JWT no se guarda en el servidor:
// cerrar sesión es que el frontend borre el token.
export function cerrarSesion(req, res) {
  res.status(204).end();
}

// GET /api/auth/yo → el usuario del token (autenticar ya lo dejó en req.usuario)
export function yo(req, res) {
  res.json({ data: usuarioPublico(req.usuario) });
}
/* [IA] fin */