/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import { Usuario } from '../modelos/index.js';
import { verificarToken } from '../utils/token.js';

/** "Bearer abc.def.ghi" → "abc.def.ghi" (o null) */
function leerToken(req) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  return tipo === 'Bearer' && token ? token : null;
}

async function usuarioDelToken(token) {
  try {
    const { id } = verificarToken(token);
    // Se busca en la base porque la cuenta pudo dejar de existir (ej.: después de volver a sembrar)
    return await Usuario.findByPk(id);
  } catch {
    return null; // firma inválida, token alterado o expirado
  }
}

// Rutas privadas: sin sesión válida responde 401
export async function autenticar(req, res, next) {
  const token = leerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Debes iniciar sesión para continuar.' });
  }
  const usuario = await usuarioDelToken(token);
  if (!usuario) {
    return res.status(401).json({ error: 'Tu sesión expiró. Inicia sesión nuevamente.' });
  }
  req.usuario = usuario; // ← el controlador sabe quién hace la petición
  next();
}

// Rutas públicas que cambian un poco si hay sesión: nunca responde 401
export async function autenticarOpcional(req, res, next) {
  const token = leerToken(req);
  req.usuario = token ? await usuarioDelToken(token) : null;
  next();
}
/* [IA] fin */