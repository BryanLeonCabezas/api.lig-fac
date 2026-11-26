const oracledb = require("oracledb");
import fs from "node:fs";
import path, { parse } from "node:path";
const { logToTxtFile } = require('../controllers/Logs/guardadoLogs')
/* const { coneccion_motor } = require("../../config/dbconfig"); */
const axios = require("axios");
const url_p = require('url');

/* const cron = require("node-cron"); */

/* oracledb.initOracleClient({ libDir: "C:\\oracle\\instantclient_21_10" }); */

const postPDF = async (req, res) => {
  try {
    var url_;
    const { nombrePDF, url } = req.body;

    // Obtener la fecha y hora actual
    const currentDate = new Date();
    // Restar una hora para ajustar a tu zona horaria
    currentDate.setHours(currentDate.getHours());
    // Formatear la fecha y hora
    //const formattedDate = currentDate.toISOString();
    const formattedDate = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1)
      .toString()
      .padStart(2, "0")}-${currentDate
      .getDate()
      .toString()
      .padStart(2, "0")} ${currentDate
      .getHours()
      .toString()
      .padStart(2, "0")}:${currentDate
      .getMinutes()
      .toString()
      .padStart(2, "0")}:${currentDate.getSeconds().toString().padStart(2, "0")}`;
    
    
    if (url.includes("'")) {
      // Analizar la URL
      const parsedUrl = url_p.parse(url, true);
      
      const pathName = parsedUrl.pathname;
      const searchParams = parsedUrl.search;
      
      // Imprimir el resultado
      url_ = parsedUrl.href;
      console.log(
        `\n[${formattedDate}] Empieza proceso de envio de pdf hacia pdf viewer para ${nombrePDF}`
      );
      const response = await axios.get(url_, {
        method: "GET",
        responseType: "arraybuffer",
      });
      fs.writeFileSync(
        `./assets/pdf ${nombrePDF}.pdf`,
        Buffer.from(response.data)
      );
      res.set("Content-Type", "application/pdf");
      res.set("Content-Disposition", `attachment; filename="${nombrePDF}.pdf"`);
      res.send(
        Buffer.from(fs.readFileSync(path.resolve(`assets/pdf ${nombrePDF}.pdf`)))
      );
      fs.unlink(path.resolve(`assets/pdf ${nombrePDF}.pdf`), (error) => {
        if (error) {
          console.log(`[${formattedDate}] Ocurrió un error al eliminar el archivo:`, error);
        } else {
          console.log(`[${formattedDate}] Archivo ${nombrePDF} eliminado correctamente\n`);
        }
      });
    } else {
      console.log(
        `\n[${formattedDate}] Empieza proceso de envio de pdf hacia pdf viewer para ${nombrePDF}`
      );
      const response = await axios.get(url, {
        method: "GET",
        responseType: "arraybuffer",
      });
      fs.writeFileSync(
        `./assets/pdf ${nombrePDF}.pdf`,
        Buffer.from(response.data)
      );
      res.set("Content-Type", "application/pdf");
      res.set("Content-Disposition", `attachment; filename="${nombrePDF}.pdf"`);
      res.send(
        Buffer.from(fs.readFileSync(path.resolve(`assets/pdf ${nombrePDF}.pdf`)))
      );
      fs.unlink(path.resolve(`assets/pdf ${nombrePDF}.pdf`), (error) => {
        if (error) {
          console.log(`[${formattedDate}] Ocurrió un error al eliminar el archivo:`, error);
        } else {
          console.log(`[${formattedDate}] Archivo ${nombrePDF} eliminado correctamente\n`);
        }
      });
    }
  } catch (error) {
    console.error("Ocurrió un error:", error);
    res.status(500).send("Se produjo un error en el servidor");
  }
};

module.exports = { postPDF }; /* postPruebaDB, postPDF, postPdfActaViewer  */
