export class ErrorHttp extends Error {
  constructor(status, mensaje, errores) {
    super(mensaje);
    this.status = status;
    this.errores = errores;
  }
}

export const capturar = (funcion) => (req, res, next) =>
  Promise.resolve(funcion(req, res, next)).catch(next);

export function rutaNoEncontrada(req, res, next) {
  next(new ErrorHttp(404, 'Ruta no encontrada'));
}

export function manejarErrores(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let mensaje = 'Error interno del servidor';
  let errores;

  if (err instanceof ErrorHttp) {
    status = err.status;
    mensaje = err.message;
    errores = err.errores;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    mensaje = 'El cuerpo de la petición no es un JSON válido';
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    mensaje = 'El registro ya existe';
  } else {
    console.error(err);
  }

  const cuerpo = { error: mensaje };
  if (errores) cuerpo.errores = errores;
  res.status(status).json(cuerpo);
}