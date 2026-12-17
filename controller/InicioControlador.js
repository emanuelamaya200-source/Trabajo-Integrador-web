import { sequelize } from "../conexion.js";
import { Imagen } from "../modelos/Imagen.js";
import { Publicacion } from "../modelos/Publicacion.js";
import { Usuario } from "../modelos/Usuario.js";
import { Valoracion } from "../modelos/Valoracion.js";

export const mostrarInicio = async (req, res) => {
    try {
        const usuarioLogueado = Boolean(req.session && req.session.usuario);
        const totalVotos = sequelize.fn("COUNT", sequelize.col("valoraciones.id"));
        const promedioVotos = sequelize.fn("AVG", sequelize.col("valoraciones.puntaje"));
        const imagenes = await Imagen.findAll({
            attributes: [
                "id","url","createdAt","Precio",
                [totalVotos, "cantidad"],
                [promedioVotos, "promedio"],
            ],
            where: usuarioLogueado ? undefined : { copyrigth: false },
            include: [
                {
                    model: Valoracion,
                    as: "valoraciones",
                    attributes: [],
                    required: false,
                },
                {
                    model: Publicacion,
                    as: "publicacion",
                    attributes: ["id", "titulo"],
                    where: {
                        estado: true,
                        bloqueada_por_denuncia: false,
                    },
                    required: true,
                    include: [
                        {
                            model: Usuario,
                            as: "creador",
                            attributes: ["id", "username"],
                        },
                    ],
                },
            ],
            group: ["Imagen.id", "publicacion.id", "publicacion->creador.id"],
            subQuery: false,
            order: [
                [totalVotos, "DESC"],
                [promedioVotos, "DESC"],
                ["createdAt", "DESC"],
            ],
            limit: 6,
        });

        return res.render("home", {
            destacadas: imagenes.slice(0, 4),
            otras: imagenes.slice(4, 6),
        });
    } catch (error) {
        console.error("Error al cargar la página de inicio:", error);
        return res.status(500).send("No se pudo cargar la página de inicio");
    }
};
