import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Playlist extends Model {}

Playlist.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING, allowNull: false },
    descripcion: { type: DataTypes.STRING, allowNull: true },
    usuarioId: { type: DataTypes.INTEGER, allowNull: false },
    // [IA] inicio ia/2026-12-18_arkisnash_playlists-privacidad-visibilidad.md
    visibilidad: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'publica',
    },
    // [IA] fin
  },
  { sequelize, modelName: 'Playlist', tableName: 'Playlists' }
);
