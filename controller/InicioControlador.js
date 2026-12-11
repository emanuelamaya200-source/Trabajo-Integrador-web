import { Imagen } from "../modelos/Imagen.js";
import { Publicacion } from "../modelos/Publicacion.js";
import { Usuario } from "../modelos/Usuario.js";
import { Valoracion } from "../modelos/Valoracion.js";

export const mostrarInicio = async (req, res) => {
    try {
        const usuarioLogueado = Boolean(req.session && req.session.usuario);
        const publicaciones = await Publicacion.findAll({
            where: {
                estado: true,
                bloqueada_por_denuncia: false,
            },
            include: [
                {
                    model: Imagen,
                    as: "imagenes",
                    where: usuarioLogueado ? undefined : { copyrigth: false },
                    required: !usuarioLogueado,
                    include: [{ model: Valoracion, as: "valoraciones" }],
                },
                {
                    model: Usuario,
                    as: "creador",
                    attributes: ["id", "username"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        const imagenes = [];
        for (const publicacion of publicaciones) {
            for (const imagen of publicacion.imagenes) {
                const votos = imagen.valoraciones || [];
                let suma = 0;
                for (const voto of votos) {
                    suma += Number(voto.puntaje);
                }

                const promedio = votos.length > 0 ? suma / votos.length : 0;
                imagenes.push({
                    publicacion_id: publicacion.id,
                    titulo: publicacion.titulo,
                    creador: publicacion.creador,
                    url: imagen.url,
                    imagen_id: imagen.id,
                    promedio,
                    cantidad: votos.length,
                    fecha: imagen.createdAt,
                    destacada: votos.length >= 3 && promedio >= 7,
                });
            }
        }

        const ordenarPorVotos = (a, b) => b.cantidad - a.cantidad ||
            b.promedio - a.promedio ||
            new Date(b.fecha) - new Date(a.fecha);
        const mejorValoradas = imagenes
            .filter((imagen) => imagen.destacada)
            .sort(ordenarPorVotos);
        const otrasImagenes = imagenes
            .filter((imagen) => !imagen.destacada)
            .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

        const destacadas = mejorValoradas.slice(0, 4);
        const idsDestacadas = new Set(destacadas.map((imagen) => imagen.imagen_id));
        const restantes = otrasImagenes.filter((imagen) => !idsDestacadas.has(imagen.imagen_id));
        destacadas.push(...restantes.splice(0, 4 - destacadas.length));
        destacadas.sort(ordenarPorVotos);
        const otras = restantes.slice(0, 2);

        return res.render("home", {
            destacadas,
            otras,
        });
    } catch (error) {
        console.error("Error al cargar la página de inicio:", error);
        return res.status(500).send("No se pudo cargar la página de inicio");
    }
};
