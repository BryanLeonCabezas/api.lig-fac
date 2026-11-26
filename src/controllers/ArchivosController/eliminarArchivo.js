import fs from "node:fs";
const {
  obtenerEstadoDeAutorizacion,
} = require("../../services/soapServiceXML");

const eliminarArchivo = async (req, res) => {
  try {
    const { id_archivo, numero_autorizacion } = req.body;
    if (!id_archivo) {
      return res.status(400).json({
        status: "E",
        message:
          "Se requiere el campo id_archivo en el cuerpo de la solicitud.",
      });
    }

    if (!numero_autorizacion) {
      return res.status(400).json({
        status: "E",
        message:
          "Se requiere el campo numero_autorizacion en el cuerpo de la solicitud.",
      });
    }

    console.log("id: ", id_archivo);
    console.log("numero auth: ", numero_autorizacion);
    try {
      await fs.promises.access(
        `C:\\Documentos\\Firmados\\Facturas_Profesor\\${id_archivo}.pdf`
      );
    } catch (error) {
      res
        .status(404)
        .json({ status: "E", message: "El archivo pdf no existe." });
    }
    const factura_autorizada = await obtenerEstadoDeAutorizacion(
      numero_autorizacion
    );

    if (factura_autorizada !== "AUTORIZADO") {
      try {
        await fs.promises.access(
          `C:\\Documentos\\Firmados\\Facturas_Profesor\\${id_archivo}.xml`
        );
      } catch (error) {
        return res
          .status(404)
          .json({ status: "E", message: "El archivo xml no existe." });
      }

      await fs.promises.unlink(
        `C:\\Documentos\\Firmados\\Facturas_Profesor\\${id_archivo}.pdf`
      );
      await fs.promises.unlink(
        `C:\\Documentos\\Firmados\\Facturas_Profesor\\${id_archivo}.xml`
      );
      res
        .status(200)
        .json({
          status: "A",
          message: "Archivo eliminado del NAS.",
        });
    } else {
      res
        .status(200)
        .json({
          status: "E",
          message: "La factura aun cuenta como autorizado.",
        });
    }
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "E", message: "Error interno del servidor." });
  }
};

module.exports = {
  eliminarArchivo,
};
