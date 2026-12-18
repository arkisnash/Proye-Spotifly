/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import { Router } from 'express';
import * as canciones from '../controladores/canciones.js';
import { autenticar } from '../middlewares/autenticar.js';
import { soloRol } from '../middlewares/permisos.js';

export const rutasCanciones = Router();

// Lectura: "POST / → autenticar (401) → soloRol (403) → canciones.crear"
// El catálogo lo administra el rol admin (el panel #/admin del frontend)
rutasCanciones.post('/', autenticar, soloRol('admin'), canciones.crear);
/* [IA] fin */