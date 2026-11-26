/**
 * Middleware de seguridad para que la API no sea usada por cualquier persona, se debe agregar en cada ruta de endpoint asignada en workRouters.
 */

const contrasenia = "l14ap40k1d$";

const authenticate = (req, res, next) => {
  const providedPassword = req.headers["api-password-ligapro"]; // Encabezado personalizado para la contraseña

  if (providedPassword === contrasenia) {
    // La contraseña es válida, permite el acceso
    next();
  } else {
    // Contraseña incorrecta, devuelve un error de autenticación
    res.status(401).json({ mensaje: "Autenticación fallida" });
  }
}

module.exports = {
  authenticate,
};
