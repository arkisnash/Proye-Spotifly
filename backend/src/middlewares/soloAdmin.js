import { ErrorHttp } from './errores.js';

export function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== 'admin') {
    return next(new ErrorHttp(403, 'Acceso solo para administradores'));
  }
  next();
}