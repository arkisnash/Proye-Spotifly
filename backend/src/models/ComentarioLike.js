// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class ComentarioLike extends Model {}

ComentarioLike.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    comentarioId: { type: DataTypes.INTEGER, allowNull: false },
    usuarioId: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    sequelize,
    modelName: 'ComentarioLike',
    tableName: 'ComentarioLikes',
    indexes: [{ unique: true, fields: ['comentarioId', 'usuarioId'] }],
  }
);
// [IA] fin
