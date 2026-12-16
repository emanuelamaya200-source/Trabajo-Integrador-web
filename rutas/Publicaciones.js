import express from 'express';
import * as controller from '../controller/PublicacionControlador.js';
import * as interaccionesPublicacion from '../controller/PublicacionInteraccionesControlador.js';
import * as interacciones from '../controller/InteraccionesControlador.js';
import { requireAuth } from '../controller/autenticador.js';

const router = express.Router();

//crear publicacion
router.get("/CrearPublicacion", requireAuth, controller.mostrarFormulario);
router.post("/CrearPublicacion", requireAuth, controller.crearPublicacion);

// publicacion
router.get("/Buscar", controller.buscarPublicaciones);
router.get("/publicacionesParaValidar", requireAuth, controller.verPublicacionesParaValidar);
router.post("/eliminarPublicacion/:id", requireAuth, controller.eliminarPublicacion);
router.post("/activarPublicacion/:id", requireAuth, controller.activarPublicacion )

//ver una sola publicacion
router.get("/verPublicacion/:id", controller.verUnaPublicacion);

//crear comentario
router.post("/crearComentario", requireAuth, interaccionesPublicacion.crearComentario);
router.post("/cambiarEstadoComentarios", requireAuth, interaccionesPublicacion.cambiarEstadoComentarios);

//crear valoracion
router.post("/crearValoracion", requireAuth, interaccionesPublicacion.crearValoracion);

// opciones de interacciones
router.post("/alternarFavorito/:id", requireAuth, interacciones.cambiarFavorito);
router.post("/meInteresa", requireAuth, interacciones.meInteresa);
router.get("/misFavoritos", requireAuth, interacciones.verFavoritos);
router.post("/comprarPublicacion/:id", requireAuth, interacciones.comprarPublicacion);
router.get("/misCompras", requireAuth, interacciones.verCompras);

//colecciones
router.get("/misColecciones", requireAuth, interacciones.verColecciones);
router.post("/crearColeccion", requireAuth, interacciones.crearColeccion);
router.get("/coleccion/:id", interacciones.verColeccion);
router.post("/agregarPublicacionColeccion", requireAuth, interacciones.agregarPublicacionColeccion);
router.post("/quitarPublicacionColeccion", requireAuth, interacciones.quitarPublicacionColeccion);

export default router;