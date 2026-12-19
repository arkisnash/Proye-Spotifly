// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import generosRoutes from './routes/generos.routes.js';
import cancionesRoutes from './routes/canciones.routes.js';
// [IA] inicio ia/2026-12-18_arkisnash_integracion-backend-reproductor.md
import playlistsRoutes from './routes/playlists.js';
import usuariosRoutes from './routes/usuarios.js';
// [IA] fin
import { rutaNoEncontrada, manejarErrores } from './middlewares/errores.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/salud', (_req, res) => res.json({ data: { estado: 'ok' } }));
app.use('/api/auth', authRoutes);
app.use('/api/generos', generosRoutes);
app.use('/api/canciones', cancionesRoutes);
// [IA] inicio ia/2026-12-18_arkisnash_integracion-backend-reproductor.md
app.use('/api/playlists', playlistsRoutes);
app.use('/api/usuarios', usuariosRoutes);
// [IA] fin

app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
// [IA] fin
