/* [IA] inicio ia/2026-12-18_TrashcodingUDP-hito2.md */
import { Router } from 'express';
import { rutasAuth } from './auth.js';
import { rutasCanciones } from './canciones.js';
import { rutasPlaylists } from './playlists.js';

export const rutas = Router();

rutas.use('/auth', rutasAuth);
rutas.use('/canciones', rutasCanciones);
rutas.use('/playlists', rutasPlaylists);
/* [IA] fin */