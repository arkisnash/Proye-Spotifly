// [IA] inicio ia/2026-12-18_teashe-hub_backend-base-catalogo.md
import 'dotenv/config';
import app from './app.js';
import { sequelize } from './models/index.js';

if (!process.env.JWT_SECRET) {
  throw new Error('Falta JWT_SECRET en backend/.env (copia .env.example)');
}

const PUERTO = process.env.PORT || 3000;

await sequelize.sync(); // crea las tablas si no existen (sin borrar datos)
app.listen(PUERTO, () => {
  console.log(`API escuchando en http://localhost:${PUERTO}`);
});
// [IA] fin