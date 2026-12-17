import { sequelize } from "./conexion.js"
import { Coleccion } from "./modelos/Coleccion.js"
import { ColeccionPublicacion } from "./modelos/ColeccionPublicacion.js"
import { Comentario } from "./modelos/Comentario.js"
import { Compra } from "./modelos/Compra.js"
import { Denuncia_comentario } from "./modelos/Denuncia_comentario.js"
import { Denuncia_imagen } from "./modelos/Denuncia_imagen.js"
import { Denuncia_usuario } from "./modelos/Denuncia_usuario.js"
import { Etiqueta } from "./modelos/Etiqueta.js"
import { Favoritos } from "./modelos/Favoritos.js"
import { Imagen } from "./modelos/Imagen.js"
import { Mensaje } from "./modelos/Mensaje.js"
import { Notificacion } from "./modelos/Notificacion.js"
import { Publicacion } from "./modelos/Publicacion.js"
import { Seguidor } from "./modelos/Seguidor.js"
import { Usuario } from "./modelos/Usuario.js"
import { Validador } from "./modelos/valida.js"
import { Valoracion } from "./modelos/Valoracion.js"
import { PublicacionEtiqueta } from "./modelos/PublicacionEtiqueta.js"

async function RelacionarTablas() {
  try {
    // usuario
    Usuario.hasMany(Publicacion, { foreignKey: "usuario_id", as: "publicaciones" });
    Publicacion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "creador" });

    // a quien sigue
    Usuario.belongsToMany(Usuario, { 
      through: Seguidor, // throught es la tabla intermedia ej Seguidoradd
      as: "seguidos",      
      foreignKey: "seguidor_id", 
      otherKey: "seguido_id" 
    });

    // quien sigue
    Usuario.belongsToMany(Usuario, { 
      through: Seguidor, 
      as: "seguidores",      
      foreignKey: "seguido_id", 
      otherKey: "seguidor_id" 
    });

    // Colecciones y Denuncias de Usuario
    Usuario.hasMany(Coleccion, { foreignKey: "usuario_id" });
    Coleccion.belongsTo(Usuario, { foreignKey: "usuario_id" });

    Usuario.hasMany(Denuncia_usuario, { foreignKey: "denunciante_id", as: "denunciasRealizadas" });
    Denuncia_usuario.belongsTo(Usuario, { foreignKey: "denunciante_id", as: "denunciante" });
    Usuario.hasMany(Denuncia_usuario, { foreignKey: "user_id", as: "denunciasRecibidas" });
    Denuncia_usuario.belongsTo(Usuario, { foreignKey: "user_id", as: "denunciado" });
   
    // Favoritos
    //--- acceder desde una instancia ej usuario.getFavoritos(),usuario.addFavorito(publicacion) ---
    Usuario.belongsToMany(Publicacion, {
    through: Favoritos,
    as: "Favoritos",
    foreignKey: "usuario_id",
    otherKey: "publicacion_id"
    });
    Publicacion.belongsToMany(Usuario, {
    through: Favoritos,
    as: "Favoritos",
    foreignKey: "publicacion_id",
    otherKey: "usuario_id"
    });

    // query con sequelize ej count, where, etc
    Favoritos.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });
    Favoritos.belongsTo(Usuario, { foreignKey: "usuario_id", as: "usuario" });
    
    // COMPRAS
    Usuario.belongsToMany(Publicacion, { through: Compra, as: "Compras", foreignKey: "user_id", otherKey: "post_id" });
    Publicacion.belongsToMany(Usuario, { through: Compra, as: "Compradores", foreignKey: "post_id", otherKey: "user_id" });
    Compra.belongsTo(Publicacion, { foreignKey: "post_id", as: "publicacion" });
    Compra.belongsTo(Usuario, { foreignKey: "user_id", as: "comprador" });

    // Colecciones y publicaciones
    Coleccion.belongsToMany(Publicacion, {
      through: ColeccionPublicacion,
      as: "publicaciones",
      foreignKey: "coleccion_id",
      otherKey: "publicacion_id",
    });
    Publicacion.belongsToMany(Coleccion, {
      through: ColeccionPublicacion,
      as: "colecciones",
      foreignKey: "publicacion_id",
      otherKey: "coleccion_id",
    });

    // Publicacion y imagen
    Publicacion.hasMany(Imagen, { as: "imagenes", foreignKey: "post_id" });
    Imagen.belongsTo(Publicacion, { foreignKey: "post_id", as: "publicacion" });

    // Denuncias de imágenes
    Imagen.hasMany(Denuncia_imagen, { foreignKey: "imagen_id", as: "denuncias" });
    Denuncia_imagen.belongsTo(Imagen, { foreignKey: "imagen_id", as: "imagen" });
    Usuario.hasMany(Denuncia_imagen, { foreignKey: "user_id", as: "denunciasImagenes" });
    Denuncia_imagen.belongsTo(Usuario, { foreignKey: "user_id", as: "denunciante" });

    // Imagen y Comentario
    Imagen.hasMany(Comentario, { as: "comentarios", foreignKey: "imagen_id" });
    Comentario.belongsTo(Imagen, { as: "imagen", foreignKey: "imagen_id" });

    // Comentario y usuario
    Usuario.hasMany(Comentario, { as: "comentarios", foreignKey: "user_id" });
    Comentario.belongsTo(Usuario, { as: "usuario", foreignKey: "user_id" });

    Usuario.hasMany(Valoracion, { as: "valoraciones", foreignKey: "user_id" });
    Valoracion.belongsTo(Usuario, { as: "usuario", foreignKey: "user_id" });
    
    // Etiquetas
    Publicacion.belongsToMany(Etiqueta, { 
        through: PublicacionEtiqueta, 
        foreignKey: 'publicacionId',
        otherKey: 'etiquetaId',
        as: 'etiquetas'
    });
    Etiqueta.belongsToMany(Publicacion, { 
        through: PublicacionEtiqueta, 
        foreignKey: 'etiquetaId',
        otherKey: 'publicacionId',
        as: 'publicaciones'
    });
      
    // Validador
    Publicacion.hasOne(Validador, { foreignKey: "publicacion_id" });
    Validador.belongsTo(Publicacion, { foreignKey: "publicacion_id" });
  
    // Denuncias de comentarios
    Comentario.hasMany(Denuncia_comentario, { foreignKey: "comentario_id", as: "denuncias" });
    Denuncia_comentario.belongsTo(Comentario, { foreignKey: "comentario_id", as: "comentario" });
    Usuario.hasMany(Denuncia_comentario, { foreignKey: "user_id", as: "denunciasComentarios" });
    Denuncia_comentario.belongsTo(Usuario, { foreignKey: "user_id", as: "denunciante" });
    Publicacion.hasMany(Denuncia_comentario, { foreignKey: "post_id", as: "denunciasComentarios" });
    Denuncia_comentario.belongsTo(Publicacion, { foreignKey: "post_id", as: "publicacion" });

    // Imagen y valoracion
    Imagen.hasMany(Valoracion, { as: "valoraciones", foreignKey: "imagen_id" });
    Valoracion.belongsTo(Imagen, { foreignKey: "imagen_id" });
    
    // Notificaciones
    Usuario.hasMany(Notificacion, { foreignKey: "usuario_id" });
    Notificacion.belongsTo(Usuario, { foreignKey: "usuario_id" });

    Denuncia_usuario.hasMany(Notificacion, { foreignKey: "denuncia_usuario_id" });
    Notificacion.belongsTo(Denuncia_usuario, { foreignKey: "denuncia_usuario_id" });

    Denuncia_imagen.hasMany(Notificacion, { foreignKey: "denuncia_imagen_id" });
    Notificacion.belongsTo(Denuncia_imagen, { foreignKey: "denuncia_imagen_id" });

    Denuncia_comentario.hasMany(Notificacion, { foreignKey: "denuncia_comentario_id" });
    Notificacion.belongsTo(Denuncia_comentario, { foreignKey: "denuncia_comentario_id" });

    Valoracion.hasMany(Notificacion, { foreignKey: "valoracion_id" });
    Notificacion.belongsTo(Valoracion, { foreignKey: "valoracion_id" });

    Comentario.hasMany(Notificacion, { foreignKey: "comentario_id" });
    Notificacion.belongsTo(Comentario, { foreignKey: "comentario_id" });

  } catch (err) {
    console.error("Error al establecer relaciones:", err);
    throw err;
  }
}

async function Sincronizar() {
  try {
    await RelacionarTablas();
    await sequelize.sync({ alter: true });
    console.log('Tablas sincronizadas con éxito');
  } catch (err) {
    console.error('error al conectarse:', err);
    throw err;
  }
}

export { Sincronizar };