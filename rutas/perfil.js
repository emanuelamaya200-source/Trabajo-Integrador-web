import { sequelize } from "../conexion.js";
import { requireAuth } from "../controller/autenticador.js";
import express from "express"
import * as per from "../controller/perfilcontrolador.js"
import * as mensajes from "../controller/MensajesControlador.js"

const router = express.Router();

// perfil
router.get("/perfil/:id", requireAuth, per.mostrarPerfil)
router.get("/misPublicaciones", requireAuth, per.verMisPublicaciones)
router.post("/cambiarfotodeperfil", requireAuth, per.cambiarFotoDePerfil)

// seguir y dejar de seguir
router.post("/seguirUsuario/:id", requireAuth, per.seguirUsuario)
router.post("/dejarDeSeguirUsuario/:id", requireAuth, per.dejarDeSeguirUsuario)

// notificaciones
router.get("/notificaciones", requireAuth, per.verNotificaciones)
router.post("/notificaciones/:id/leida", requireAuth, per.marcarNotificacionLeida)


// mensajes
router.get("/mensajes", requireAuth, mensajes.verMensajes)
router.get("/mensajes/:id", requireAuth, mensajes.verConversacion)
router.post("/mensajes/:id", requireAuth, mensajes.enviarMensaje)

// buscar contenido
router.get("/explorar", per.cargarExplorar)
router.get("/contenidoSeguidos", requireAuth, per.verContenidoSeguidos)

// sesion
router.post("/logout", per.eliminarSession)

export default router;