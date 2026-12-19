import { sequelize } from '../config/database.js';
import { Usuario } from './Usuario.js';
import { Genero } from './Genero.js';
import { Cancion } from './Cancion.js';
import { Playlist } from './Playlist.js';
// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
import { Comentario } from './Comentario.js';
import { ComentarioLike } from './ComentarioLike.js';
// [IA] fin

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

// [IA] inicio ia/2026-12-19_TrashcodingUDP_comentarios-canciones.md
Cancion.hasMany(Comentario, { foreignKey: 'cancionId', onDelete: 'CASCADE' });
Comentario.belongsTo(Cancion, { foreignKey: 'cancionId' });

Usuario.hasMany(Comentario, { foreignKey: 'usuarioId', onDelete: 'CASCADE' });
Comentario.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'autor' });

Comentario.hasMany(Comentario, {
  foreignKey: 'comentarioPadreId',
  as: 'respuestas',
  onDelete: 'CASCADE',
});
Comentario.belongsTo(Comentario, { foreignKey: 'comentarioPadreId', as: 'padre' });

Comentario.hasMany(ComentarioLike, {
  foreignKey: 'comentarioId',
  as: 'likes',
  onDelete: 'CASCADE',
});
ComentarioLike.belongsTo(Comentario, { foreignKey: 'comentarioId' });

Usuario.hasMany(ComentarioLike, { foreignKey: 'usuarioId', onDelete: 'CASCADE' });
ComentarioLike.belongsTo(Usuario, { foreignKey: 'usuarioId' });
// [IA] fin

export { sequelize, Usuario, Genero, Cancion, Playlist, Comentario, ComentarioLike };