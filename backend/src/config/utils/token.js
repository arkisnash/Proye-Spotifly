/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

// El payload se puede LEER sin la clave (jwt.io), pero no modificar: lleva solo id y rol, nada secreto
export function firmarToken(usuario) {
  return jwt.sign({ id: usuario.id, rol: usuario.rol }, config.jwtSecreto, { expiresIn: config.jwtExpira });
}

/** Devuelve el payload ({ id, rol, iat, exp }) o LANZA un error si es inválido o expiró. */
export function verificarToken(token) {
  return jwt.verify(token, config.jwtSecreto);
}
/* [IA] fin */