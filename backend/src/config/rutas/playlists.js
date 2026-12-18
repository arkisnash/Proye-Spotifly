import { Router } from 'express';
import * as playlists from '../controladores/playlists.js';
import { autenticar } from '../middlewares/autenticar.js';

export const rutasPlaylists = Router();

rutasPlaylists.post('/', autenticar, playlists.crear);
/* [IA] fin */