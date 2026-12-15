import { Usuario } from "../modelos/Usuario.js";

export async function requireAuth(req, res, next) {
  if (!req.session?.usuario) {
    return res.redirect('/unirse');
  }

  try {
    const usuario = await Usuario.findByPk(req.session.usuario.id);

    // ver si hay usuario
    if (!usuario) {
      req.session.mensaje = "No se logró encontrar ese usuario";
      return res.redirect('/unirse');
    }

    // cuenta desactivada
    if (!usuario.estado) {
      return finalizarSesion(req, res, "La cuenta fue dada de baja");
    }

    // demasiadas publicaciones bajadas
    if (usuario.Nro_publicaciones_bajadas >= 3) {
      return finalizarSesion(req,res,"La cuenta tiene demasiadas publicaciones bajadas"
      );
    }

    next();
  } catch (error) {
    console.error("Error al revisar el estado de la cuenta:", error);
    return res.status(500).send("No se pudo revisar el estado de la cuenta");
  }
}

function finalizarSesion(req, res, mensaje) {
  req.session.destroy(error => {
    if (error) {
      console.error("Error al cerrar sesión:", error);
      return res.status(500).send("No se pudo cerrar sesión");
    }

    res.clearCookie('connect.sid');
    return res.render("RegistroYLogin/login", { mensajes: mensaje });
  });
}