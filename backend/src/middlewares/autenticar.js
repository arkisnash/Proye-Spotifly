import jwt from 'jsonwebtoken';
import { ErrorHttp } from './errores.js';

export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(new ErrorHttp(401, 'Token requerido'));
  }

  try {
    const { id, correo, rol } = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id, correo, rol };
    next();
  } catch {
    next(new ErrorHttp(401, 'Token inválido o expirado'));
  }
}