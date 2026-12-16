import { Model, DataTypes } from "sequelize";
import { sequelize } from "../conexion.js";
import { Etiqueta } from "./Etiqueta.js";
import { Op } from "sequelize";
import { Imagen } from "./Imagen.js";
import { Comentario } from "./Comentario.js";
import { Usuario } from "./Usuario.js";
import { Valoracion } from "./Valoracion.js";
 
export class Publicacion extends Model {
      
static async crearPublicacion(ptitulo, pdescripcion, etiquetas, idUsuario, options = {}) {
  try {
    const publi = await Publicacion.create({
      titulo: ptitulo,
      descripcion: pdescripcion,
      usuario_id: idUsuario 
    }, options);
    
    // se crean las etiquetas 
    if (etiquetas && etiquetas.length > 0) {
      for (const nombreEtiqueta of etiquetas) {
        const [etiqueta] = await Etiqueta.findOrCreate({
          where: { nombre: nombreEtiqueta },
          ...options
        });

        await publi.addEtiqueta(etiqueta, options);
      }
    }
    
    return publi;
    
  } catch(err) {
    console.log("Error al crear publicacion:", err);
  }
}

  static async buscarPublicacionesConFiltros(tipo,busqueda, logueado = false) {
    try {
      const condiciones = [];

      if (tipo === 'texto' && busqueda) {
        condiciones.push({
          [Op.or]: [
            { titulo: { [Op.iLike]: `%${busqueda}%` } },
            { descripcion: { [Op.iLike]: `%${busqueda}%` } },
            { '$etiquetas.nombre$': { [Op.iLike]: `%${busqueda}%` } }
          ]
        });
      }
      // busqueda por titulo
      if (tipo === 'titulo' && busqueda) {
        condiciones.push({ titulo: { [Op.iLike]: `%${busqueda}%` } });
      }
      // busqueda por descripcion
      if (tipo === 'descripcion' && busqueda) {
        condiciones.push({ descripcion: { [Op.iLike]: `%${busqueda}%` } });
      }
      // busqueda por etiqueta
      if (tipo === 'etiqueta' && busqueda) {
        condiciones.push({ '$etiquetas.nombre$': { [Op.iLike]: `%${busqueda}%` } });
      }

      if (condiciones.length === 0) {
        return { cantidad: 0, fila: [] };
      }

      // se utiliza cualquiera de las antereores y se aprobecha el codigo
      const { count, rows } = await Publicacion.findAndCountAll({
        where: {
          estado: true,
          bloqueada_por_denuncia: false,
          [Op.and]: condiciones
        },
        include: [
          {
            // incluir imagenes
            model: Imagen,
            as: 'imagenes',
            where: logueado ? undefined : { copyrigth: false }
          },
          {
            // incluir etiquetas
            model: Etiqueta,
            as: 'etiquetas',
            through: { attributes: [] }
          }
        ],
        distinct: true,
        col: 'id'
      });

      return { cantidad: count, fila: rows };
    } catch (err) {
      console.error("Error en el motor de búsqueda:", err);
      throw err;
    }
  }

  static async buscarUnaPublicacion(id, logueado = false, esValidador = false, usuarioId = null) {
    try {
      const publicacion = await Publicacion.findOne({
        // si es validador puede ver publicaciones bajadas
        where: esValidador
          ? { id } // si es validador ve cualquiera sin importar su configuracion
          : usuarioId
            ? {
                [Op.or]: [
                  { id, estado: true, bloqueada_por_denuncia: false },
                  { id, usuario_id: usuarioId, estado: false, bloqueada_por_denuncia: false },
                ],
              }
            : { id, estado: true, bloqueada_por_denuncia: false },
        include: [
          {
            // incluye imagenes
            model: Imagen,
            as: "imagenes",
            where: logueado ? undefined : { copyrigth: false },
            required: false,
            include: [
              {
                // incluye comentarios
                model: Comentario,
                as: "comentarios",
                include: [{ model: Usuario, as: "usuario" }]
              },
              {
              // incluye valoraciones
                model: Valoracion,
                as: "valoraciones"
              }
            ]
          },// incluye etiquetas
          {
            model: Etiqueta,
            as: "etiquetas"
          },// incluye usuario creador
          {
            model: Usuario,
            as: "creador"
          }
        ]
      });

      return publicacion;
    } catch (err) {
      console.error("Error al buscar la publicación por PK:", err);
      throw err;
    }
  }

}

Publicacion.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    usuario_id: { 
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'usuarios',
        key: 'id'
      }
    },
    estado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    titulo: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    comentarios_permitidos: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    },
    bloqueada_por_denuncia: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    cantidad_denuncias: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    cantidad_valoraciones: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    promedio_valoraciones: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0.0,
    },
      EnviarAValidar: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    
  },
  {
    sequelize, 
    modelName: 'publicacion', 
    tableName: 'publicaciones',
    createdAt: true,
    deletedAt: true,
    updatedAt: true,
  },
);

export default Publicacion;
