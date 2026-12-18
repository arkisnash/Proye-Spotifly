import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Usuario extends Model {
  toJSON() {
    const datos = { ...this.get() };
    delete datos.clave;
    return datos;
  }
}
Usuario.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING, allowNull: false },
    correo: { type: DataTypes.STRING, allowNull: false, unique: true },
    clave: { type: DataTypes.STRING, allowNull: false },
    rol: {
      type: DataTypes.ENUM('usuario', 'admin'),
      allowNull: false,
      defaultValue: 'usuario',
    },
  },
  { sequelize, modelName: 'Usuario', tableName: 'Usuarios' }
);