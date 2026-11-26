/**
 * Configuracion para la lectura de rutas de manera autonoma sin tener que agregar archivo de rutas extras, sino que desde workRouters se añade el endpoint y el index busca cada ruta generada dentro de ese archivo unico.
 */

const epxress = require("express");
const router = epxress.Router();
const fs = require("fs");

const path = require("node:path");

const pathRouter = `${__dirname}`;

const removeExtension = (fileName) => {
  return fileName.split(".").shift();
};

fs.readdirSync(pathRouter).filter((file) => {
  const fileWithOutExt = removeExtension(file);
  const skip = ["index"].includes(fileWithOutExt);
  if (!skip) {
    router.use(`/${fileWithOutExt}`, require(`./${fileWithOutExt}`)); //TODO: localhost/users
    console.log("RUTAS CARGADAS ---->", fileWithOutExt);
  }
});

router.get("*", (req, res) => {
  res.status(404);
  res.sendFile(path.resolve("public/views/page_not_found.html"));
});

module.exports = router;
