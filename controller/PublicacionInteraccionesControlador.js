import { UniqueConstraintError } from "sequelize";
import { Comentario } from "../modelos/Comentario.js";
import { Imagen } from "../modelos/Imagen.js";
import { Notificacion } from "../modelos/Notificacion.js";
import Publicacion from "../modelos/Publicacion.js";
import { Valoracion } from "../modelos/Valoracion.js";

export const crearComentario = async (req, res) => {
    try {
        const { post_id, imagen_id, contenido } = req.body;
        const usuarioId = req.session.usuario.id;
        const publicacionId = Number(post_id);
        const imagenId = Number(imagen_id);
        const contenidoNormalizado = typeof contenido === "string" ? contenido.trim() : "";

        if (!Number.isInteger(publicacionId) || publicacionId <= 0 ||
            !Number.isInteger(imagenId) || imagenId <= 0 ||
            !contenidoNormalizado || contenidoNormalizado.length > 255) {
            return res.status(400).send("El comentario no es válido");
        }

        const imagen = await Imagen.findByPk(imagenId);
        if (!imagen) {
            return res.status(404).send("Imagen no encontrada");
        }
        if (Number(imagen.post_id) !== publicacionId) {
            return res.status(400).send("La imagen no pertenece a esta publicación");
        }
        if (!imagen.comentarios_permitidos) {
            return res.status(403).send("El autor cerró los comentarios de esta imagen");
        }

        await Comentario.crearComentario(imagenId, usuarioId, contenidoNormalizado);
        const publicacion = await Publicacion.findByPk(publicacionId);
        if (publicacion && Number(publicacion.usuario_id) !== Number(usuarioId)) {
            await Notificacion.create({
                usuario_id: publicacion.usuario_id,
                texto: `${req.session.usuario.username} comentó en tu publicación`,
                enlace: `/verPublicacion/${publicacionId}`,
            });
        }
        return res.redirect(`/verPublicacion/${publicacionId}`);
    } catch (error) {
        console.error("Error al crearComentario:", error);
        return res.status(500).send("No se pudo crear el comentario");
    }
};

export const cambiarEstadoComentarios = async (req, res) => {
    try {
        const publicacionId = Number(req.body.post_id);
        const imagenId = Number(req.body.imagen_id);
        if (!Number.isInteger(publicacionId) || publicacionId <= 0 ||
            !Number.isInteger(imagenId) || imagenId <= 0) {
            return res.status(400).send("Publicación o imagen no válida");
        }

        const publicacion = await Publicacion.findByPk(publicacionId);
        if (!publicacion) {
            return res.status(404).send("Publicación no encontrada");
        }
        if (Number(publicacion.usuario_id) !== Number(req.session.usuario.id)) {
            return res.status(403).send("Solo el autor puede cambiar los comentarios");
        }

        const imagen = await Imagen.findByPk(imagenId);
        if (!imagen || Number(imagen.post_id) !== publicacionId) {
            return res.status(400).send("La imagen no pertenece a esta publicación");
        }

        imagen.comentarios_permitidos = !imagen.comentarios_permitidos;
        await imagen.save();
        return res.redirect(`/verPublicacion/${publicacion.id}`);
    } catch (error) {
        console.error("Error al cambiar el estado de los comentarios:", error);
        return res.status(500).send("No se pudo actualizar el estado de los comentarios");
    }
};

export const crearValoracion = async (req, res) => {
    try {
        const { valor, imagen_id, post_id } = req.body;
        const usuarioId = req.session.usuario.id;
        const imagenId = Number(imagen_id);
        const puntaje = Number(valor);
        const publicacionId = Number(post_id);

        if (!Number.isInteger(imagenId) || imagenId <= 0 ||
            !Number.isInteger(puntaje) || puntaje < 1 || puntaje > 10 ||
            !Number.isInteger(publicacionId) || publicacionId <= 0) {
            return res.status(400).send("Datos de valoración inválidos");
        }

        const imagen = await Imagen.findByPk(imagenId);
        if (!imagen || Number(imagen.post_id) !== publicacionId) {
            return res.status(400).send("La imagen no pertenece a esta publicación");
        }

        await Valoracion.crearValoracion(imagenId, usuarioId, puntaje);
        const publicacion = await Publicacion.findByPk(publicacionId);
        if (publicacion && Number(publicacion.usuario_id) !== Number(usuarioId)) {
            await Notificacion.create({
                usuario_id: publicacion.usuario_id,
                texto: `${req.session.usuario.username} valoró una imagen de tu publicación`,
                enlace: `/verPublicacion/${publicacionId}`,
            });
        }
        return res.redirect(`/verPublicacion/${post_id}`);
    } catch (error) {
        if (error.code === "AUTOR_NO_PUEDE_VALORAR") {
            return res.status(403).send(error.message);
        }
        if (error.code === "VALORACION_DUPLICADA" || error instanceof UniqueConstraintError) {
            return res.status(409).send("Ya valoraste esta imagen");
        }
        if (error.code === "IMAGEN_NO_ENCONTRADA" || error.code === "PUBLICACION_NO_ENCONTRADA") {
            return res.status(404).send(error.message);
        }
        if (error.code === "VALORACION_INVALIDA") {
            return res.status(400).send(error.message);
        }
        console.error("Error en el controlador crearValoracion:", error);
        return res.status(500).send("Error interno al procesar la valoración");
    }
};
