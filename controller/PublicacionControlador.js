import Publicacion from '../modelos/Publicacion.js';
import { Imagen } from '../modelos/Imagen.js';
import { Compra } from '../modelos/Compra.js';
import { Favoritos } from '../modelos/Favoritos.js';
import { Coleccion } from '../modelos/Coleccion.js';
import { Usuario } from '../modelos/Usuario.js';

export const mostrarFormulario = (req, res) => {
    res.render("Publicaciones/crearPubli");
};

export const crearPublicacion = async (req, res) => {
    try {
        // pasar a limpio los datos
        const { imagenes, titulo, descripcion, etiquetas } = req.body;
        const TituloEsString = typeof titulo === "string" ? titulo.trim() : "";
        const DescripcionEsString = typeof descripcion === "string" ? descripcion.trim() : "";
        const etiquetasNormalizadas = Array.isArray(etiquetas)
            ? [...new Set(etiquetas
                .filter((etiqueta) => typeof etiqueta === "string")
                .map((etiqueta) => etiqueta.trim())
                .filter((etiqueta) => etiqueta))]
            : [];

        // validaciones
        if (!TituloEsString || TituloEsString.length > 50 ||
            DescripcionEsString.length > 255 ||
            !Array.isArray(imagenes) || imagenes.length === 0 ||
            etiquetasNormalizadas.length === 0 ||
            etiquetasNormalizadas.some((etiqueta) => etiqueta.length > 50)) {
            return res.status(400).json({
                ok: false,
                error: "Falta contenido en la publicacion o no cumple con los requisitos de longitud",
            });
        }

        for (const imagen of imagenes) {
            if (!imagen || typeof imagen.base64 !== "string" ||
                !imagen.base64.startsWith("data:image/")) {
                return res.status(400).json({ ok: false, error: "Hay una imagen no válida" });
            }
            // validar precio
            if (imagen.precio !== null && imagen.precio !== undefined &&
                (!Number.isInteger(imagen.precio) || imagen.precio < 0)) {
                return res.status(400).json({
                    ok: false,
                    error: "El precio debe ser un número entero mayor o igual a 0",
                });
            }
        }

        // crear publicacion
        const user_id = req.session.usuario.id
        const publicacion = await Publicacion.crearPublicacion(
            TituloEsString, // titulo
            DescripcionEsString || null, // descripcion
            etiquetasNormalizadas, // etiquetas
            user_id // usuario_id
        );
        if (!publicacion) {
            return res.status(500).json({ ok: false, error: "No se pudo crear la publicación" });
        }
        
        // crear imagenes
        for (const element of imagenes) {
            const imagenCreada = await Imagen.crearImagen(
                publicacion.id,
                element.base64,
                element.copyright,
                element.licencia,
                element.precio
            );
            if (!imagenCreada) {
                return res.status(500).json({ ok: false, error: "No se pudo guardar una imagen" });
            }
        }
        return res.status(200).json({ ok: true });
        
    } catch (err) {
        console.log(err);
        res.status(500).send("Error en el lado del servidor");
    }
};

export const buscarPublicaciones = async (req, res) => {
    const obtenerFiltro = (valor) => typeof valor === "string" ? valor.trim() : "";
    const filtros = {
        // obtener datos limpios
        texto: obtenerFiltro(req.query.texto),
        titulo: obtenerFiltro(req.query.titulo),
        descripcion: obtenerFiltro(req.query.descripcion),
        etiqueta: obtenerFiltro(req.query.etiqueta),
    };

    try {
        const hayFiltros = Object.values(filtros).some((filtro) => filtro);
        if (!hayFiltros) {
            return res.render("Publicaciones/busqueda", {
                cantidad: 0,
                publicaciones: [],
                filtros,
                mensajeBusqueda: "Completá al menos un filtro para buscar.",
            });
        }

        const usuarioLogueado = Boolean(req.session && req.session.usuario);
        const { cantidad, fila } = await Publicacion.buscarPublicacionesConFiltros(filtros, usuarioLogueado);

        return res.render("Publicaciones/busqueda", {
            cantidad,
            publicaciones: fila,
            filtros,
        });
    } catch (err) {
        console.error("Error al buscar publicaciones:", err);
        return res.status(500).send("Error al buscar publicaciones");
    }
};

export const eliminarPublicacion = async (req, res) => {
    try {
        const publicacionId = Number(req.params.id);
        if (!Number.isInteger(publicacionId) || publicacionId <= 0) {
            return res.status(400).send("Publicación no válida");
        }

        const publicacion = await Publicacion.findByPk(publicacionId);
        if (!publicacion) {
            return res.status(404).send("Publicación no encontrada");
        }
        if (Number(publicacion.usuario_id) !== Number(req.session.usuario.id)) {
            return res.status(403).send("Solo el autor puede eliminar la publicación");
        }

        publicacion.estado = false;
        await publicacion.save();
        return res.redirect(`/perfil/${req.session.usuario.id}`);
    } catch (error) {
        console.error("Error al eliminar publicación:", error);
        return res.status(500).send("No se pudo eliminar la publicación");
    }
};

export const verPublicacionesParaValidar = async (req, res) => {
    try {
        if (!req.session.usuario.validador) {
            return res.status(403).send("Solo un validador puede ver estas publicaciones");
        }

        const publicaciones = await Publicacion.findAll({
            where: { EnviarAValidar: true },
            include: [
                { model: Imagen, as: "imagenes", attributes: ["id", "url"] },
                {
                    model: Usuario,
                    as: "creador",
                    attributes: ["id", "username"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        return res.render("Publicaciones/publicacionesParaValidar", { publicaciones });
    } catch (error) {
        console.error("Error al cargar publicaciones para validar:", error);
        return res.status(500).send("No se pudieron cargar las publicaciones");
    }
};

export const verUnaPublicacion = async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioLogueado = Boolean(req.session && req.session.usuario);
        const esValidador = Boolean(usuarioLogueado && req.session.usuario.validador);
        const publicacion = await Publicacion.buscarUnaPublicacion(id, usuarioLogueado, esValidador);

        if (!publicacion) {
            return res.status(404).send("Publicación no encontrada");
        }

        let yaComprada = false;
        let yaFavorita = false;
        let coleccionesDisponibles = [];
        let tieneColecciones = false;

        if (usuarioLogueado) {
            const usuarioId = req.session.usuario.id;
            const [compra, favorito, colecciones] = await Promise.all([
                Compra.findOne({ where: { post_id: id, user_id: usuarioId } }),
                Favoritos.findOne({ where: { usuario_id: usuarioId, publicacion_id: id } }),
                Coleccion.findAll({
                    where: { usuario_id: usuarioId },
                    attributes: ["id", "titulo"],
                    include: [{
                        model: Publicacion,
                        as: "publicaciones",
                        attributes: ["id"],
                        through: { attributes: [] },
                        where: { id },
                        required: false,
                    }],
                }),
            ]);
            yaComprada = Boolean(compra);
            yaFavorita = Boolean(favorito);
            tieneColecciones = colecciones.length > 0;
            coleccionesDisponibles = colecciones.filter(
                (coleccion) => coleccion.publicaciones.length === 0
            );
        }

        const publicacionJSON = publicacion.toJSON();

        // filtrar imágenes con copyright si el usuario no está logueado
        if (!usuarioLogueado) {
            publicacionJSON.imagenes = (publicacionJSON.imagenes || []).filter((imagen) => imagen.copyrigth === false);
        }

        const valorizaciones = publicacionJSON.imagenes 
            ? publicacionJSON.imagenes.map(img => img.valoraciones || [])
            : [];

        return res.render("Publicaciones/publicacion", {   
            objetoJSON: publicacionJSON, 
            valorizacionesArreglo: valorizaciones,
            yaComprada: Boolean(yaComprada),
            yaFavorita,
            coleccionesDisponibles,
            tieneColecciones,
        });

    } catch (err) {
        console.error("Error crítico al cargar la publicación completa:", err);
        return res.status(500).send("Error interno del servidor");
    }
};
