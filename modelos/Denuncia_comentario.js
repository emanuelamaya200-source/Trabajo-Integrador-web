import { Model, DataTypes } from "sequelize";
import { sequelize } from "../conexion.js";
import { Comentario } from "./Comentario.js";
import { Publicacion } from "./Publicacion.js";
import { Usuario } from "./Usuario.js";

export class Denuncia_comentario extends Model {
  static async buscarPendientes(usuarioId, esValidador) {
    return Denuncia_comentario.findAll({
      where: { estado: true },
      include: [
        {
          model: Comentario,
          as: "comentario",
          // si no es validador, solo se ve los que denuncio el comentario
          where: esValidador ? undefined : { user_id: usuarioId },
          include: [{
            model: Usuario,
            as: "usuario",
            attributes: ["id", "username"],
          }],
        },
        {
          model: Publicacion,
          as: "publicacion",
          attributes: ["id", "titulo"],
        },
        {
          model: Usuario,
          as: "denunciante",
          attributes: ["id", "username"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
  }
}

Denuncia_comentario.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    post_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "publicaciones",
        key: "id",
      },
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "usuarios",
        key: "id",
      },
    },
    comentario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "comment_id",
      references: {
        model: "comentarios",
        key: "id",
      },
    },
    contenido: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    motivo: {
      type: DataTypes.STRING(60),
      allowNull: false,
    },
    estado: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    modelName: "denuncia_comentario",
    tableName: "denuncias_comentarios",
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ["comment_id", "user_id"],
      },
      {
        fields: ["post_id", "estado"],
      },
    ],
  },
);