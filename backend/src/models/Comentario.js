// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Comentario extends Model {}

Comentario.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    texto: { type: DataTypes.TEXT, allowNull: false },
    cancionId: { type: DataTypes.INTEGER, allowNull: false },
    usuarioId: { type: DataTypes.INTEGER, allowNull: false },
    comentarioPadreId: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null },
    editado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { sequelize, modelName: 'Comentario', tableName: 'Comentarios', timestamps: true }
);
// [IA] fin
