import { requireAuth } from "../controller/autenticador.js";
import express from "express";
import * as controller from "../controller/Denunciascontrolador.js";

const router = express.Router();



// imagenes
router.post("/denunciarImagen", requireAuth, controller.agregarDenunciaImagen);

// comentarios
router.post("/denunciarComentario", requireAuth, controller.agregarDenunciaComentario);
router.get("/misDenunciasComentarios", requireAuth, controller.verDenunciasComentarios);

// usuarios
router.post("/denunciarUsuario", requireAuth, controller.agregarDenunciaUsuario);


//VALIDADOR
//comentario
router.get("/denunciasComentarios", requireAuth, controller.verDenunciasComentarios);
router.post("/eliminarComentarioDenunciado", requireAuth, controller.eliminarComentarioDenunciado);
router.post("/resolverDenunciaComentario", requireAuth, controller.resolverDenunciaComentario);
//denuncia
router.get("/denunciasImagenes", requireAuth, controller.verDenunciasImagenes);
router.post("/resolverDenunciaImagen", requireAuth, controller.resolverDenunciaImagen);
//usuarios
router.get("/denunciasUsuarios", requireAuth, controller.verDenunciasUsuarios);
router.post("/resolverDenunciaUsuario", requireAuth, controller.resolverDenunciaUsuario);
export default router;