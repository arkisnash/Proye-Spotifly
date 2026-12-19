// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
import { Router } from 'express';
import { Genero } from '../models/index.js';
import { capturar } from '../middlewares/errores.js';

const router = Router();

// GET /api/generos
router.get(
  '/',
  capturar(async (req, res) => {
    const generos = await Genero.findAll({ order: [['id', 'ASC']] });
    res.json({ data: generos });
  })
);

export default router;
// [IA] fin