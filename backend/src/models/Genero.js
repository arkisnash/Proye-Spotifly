import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Genero extends Model {}
Genero.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING, allowNull: false },
  },
  { sequelize, modelName: 'Genero', tableName: 'Generos' }
);