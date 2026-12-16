import Publicacion from '../modelos/Publicacion.js';
import { Imagen } from '../modelos/Imagen.js';
import { Compra } from '../modelos/Compra.js';
import { Favoritos } from '../modelos/Favoritos.js';
import { Coleccion } from '../modelos/Coleccion.js';
import { Usuario } from '../modelos/Usuario.js';
import { sequelize } from '../conexion.js';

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

        // --------------- validaciones ----------------

        //titulo
        if(!TituloEsString || TituloEsString.length > 50 ){
            return res.status(400).json({
                ok: false,
                error: "El titulo debe tener entre 1 y 50 caracteres",
            });
        }

        // descripcion
        if(!DescripcionEsString || DescripcionEsString.length > 255){
            return res.status(400).json({
                ok: false,
                error: "La Descripcion debe tener entre 1 y 255 caracteres",
            });
        }
        // imagenes
        if (!Array.isArray(imagenes) || imagenes.length === 0 || imagenes.length >10)
             {
            return res.status(400).json({
                ok: false,
                error: "La publicación debe tener entre 1 y 10 imágenes",
            });
        }
        // etiquetas
        if(etiquetasNormalizadas.length === 0
            ||etiquetasNormalizadas.some((etiqueta) => etiqueta.length > 50))
            {return res.status(400).json({ ok: false, error: "Las etiquetas pueden tener solo hasta 50 caracteres" });}

        for (const imagen of imagenes) {
            if (!imagen || typeof imagen.base64 !== "string" ||
                !imagen.base64.startsWith("data:image/")) {
                return res.status(400).json({ ok: false, error: "Hay una imagen no válida" });
            }
            // validar precio
            if (imagen.precio != null &&
                (!Number.isInteger(imagen.precio) || imagen.precio < 0 || imagen.precio > 100000)) {
                return res.status(400).json({
                    ok: false,
                    error: "El precio debe estar entre 0 y 100000 y no contener letras ni símbolos",
                });
            }
        }

        // -------------subir la publicacion con transaction-----------
        const t = await sequelize.transaction();
        try{
        // crear publicacion
        const user_id = req.session.usuario.id
        const publicacion = await Publicacion.crearPublicacion(
            TituloEsString, // titulo
            DescripcionEsString || null, // descripcion
            etiquetasNormalizadas, // etiquetas
            user_id, // usuario_id
            { transaction: t }
        );
        if (!publicacion) {
            await t.rollback();
            return res.status(500).json({ ok: false, error: "Fallo al crear publicacion, una condicion no se cumplio" });
        }    
        // crear imagenes
        for (const element of imagenes) {
            
            const imagenCreada = await Imagen.crearImagen(
                publicacion.id,
                element.base64,
                element.copyright,
                element.licencia,
                element.precio,
                { transaction: t }
            );
            if (!imagenCreada) {
                await t.rollback();
                return res.status(500).json({ ok: false, error: "Una imagen no se pudo guardar" });
            }
        }

        await t.commit();
        } catch(error){
            await t.rollback();
            return res.status(500).json({ ok: false, error: "error al subir la publicacion" });
        }
        return res.status(200).json({ ok: true });
    } catch (err) {
        console.log(err);
        res.status(500).send("Error en el lado del servidor");
    }
};

export const buscarPublicaciones = async (req, res) => {
    try {
        // obtener datos limpios
        const tipo = typeof req.query.filtro === "string" ? req.query.filtro.trim() : "texto";
        const busqueda = typeof req.query.busqueda === "string" ? req.query.busqueda.trim(): typeof req.query.texto === "string" ? req.query.texto.trim() : "";

        if (!tipo || !busqueda) {
            return res.render("Publicaciones/busqueda", {
                cantidad: 0,
                publicaciones: [],
                mensajeBusqueda: "Completá al menos un filtro para buscar.",
            });
        }

        const usuarioLogueado = Boolean(req.session && req.session.usuario);
        const { cantidad, fila } = await Publicacion.buscarPublicacionesConFiltros(tipo, busqueda, usuarioLogueado);

        return res.render("Publicaciones/busqueda", {
            cantidad,
            publicaciones: fila,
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
            return res.status(400).send("la publicacion no puede ser menos de 1 o no ser un numero");
        }

        const publicacion = await Publicacion.findByPk(publicacionId);
        if (!publicacion) {
            return res.status(404).send("Publicación no encontrada");
        }
        if (Number(publicacion.usuario_id) !== Number(req.session.usuario.id)) {
            return res.status(403).send("Solo el autor puede dar de baja la publicación");
        }

        publicacion.estado = false;
        await publicacion.save();
        return res.render("extra/welcome",{mensajes: "Publicacion dada de baja"})
    } catch (error) {
        console.error("Error al dar de baja la publicación:", error);
        return res.status(500).send("No se pudo dar de baja la publicación");
    }
};

export const activarPublicacion = async (req,res) => {

    try {
        const publicacionId = Number(req.params.id)
        if ( !Number.isInteger(publicacionId) || publicacionId <= 0){
            return res.status(400).send("la publicacion no puede ser menos de 1 o no ser un numero")
        }

        const publi = await Publicacion.findByPk(publicacionId)
        if(!publi){
            return res.status(404).send("Publicacion no encontrada")
        }
        if(Number(publi.usuario_id) !== Number(req.session.usuario.id)){
            return res.status(403).send("solo el creador puede reactivar la publicacion")
        }
        if (publi.bloqueada_por_denuncia) {
            return res.status(403).send("No se puede reactivar una publicación bloqueada");
        }
        publi.estado = true;
        await publi.save()

        return res.render("extra/welcome",{mensajes: "Publicacion activada"})

    } catch (error) {
         console.error("Error al reactivar publicación:", error);
        return res.status(500).send("No se pudo activar la publicación");
    }
}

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
        const usuarioId = usuarioLogueado ? req.session.usuario.id : null;
        const publicacion = await Publicacion.buscarUnaPublicacion(
            id,
            usuarioLogueado,
            esValidador,
            usuarioId
        );

        if (!publicacion) {
            return res.status(404).send("Publicación no encontrada");
        }

        let yaComprada = false;
        let yaFavorita = false;
        let coleccionesDisponibles = [];
        let tieneColecciones = false;

        if (usuarioLogueado) {
            const usuarioId = req.session.usuario.id;
            const compra = await Compra.findOne({where : {post_id: id, user_id: usuarioId}});
            const favorito = await Favoritos.findOne({ where: { usuario_id: usuarioId, publicacion_id: id } });
            const colecciones = await Promise.all([
                Coleccion.findAll({
                    where: { usuario_id: usuarioId, },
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
