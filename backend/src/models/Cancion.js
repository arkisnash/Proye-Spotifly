import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Cancion extends Model {}

Cancion.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    titulo: { type: DataTypes.STRING, allowNull: false },
    artista: { type: DataTypes.STRING, allowNull: false },
    album: { type: DataTypes.STRING, allowNull: true },
    anio: { type: DataTypes.INTEGER, allowNull: true },
    duracion: { type: DataTypes.INTEGER, allowNull: false },
    audioUrl: { type: DataTypes.STRING, allowNull: true },
    generoId: { type: DataTypes.INTEGER, allowNull: false }, 
  },
  { sequelize, modelName: 'Cancion', tableName: 'Canciones' }
);