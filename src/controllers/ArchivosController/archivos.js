import fs from "node:fs";
import {
  //getDataDocumentosJugadores_LgKids,
  //postDataTablaTemp,

  getDataDocumentosJugadores_LgKids,
  getDataDocumentosEntrenadores_LgKids,
  postDataTablaTempJugadores,
  postDataTablaTempEntrenadores,
  getData_Contrato_Plantilla,
  updateDataTabla_Contrato_Plantilla,
  getData_Documentos_Pago_Medio,
  updateDataTabla_Documentos_Pago_Medio,
  postDataTabla_Pago_Medio
} from "../../db/ArchivosController DB/metodosArchivos";

import { getFormattedDate } from "../../controllers/MensajesFechasLogController/MensajeFechasLog";

const axios = require("axios");

const { obtenerExtension } = require("../../Esquemas/esquemas");

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// PARA MIGRAR DOCS DE MEDIOS
const postMigrar_Doc_Medios_Items = async (req, res) => {
  try {
    //// FALTA MODIFICAR
    const resultado = await getData_Documentos_Items();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_doc_item = fila["COD_DOC_ITEM"];
        const foto_filename = fila["FILENAME_FOTO"];
        const foto_mimetype = fila["MIMETYPE_FOTO"];

        //throw new Error("Error");
     
        if (foto_filename !== null && foto_mimetype !== null) {
          const extensionArchivo_foto = obtenerExtension(foto_mimetype);

          console.log("cod_doc_item: "+cod_doc_item);
          console.log("extensionArchivo_foto: "+extensionArchivo_foto);

          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/erp_ligapro/docFoto_items/${cod_doc_item}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Medios/Items/${cod_doc_item}.${extensionArchivo_foto}`,
            Buffer.from(response_documento.data)
          );


          //const objson = 
          await updateDataTabla_Documentos_Items(
            cod_doc_item,
            extensionArchivo_foto
          );
       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};


const postMigrar_Doc_Medios = async (req, res) => {
  try {
    //// FALTA MODIFICAR
    const resultado = await getData_Documentos_Medios();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_doc_medio = fila["COD_DOC_MEDIO"];
        const doc_filename = fila["FILENAME"];
        const doc_mimetype = fila["FILE_MIMETYPE"];

        //throw new Error("Error");
     
        if (doc_filename !== null && doc_mimetype !== null) {
          const extensionArchivo_doc = doc_mimetype; //obtenerExtension(doc_mimetype);

          console.log("cod_doc_medio: "+cod_doc_medio);
          console.log("extensionArchivo_doc: "+extensionArchivo_doc);

          //throw new Error("Error");

          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/erp_ligapro/docMedio/documento/${cod_doc_medio}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Medios/Medio/${cod_doc_medio}.${extensionArchivo_doc}`,
            Buffer.from(response_documento.data)
          );


          //const objson = 
          /* await updateDataTabla_Documentos_Medio(
            cod_doc_medio,
            extensionArchivo_doc
          ); */
       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};


const postMigrar_Doc_Reporteros = async (req, res) => {
  try {
    const resultado = await getData_Documentos_Reporteros();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_doc_reportero = fila["COD_DOC_REPORTERO"];
        const doc_filename = fila["FILENAME_FOTO"];
        const doc_mimetype = fila["MIMETYPE_FOTO"];
        
        //throw new Error("Error");
     
        if (doc_filename !== null && doc_mimetype !== null) {
          const extensionArchivo_doc = doc_mimetype;//obtenerExtension(doc_mimetype);

          console.log("cod_doc_reportero: "+cod_doc_reportero);
          console.log("extensionArchivo_doc: "+extensionArchivo_doc);

          //throw new Error("Error");

          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/erp_ligapro/doc_FotoReportero/${cod_doc_reportero}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Medios/Reportero/${cod_doc_reportero}.${extensionArchivo_doc}`,
            Buffer.from(response_documento.data)
          );


          //const objson = 
          /* await updateDataTabla_Documentos_Reportero(
            cod_doc_reportero,
            extensionArchivo_doc
          ); */
       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};


const postMigrar_Doc_Pagos_Medio = async (req, res) => {
  try {
    const resultado = await getData_Documentos_Pago_Medio();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_doc_pago_medio = fila["COD_DOC_PAGO_MEDIO"];
        const doc_filename = fila["FILENAME"];
        const doc_mimetype = fila["FILE_MIMETYPE"];
        
        //throw new Error("Error");
     
        if (doc_filename !== null && doc_mimetype !== null) {
          const extensionArchivo_doc = obtenerExtension(doc_mimetype);

          console.log("cod_doc_pago_medio: "+cod_doc_pago_medio);
          console.log("extensionArchivo_doc: "+extensionArchivo_doc);

          //throw new Error("Error");

          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/erp_ligapro/Doc_Pago_Medio/${cod_doc_pago_medio}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Medios/Pago_Medio/${cod_doc_pago_medio}.${extensionArchivo_doc}`,
            Buffer.from(response_documento.data)
          );


          //const objson = 
          await updateDataTabla_Documentos_Pago_Medio(
            cod_doc_pago_medio,
            extensionArchivo_doc
          );
       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};


const postMigrar_Doc_Pagos_Medio_factura = async (req, res) => {
  try {
    const resultado = await getData_Documentos_Pago_Medio();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_doc_pago_medio = fila["COD_DOC_PAGO_MEDIO"];
        const cod_pago_medio = fila["COD_PAGO_MEDIO"];
        const cod_medio = fila["COD_MEDIO"];
        const doc_filename = fila["FACT_XMLFILENAME"];
        const doc_mimetype = fila["FACT_XMLMIMETYPE"];
        
        //throw new Error("Error");
     
        if (doc_filename !== null && doc_mimetype !== null) {
          const extensionArchivo_doc = obtenerExtension(doc_mimetype);

          const objson = await postDataTabla_Pago_Medio(
            cod_pago_medio,cod_medio,doc_filename,extensionArchivo_doc
          );
          const secuencia_nombre_doc = objson.nextVal;

          console.log("cod_doc_pago_medio: "+cod_doc_pago_medio);
          //console.log("cod_pago_medio: "+cod_pago_medio);
          console.log("extensionArchivo_doc: "+extensionArchivo_doc);

          //throw new Error("Error");

          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/erp_ligapro/doc_FacturaXML_PagoMedio/${cod_doc_pago_medio}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Medios/Pago_Medio/${secuencia_nombre_doc}.${extensionArchivo_doc}`,
            Buffer.from(response_documento.data)
          );

       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};

// PARA MIGRAR DOCS DE CONTROL_ECONOMICO
const postMigrar_DocumentosTabla_ContratoPlantilla = async (req, res) => {
  try {
    const resultado = await getData_Contrato_Plantilla();
    if (resultado.length > 0) {
      //let contador = 0;
      for (const fila of resultado) {
        //contador = contador + 1;   
        const cod_contrato = fila["COD_CONTRATO"];
        const contrato_filename = fila["CONTRATO_FILENAME"];
        const contrato_mimetype = fila["CONTRATO_MIMETYPE"];
        const cod_anexo04_cpd = fila["COD_ANEXO4_CDP"];
        const foto_filename = fila["FOTO_FILENAME"];
        const foto_mimetype = fila["FOTO_MIMETYPE"];

         console.log("cod_contrato: "+cod_contrato);
         console.log("cod_anexo04_cpd: "+cod_anexo04_cpd);

        
        //throw(error)
        
        if (contrato_filename !== null && contrato_mimetype !== null && foto_filename !== null && foto_mimetype !== null) {
          const extensionArchivo_contrato = obtenerExtension(contrato_mimetype);
          const extensionArchivo_foto = obtenerExtension(foto_mimetype);


          // PARA MIGRAR EL DOCUMENTO PDF
          let response_documento = await axios.get(
            `https://ligaprocorp.ec/ords/control_economico/docContratoPlantilla/documento/${cod_anexo04_cpd}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );

         // console.log(response_documento);
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Control_Economico/Contrato_Plantilla/${cod_contrato}.${extensionArchivo_contrato}`,
            Buffer.from(response_documento.data)
          );

          // PARA MIGRAR LAS FOTOS
          let response_img = await axios.get(
            `https://ligaprocorp.ec/ords/control_economico/imgContratoPlantilla/${cod_anexo04_cpd}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/Control_Economico/Contrato_Plantilla/${cod_contrato}.${extensionArchivo_foto}`,
            Buffer.from(response_img.data)
          );

          //const objson = 
          await updateDataTabla_Contrato_Plantilla(
            cod_contrato,
            extensionArchivo_contrato,
            cod_anexo04_cpd,
            extensionArchivo_foto
          );
          //console.log(response_img);
          
       }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};


const postGuardaDocumentosTabla_Entrenadores = async (req, res) => {
  try {
    const resultado = await getDataDocumentosEntrenadores_LgKids();
    if (resultado.length > 0) {
      for (const fila of resultado) {
        const cod_tabla = fila["CODIGO_DOC"];
        const cod_jugador = fila["COD_ENTRENADOR"];
        const nombre_archivo_foto = fila["FILENAME"];
        const mimetype_file = fila["MIMETYPE"];
        const fotoBlob = fila["FOTO"];

        if (cod_jugador !== null && fotoBlob !== null) {
          const extensionArchivo = obtenerExtension(mimetype_file);
          const objson = await postDataTablaTempEntrenadores(
            cod_jugador,
            nombre_archivo_foto,
            mimetype_file
          );
          const secuencia_nombre_doc = objson.nextVal;
          //const url = URL.createObjectURL(dataLob)
          let response_doc_foto = await axios.get(
            `https://torneomunicipaldefutbolinfantojuvenil.ec/ords/xepdb1/alcaldiagye/img_entrenadores/${cod_jugador}`,
            {
              method: "GET",
              responseType: "arraybuffer",
            }
          );
          fs.writeFileSync(
            `C:/Users/Administrator/Documents/Documentos_Liga/LigaProKids/Entrenadores/${secuencia_nombre_doc}.${extensionArchivo}`,
            Buffer.from(response_doc_foto.data)
          );
        }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};

const postGuardaDocumentosTabla_Jugadores = async (req, res) => {
  try {
    const resultado = await getDataDocumentosJugadores_LgKids();
    if (resultado.length > 0) {
      for (const fila of resultado) {
        const cod_tabla = fila["CODIGO"];
        const cod_jugador = fila["CODIGO1"];
        const nombre_archivo_foto = fila["FOTO_FILENAME"];
        const mimetype_file = fila["FOTO_MIMETYPE"];
        const fotoBlob = fila["FOTO"];
        const documentoFileName = fila["DOC_FILENAME"];
        const documentoMimetype = fila["DOC_MIMETYPE"];
        const documentoBlob = fila["DOCUMENTO"];

        if (
          cod_jugador !== null &&
          (fotoBlob !== null || documentoBlob !== null)
        ) {
          let extensionArchivo = null;
          if (fotoBlob !== null) {
            extensionArchivo = obtenerExtension(mimetype_file);
          }
          let extensionArchivoPdf = null;
          if (documentoBlob !== null) {
            extensionArchivoPdf = obtenerExtension(documentoMimetype);
          }
          const objson = await postDataTablaTempJugadores(
            cod_jugador,
            nombre_archivo_foto,
            mimetype_file,
            documentoFileName,
            documentoMimetype
          );
          const secuencia_nombre_doc = objson.nextVal;
          //const url = URL.createObjectURL(dataLob)

          if (fotoBlob !== null) {
            let response_doc_foto = await axios.get(
              `https://torneomunicipaldefutbolinfantojuvenil.ec/ords/xepdb1/alcaldiagye/img_jugadores/${cod_jugador}`,
              {
                method: "GET",
                responseType: "arraybuffer",
              }
            );
            fs.writeFileSync(
              `C:/Users/Administrator/Documents/Documentos_Liga/LigaProKids/Jugadores/${secuencia_nombre_doc}.${extensionArchivo}`,
              Buffer.from(response_doc_foto.data)
            );
          }

          if (documentoBlob !== null) {
            let response_doc = await axios.get(
              `https://torneomunicipaldefutbolinfantojuvenil.ec/ords/xepdb1/alcaldiagye/docViewerDocJugador/documento/${cod_jugador}/${cod_tabla}`,
              {
                method: "GET",
                responseType: "arraybuffer",
              }
            );
            fs.writeFileSync(
              `C:/Users/Administrator/Documents/Documentos_Liga/LigaProKids/Jugadores/${secuencia_nombre_doc}.${extensionArchivoPdf}`,
              Buffer.from(response_doc.data)
            );
          }
        }
      }
    } else {
      return res
        .status(404)
        .send("No hubo datos en la consulta de documentos.");
    }
    return res.status(200).json({
      status: 200,
      message: "Proceso culminado con exito",
    });
  } catch (err) {
    console.error(err);
  }
};

const postDocumentoFormulario = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta, mimetype } = req.body;
  if (!req.files || !req.files["doc"] || req.files["doc"] == undefined) {
    if (!req.files["doc"]) {
      console.log(
        `[${formattedDate}] No se ingreso ningun documento para guardar.`
      );
      return res.status(404).json({
        status: "E",
        message: `No se ha ingresado el documento, por favor verifique.`,
        code_http: 401,
      });
    }
  }
  if (!id_documento || !nombreCarpeta || !mimetype) {
    if (!id_documento) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'id_documento', por favor verifique.",
        code_http: 401,
      });
    } else if (!nombreCarpeta) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
        code_http: 401,
      });
    } else if (!mimetype) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'mimetype', por favor verifique.",
        code_http: 401,
      });
    }
  } else {
    console.log(
      `[${formattedDate}] Inicia proceso de guardado de documentos ${nombreCarpeta}`
    );

    const documento_subido = req.files.doc;

    try {
      if (
        nombreCarpeta === "LigaProKids/Jugadores" ||
        nombreCarpeta === "LigaProKids/Entrenadores" ||
        nombreCarpeta === "Control_Economico/Contrato_Plantilla"
      ) {
        if (mimetype.includes(",")) {
          const l_mimetypes = mimetype.split(",");
          const l_documentos_id = id_documento.split(",");
          for (let i = 0; i < l_documentos_id.length; i++) {
            await fs.promises.rename(
              documento_subido[i]["path"],
              `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id[i]}.${l_mimetypes[i]}`,
              (err) => {
                if (err) throw err;
                console.log(
                  `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id[i]}.${l_mimetypes[i]}`
                );
              }
            );
          }
        } else {
          const l_mimetypes = mimetype;
          const l_documentos_id = id_documento;
          await fs.promises.rename(
            documento_subido[0]["path"],
            `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`,
            (err) => {
              if (err) throw err;
              console.log(
                `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
              );
            }
          );
        }
      } else {
        const l_mimetypes = mimetype;
        const l_documentos_id = id_documento;
        await fs.promises.rename(
          documento_subido[0]["path"],
          `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`,
          (err) => {
            if (err) throw err;
            console.log(
              `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
            );
          }
        );
        console.log(
          `[${formattedDate}] Archivo archivo se guardo exitosamente en C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
        );
      }

      return res.status(200).json({
        status: "A",
        message: "Documentos guardados exitosamente",
      });
    } catch (error) {
      console.log(error);
      return res.status(404).json({
        status: "E",
        message: `Ocurrio un error al guardar el documento`,
      });
    }
  }
};

const postDocumentoFormulario_General = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta, mimetype } = req.body;
  console.log(`[${formattedDate}] Entrando a postDocumentoFormulario_General`);

  if (!req.files || !req.files["doc"] || req.files["doc"] == undefined) {
    if (!req.files["doc"]) {
      console.log(
        `[${formattedDate}] No se ingreso ningun documento para guardar.`
      );
      return res.status(404).json({
        status: "E",
        message: `No se ha ingresado el documento, por favor verifique.`,
        code_http: 401,
      });
    }
  }
  if (!id_documento || !nombreCarpeta || !mimetype) {
    if (!id_documento) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'id_documento', por favor verifique.",
        code_http: 401,
      });
    } else if (!nombreCarpeta) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
        code_http: 401,
      });
    } else if (!mimetype) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
        code_http: 401,
      });
    }
  } else {
    console.log(
      `[${formattedDate}] Inicia proceso de guardado de documentos ${nombreCarpeta}`
    );

    const documento_subido = req.files.doc;

    try {
      if (
        nombreCarpeta === "LigaProKids/Jugadores" ||
        nombreCarpeta === "Control_Economico/Contrato_Plantilla"
      ) {
        if (mimetype.includes(",")) {
          const l_mimetypes = mimetype.split(",");
          const l_documentos_id = id_documento.split(",");
          for (let i = 0; i < l_documentos_id.length; i++) {
            await fs.promises.rename(
              documento_subido[i]["path"],
              `C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id[i]}.${l_mimetypes[i]}`,
              (err) => {
                if (err) throw err;
                console.log(
                  `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id[i]}.${l_mimetypes[i]}`
                );
              }
            );
          }
        } else {
          const l_mimetypes = mimetype;
          const l_documentos_id = id_documento;
          await fs.promises.rename(
            documento_subido[0]["path"],
            `C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`,
            (err) => {
              if (err) throw err;
              console.log(
                `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
              );
            }
          );
        }
      } else {
        const l_mimetypes = mimetype;
        const l_documentos_id = id_documento;
        await fs.promises.rename(
          documento_subido[0]["path"],
          `C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`,
          (err) => {
            if (err) throw err;
            console.log(
              `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
            );
          }
        );
        console.log(
          `[${formattedDate}] Archivo archivo se guardo exitosamente en C:/Users/Administrator/Documents/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
        );
      }

      return res.status(200).json({
        status: "A",
        message: "Documentos guardados exitosamente",
      });
    } catch (error) {
      console.log(error);
      return res.status(404).json({
        status: "E",
        message: `Ocurrio un error al guardar el documento`,
      });
    }
  }
};

const getFotosDocumentosLiga = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta } = req.query;
  if (!id_documento) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'id_documento' no ha sido enviado",
      code_http: 404,
    });
  }
  if (!nombreCarpeta) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'nombreCarpeta' no ha sido enviado",
      code_http: 404,
    });
  }
  console.log(`[${formattedDate}] Comienza el envio de foto:  ${id_documento}`);
  console.log(`[${formattedDate}] Carpeta: ${nombreCarpeta}`);
  const datos = id_documento.split(".");
  const id_foto = datos[0];
  const mimetype = datos[1];
  if (!mimetype) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'mimetype' no ha sido enviado",
      code_http: 404,
    });
  }
  const pathFoto = `C:/Users/Administrator/Documents/${nombreCarpeta}/${id_documento}`;
  if (!fs.existsSync(pathFoto)) {
    return res.status(404).json({
      status: "E",
      message: "El archivo no existe",
      code_http: 404,
    });
  }
  const foto = await fs.promises.readFile(pathFoto);
  res.set("Content-Type", `image/${mimetype}`);
  res.set("Content-Disposition", `attachment; filename="${id_foto}"`);
  return res.status(200).send(Buffer.from(foto));
  /* fs.readdir(
    `C:/Documentos/Firmados/Documentos_ERP/Educacion_Continua/imagenes_cursos/`,
    async (err, archivos) => {
      if (err) {
        console.error("Error al leer el directorio:", err);
        return;
      }

      const archivoEncontrado = archivos.find((archivo) => {
        return path.basename(archivo, path.extname(archivo)) === id_documento;
      });

      if (archivoEncontrado) {
        // Aquí puedes extraer la extensión si lo necesitas
        const extension = path.extname(archivoEncontrado);

        let rutaFoto = pathFoto + extension;
        const foto = await fs.promises.readFile(rutaFoto);
        res.setHeader("Content-Type", "image/jpeg");
        res.status(200).send(Buffer.from(foto));
      } else {
        res.status(200).json({
          status: "E",
          message:"Foto no encontrada"
        });
        console.log("Archivo no encontrado.");
      }
    }
  ); */
};

const getArchivoDocumentos = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta, mimetype } = req.query;
  if (!id_documento || !nombreCarpeta) {
    if (!id_documento) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'id_documento', por favor verifique.",
      });
    }
    if (!nombreCarpeta) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
      });
    }
  } else {
    console.log(
      `[${formattedDate}] Obtener Archivos de ${nombreCarpeta} con el id_documento ${id_documento}`
    );
    try {
      const data = await fs.promises.readFile(
        `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}\\${id_documento}`
      );
      console.log(data);
      res.set("Content-Disposition", `attachment; filename="${id_documento}"`);
      if (["png", "jpg", "jpeg"].includes(mimetype)) {
        res.set("Content-Type", `image/${mimetype}`);
      } else {
        res.set("Content-Type", `application/${mimetype}`);
      }
      return res.status(200).send(Buffer.from(data));
    } catch (error) {
      console.log("Error: ", error);
      return res.status(500).json({
        status: "E",
        message: "Error al encontrar el documento, por favor verifique.",
      });
    }
  }
};

const getArchivoDocumentoGeneral = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta, mimetype } = req.query;
  if (!id_documento || !nombreCarpeta) {
    if (!id_documento) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'id_documento', por favor verifique.",
      });
    }
    if (!nombreCarpeta) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
      });
    }
  } else {
    console.log(
      `[${formattedDate}] Obtener Archivos de ${nombreCarpeta} con el id_documento ${id_documento}`
    );
    try {
      const data = await fs.promises.readFile(
        `C:/Users/Administrator/Documents/${nombreCarpeta}\\${id_documento}`
      );
      res.set("Content-Disposition", `attachment; filename="${id_documento}"`);
      if (["png", "jpg", "jpeg"].includes(mimetype)) {
        res.set("Content-Type", `image/${mimetype}`);
      } else {
        res.set("Content-Type", `application/${mimetype}`);
      }
      return res.status(200).send(Buffer.from(data));
    } catch (error) {
      console.log("Error: ", error);
      return res.status(500).json({
        status: "E",
        message: "Error al encontrar el documento, por favor verifique.",
      });
    }
  }
};


const getFotosDocumentosGeneral = async (req, res) => {
  // Obtener la fecha y hora actual
  const currentDate = new Date();
  // Restar una hora para ajustar a tu zona horaria
  currentDate.setHours(currentDate.getHours());
  // Formatear la fecha y hora
  //const formattedDate = currentDate.toISOString();
  const formattedDate = `${currentDate.getFullYear()}-${(
    currentDate.getMonth() + 1
  )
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

  const { id_documento, nombreCarpeta } = req.query;
  if (!id_documento) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'id_documento' no ha sido enviado",
      code_http: 404,
    });
  }
  if (!nombreCarpeta) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'nombreCarpeta' no ha sido enviado",
      code_http: 404,
    });
  }
  console.log(`[${formattedDate}] Comienza el envio de foto:  ${id_documento}`);
  console.log(`[${formattedDate}] Carpeta: ${nombreCarpeta}`);
  const datos = id_documento.split(".");
  const id_foto = datos[0];
  const mimetype = datos[1];
  if (!mimetype) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'mimetype' no ha sido enviado",
      code_http: 404,
    });
  }
  const pathFoto = `C:/Users/Administrator/Documents/${nombreCarpeta}/${id_documento}`;
  if (!fs.existsSync(pathFoto)) {
    return res.status(404).json({
      status: "E",
      message: "El archivo no existe",
      code_http: 404,
    });
  }
  const foto = await fs.promises.readFile(pathFoto);
  res.set("Content-Type", `image/${mimetype}`);
  res.set("Content-Disposition", `attachment; filename="${id_foto}"`);
  return res.status(200).send(Buffer.from(foto));
  /* fs.readdir(
    `C:/Documentos/Firmados/Documentos_ERP/Educacion_Continua/imagenes_cursos/`,
    async (err, archivos) => {
      if (err) {
        console.error("Error al leer el directorio:", err);
        return;
      }

      const archivoEncontrado = archivos.find((archivo) => {
        return path.basename(archivo, path.extname(archivo)) === id_documento;
      });

      if (archivoEncontrado) {
        // Aquí puedes extraer la extensión si lo necesitas
        const extension = path.extname(archivoEncontrado);

        let rutaFoto = pathFoto + extension;
        const foto = await fs.promises.readFile(rutaFoto);
        res.setHeader("Content-Type", "image/jpeg");
        res.status(200).send(Buffer.from(foto));
      } else {
        res.status(200).json({
          status: "E",
          message:"Foto no encontrada"
        });
        console.log("Archivo no encontrado.");
      }
    }
  ); */
};


const getImagenesCorreo = async (req, res) => {
  // Obtener la fecha y hora actual
  const formattedDate = getFormattedDate();
  let foto = null;
  // SOLO VA TENER UN PARAMETRO QUE ES EL ID_DOCUMENTO [123.formato_imagen]
  const { id_documento } = req.query; //
  // { id_documento, nombreCarpeta }
  const nombreCarpeta = "Imagenes_correos";

  if (!id_documento) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'id_documento' no ha sido enviado",
      code_http: 404,
    });
  }

  // MENSAJE DE EJECUCION PARA EL ENVIO DE LA FOTO
  console.log(`[${formattedDate}] Comienza el envio de imagen para correos con nombre: ${id_documento}`);
  console.log(
    `[${formattedDate}] Carpeta: C:/Users/Administrator/Documents/${nombreCarpeta} `
  );

  // SEPARA EL NOMBRE DE LA IMAGEN Y EL MIMETYPE
  const datos = id_documento.split(".");
  //const id_foto = datos[0];
  const mimetype = datos[1];

  // console.log("Nombre del documento es: "+id_documento);
  // console.log("La carpeta es : "+nombreCarpeta);
  // console.log("datos: "+datos);

  // VALIDA SI HA INGRESADO EL MIMETYPE
  if (!mimetype) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'mimetype' no ha sido enviado",
      code_http: 404,
    });
  }
  // PATH DE LA CARPETA DONDE SE GUARDAN LAS IMAGENES
  const pathFoto = `C:/Users/Administrator/Documents/${nombreCarpeta}/${id_documento}`;
  //const pathFoto = `C:/Documentos/Firmados/Fotos/${id_documento}`;

  // VALIDA SI EXISTE ESA FOTO CON ESE id_documento EN LA CARPETA
  if (!fs.existsSync(pathFoto)) {
    // SI NO EXISTE LA FOTO, ENVIA LA IMAGEN sinFoto.jpg
    foto = await fs.promises.readFile(
      `C:/Users/Administrator/Documents/${nombreCarpeta}/sinfoto.png`
    );
    // Establecer las cabeceras de respuesta para indicar que se envía una imagen con su formato de imagen
    res.set("Content-Type", `image/jpg`);
    console.log(
      `[${formattedDate}] Envio de imagen sinfoto correctamente de la carpeta : ${nombreCarpeta}`
    );
    return res.status(404).send(Buffer.from(foto));
  } else {
    // LEE LA IMAGEN DE LA CARPETA
    foto = await fs.promises.readFile(pathFoto);
    // Establecer las cabeceras de respuesta para indicar que se envía una imagen con su formato de imagen
    res.set("Content-Type", `image/${mimetype}`);
    console.log(
      `[${formattedDate}] Envio la imagen correctamente de la carpeta : ${nombreCarpeta}`
    );
    return res.status(200).send(Buffer.from(foto));
  }
};

// PARA RETORNAR LAS IMAGENES DE LAS PAGINAS
const getImagenesApp = async (req, res) => {
  // Obtener la fecha y hora actual
  const formattedDate = getFormattedDate();
  let foto = null;
  // SOLO VA TENER UN PARAMETRO QUE ES EL ID_DOCUMENTO [123.formato_imagen]
  const { id_documento } = req.query; //
  // { id_documento, nombreCarpeta }
  //const nombreCarpeta = "Imagenes_correos";

  if (!id_documento) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'id_documento' no ha sido enviado",
      code_http: 404,
    });
  }

  // MENSAJE DE EJECUCION PARA EL ENVIO DE LA FOTO
  console.log(`[${formattedDate}] Comienza el envio de imagen para correos con nombre: ${id_documento}`);
  console.log(
    `[${formattedDate}] Carpeta: C:/Users/Administrator/Documents/${id_documento} `
  );

  // SEPARA EL NOMBRE DE LA IMAGEN Y EL MIMETYPE
  const datos = id_documento.split(".");
  //const id_foto = datos[0];
  const mimetype = datos[1];

  // console.log("Nombre del documento es: "+id_documento);
  // console.log("La carpeta es : "+nombreCarpeta);
  // console.log("datos: "+datos);

  // VALIDA SI HA INGRESADO EL MIMETYPE
  if (!mimetype) {
    return res.status(404).json({
      status: "E",
      message: "El campo 'mimetype' no ha sido enviado",
      code_http: 404,
    });
  }
  // PATH DE LA CARPETA DONDE SE GUARDAN LAS IMAGENES
  const pathFoto = `C:/Users/Administrator/Documents/${id_documento}`;
  //const pathFoto = `C:/Documentos/Firmados/Fotos/${id_documento}`;

  // VALIDA SI EXISTE ESA FOTO CON ESE id_documento EN LA CARPETA
  if (!fs.existsSync(pathFoto)) {
    // SI NO EXISTE LA FOTO, ENVIA LA IMAGEN sinFoto.jpg
    foto = await fs.promises.readFile(
      `C:/Users/Administrator/Documents/sinfoto.png`
    );
    // Establecer las cabeceras de respuesta para indicar que se envía una imagen con su formato de imagen
    res.set("Content-Type", `image/jpg`);
    console.log(
      `[${formattedDate}] Envio de imagen sinfoto correctamente de la carpeta : ${id_documento}`
    );
    return res.status(404).send(Buffer.from(foto));
  } else {
    // LEE LA IMAGEN DE LA CARPETA
    foto = await fs.promises.readFile(pathFoto);
    // Establecer las cabeceras de respuesta para indicar que se envía una imagen con su formato de imagen
    res.set("Content-Type", `image/${mimetype}`);
    console.log(
      `[${formattedDate}] Envio la imagen correctamente de la carpeta : ${id_documento}`
    );
    return res.status(200).send(Buffer.from(foto));
  }
};


const getArchivoDocumentosNoAuth = async (req, res) => {
  const { id_documento, nombreCarpeta, mimetype } = req.query;
  if (!id_documento || !nombreCarpeta) {
    if (!id_documento) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'id_documento', por favor verifique.",
      });
    }
    if (!nombreCarpeta) {
      return res.status(404).json({
        status: "E",
        message: "Falta el 'nombreCarpeta', por favor verifique.",
      });
    }
  } else {
    console.log(
      `Obtener Archivos de ${nombreCarpeta} con el id_documento ${id_documento}`
    );
    try {
      const data = await fs.promises.readFile(
        `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}\\${id_documento}`
      );
      res.set("Content-Disposition", `attachment; filename="${id_documento}"`);
      if (["png", "jpg", "jpeg"].includes(mimetype)) {
        res.set("Content-Type", `image/${mimetype}`);
      } else {
        res.set("Content-Type", `application/${mimetype}`);
      }
      return res.status(200).send(Buffer.from(data));
    } catch (error) {
      console.log("Error: ", error);
      return res.status(500).json({
        status: "E",
        message: "Error al encontrar el documento, por favor verifique.",
      });
    }
  }
};

const deleteArchivosDocumentos = async (req, res) => {
  const { id_documento, mimetype, nombreCarpeta } = req.body;
  const errores = [];

  if (!id_documento) {
    errores.push("Falta el 'id_documento', por favor verifique.");
  }
  if (!mimetype) {
    errores.push("Falta el 'mimetype', por favor verifique.");
  }
  if (!nombreCarpeta) {
    errores.push("Falta el 'nombreCarpeta', por favor verifique.");
  }

  if (errores.length > 0) {
    return res.status(404).json({ status: "E", message: errores.join("\n") });
  }

  console.log(
    "Se eliminará el documento de la carpeta " +
      nombreCarpeta +
      " con el ID: " +
      id_documento
  );

  const pathDoc = `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${id_documento}.${mimetype}`;

  if (fs.existsSync(pathDoc)) {
    try {
      await fs.promises.unlink(
        `C:/Users/Administrator/Documents/Documentos_Liga/${nombreCarpeta}/${id_documento}.${mimetype}`
      );
    } catch (error) {
      return res
        .status(404)
        .json({
          status: "E",
          message:
            "Ocurrió un error  al tratar de eliminar el documento del servidor.",
        });
    }
    return res
      .status(200)
      .json({ status: "A", message: "Documento eliminado correctamente." });
  } else {
    res
      .status(404)
      .json({
        status: "E",
        message: `El archivo ${id_documento}.${mimetype} no existe en la carpeta ${nombreCarpeta}.`,
      });
    console.log(
      `El archivo ${id_documento}.${mimetype} no existe en la carpeta ${nombreCarpeta}.\n`
    );
  }
};

module.exports = {
  postGuardaDocumentosTabla_Entrenadores,
  postGuardaDocumentosTabla_Jugadores,
  postDocumentoFormulario,
  getArchivoDocumentos,
  getArchivoDocumentosNoAuth,
  getFotosDocumentosLiga,
  deleteArchivosDocumentos,
  postMigrar_DocumentosTabla_ContratoPlantilla,
  postMigrar_Doc_Pagos_Medio_factura,
  // PARA APP CV
  postDocumentoFormulario_General,
  getArchivoDocumentoGeneral,
  getFotosDocumentosGeneral,
  getImagenesCorreo,
  getImagenesApp
};
