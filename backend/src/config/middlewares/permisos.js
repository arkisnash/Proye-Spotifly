/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
// Va DESPUÉS de autenticar (necesita req.usuario). Sin el rol pedido responde 403:
// sé quién eres, pero no puedes. Uso: router.post('/', autenticar, soloRol('admin'), controlador)
export function soloRol(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para realizar esta acción.' });
    }
    next();
  };
}
/* [IA] fin */