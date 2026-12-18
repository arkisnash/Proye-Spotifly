# Backend Parte 1: base del proyecto, conexión Sequelize y plan en pasos

- **Fecha:** 2026-12-17
- **Integrante:** teashe-hub
- **Herramienta:** Claude 
- **Rama:** feature/backend-base-catalogo

## Objetivo
Construir la Backend en la carpeta `backend/` con Node.js, Express, Sequelize y SQLite: rama de trabajo, `.gitignore`, `package.json`, `.env.example` y la conexión a la base de datos (`backend/src/config/database.js`).

## Prompt 1
Hola. Te adjunto el ZIP de nuestro proyecto, erquiero de implementar un modelo base de backend para posteriormente conectarlo con la front quiero que trabajemos paso a paso 

## Respuesta 1
Se revisó el ZIP: el `.gitignore` raíz ya ignoraba `node_modules/`, por lo que solo faltaba agregar `.env` y `*.sqlite` del backend. Se entregó:

**`backend/package.json`**
```json
{
  "name": "bst-backend",
  "version": "1.0.0",
  "description": "Backend de Beat Sound Track (Spotifly) - Entrega 3",
  "private": true,
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "sembrar": "node src/seed.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.7",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "sequelize": "^6.37.5",
    "sqlite3": "^5.1.7"
  }
}
```

**`backend/src/config/database.js`**
```js
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const RUTA_BD = path.resolve(__dirname, '../../database.sqlite');

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: RUTA_BD,
  logging: false,
});

## Qué se incorporó al proyecto
- Se incorporo el modelo base para la creacion de la backend
