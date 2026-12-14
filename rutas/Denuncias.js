import { requireAuth } from "../controller/autenticador.js";
import express from "express";
import * as controller from "../controller/Denunciascontrolador.js";

const router = express.Router();

// correjir comentarios aca

// imagenes
router.get("/denunciasImagenes", requireAuth, controller.verDenunciasImagenes);
router.post("/denunciarImagen", requireAuth, controller.agregarDenunciaImagen);

// comentarios
router.post("/denunciarComentario", requireAuth, controller.agregarDenunciaComentario);

router.get("/denunciasComentarios", requireAuth, controller.verDenunciasComentarios);
router.get("/misDenunciasComentarios", requireAuth, controller.verDenunciasComentarios);

// usuarios
router.post("/denunciarUsuario", requireAuth, controller.agregarDenunciaUsuario);
router.get("/denunciasUsuarios", requireAuth, controller.verDenunciasUsuarios);

//validador
router.post("/eliminarComentarioDenunciado", requireAuth, controller.eliminarComentarioDenunciado);
router.post("/resolverDenunciaComentario", requireAuth, controller.resolverDenunciaComentario);
router.post("/resolverDenunciaImagen", requireAuth, controller.resolverDenunciaImagen);
router.post("/resolverDenunciaUsuario", requireAuth, controller.resolverDenunciaUsuario);

export default router;