import { sequelize } from '../config/database.js';
import { Usuario } from './Usuario.js';
import { Genero } from './Genero.js';
import { Cancion } from './Cancion.js';
import { Playlist } from './Playlist.js';

Genero.hasMany(Cancion, { foreignKey: 'generoId' });
Cancion.belongsTo(Genero, { foreignKey: 'generoId' });

Usuario.hasMany(Playlist, { foreignKey: 'usuarioId' });
Playlist.belongsTo(Usuario, { foreignKey: 'usuarioId' });

Playlist.belongsToMany(Cancion, {
  through: 'PlaylistCanciones',
  as: 'canciones',
  foreignKey: 'playlistId',
  otherKey: 'cancionId',
});
Cancion.belongsToMany(Playlist, {
  through: 'PlaylistCanciones',
  as: 'playlists',
  foreignKey: 'cancionId',
  otherKey: 'playlistId',
});

export { sequelize, Usuario, Genero, Cancion, Playlist };