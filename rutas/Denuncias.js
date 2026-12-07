import { requireAuth } from "../controller/autenticador.js";
import express from "express";
import * as controller from "../controller/Denunciascontrolador.js";

const router = express.Router();

router.post("/denunciarImagen", requireAuth, controller.agregarDenunciaImagen);
router.post("/denunciarComentario", requireAuth, controller.agregarDenunciaComentario);
router.post("/denunciarUsuario", requireAuth, controller.agregarDenunciaUsuario);
router.get("/denunciasComentarios", requireAuth, controller.verDenunciasComentarios);
router.get("/misDenunciasComentarios", requireAuth, controller.verDenunciasComentarios);
router.get("/denunciasImagenes", requireAuth, controller.verDenunciasImagenes);
router.get("/denunciasUsuarios", requireAuth, controller.verDenunciasUsuarios);
router.post("/eliminarComentarioDenunciado", requireAuth, controller.eliminarComentarioDenunciado);
router.post("/resolverDenunciaComentario", requireAuth, controller.resolverDenunciaComentario);
router.post("/resolverDenunciaImagen", requireAuth, controller.resolverDenunciaImagen);
router.post("/resolverDenunciaUsuario", requireAuth, controller.resolverDenunciaUsuario);

export default router;