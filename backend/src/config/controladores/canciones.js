/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import { Cancion, Genero } from '../modelos/index.js';
import { cancionJSON } from '../utils/serializar.js';
import { limpiarCancion, validarCancion } from '../utils/validacion.js';

// POST /api/canciones → 201 { data: cancion } | 401 | 403 | 422
export async function crear(req, res) {
  const datos = limpiarCancion(req.body ?? {});

  // ¿El género existe? Se consulta antes de validar
  const generoExiste = Number.isInteger(datos.generoId) && (await Genero.count({ where: { id: datos.generoId } })) > 0;
  const errores = validarCancion(datos, generoExiste);
  if (errores) return res.status(422).json({ error: 'Revisa los datos de la canción.', errores });

  // limpiarCancion ya descartó cualquier campo no permitido (por ejemplo un "id" enviado en el cuerpo)
  const cancion = await Cancion.create(datos);
  res.status(201).json({ data: cancionJSON(cancion) });
}
/* [IA] fin */