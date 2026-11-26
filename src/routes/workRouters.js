/**
 * Archivo en donde se deben importar y agregar cada ruta que sea necesaria, ya sea GET, POST, PUT o DELETE
 */

const express = require("express");
const router = express.Router();
const multer = require("multer");

// Configuración de multer para almacenar los archivos en una carpeta
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  },
});

const upload = multer({ storage });

const {
  getWaitingURL,
  pageInDeveloper,
} = require("../controllers/handlerEvents");

const { postPDF } = require("../controllers/signautomatico");

//autenticacion
const { authenticate } = require("../Auth/autenticacion");

//Archivos Enpoints
const {
  postGuardaDocumentosTabla_Entrenadores,
  postGuardaDocumentosTabla_Jugadores,
  postDocumentoFormulario,
  getArchivoDocumentos,
  deleteArchivosDocumentos,
  getFotosDocumentosLiga,
  postMigrar_Doc_Pagos_Medio_factura,  //getArchivoDocumentosNoAuth
  getImagenesCorreo,
  getImagenesApp,
  // PARA APP CV
  postDocumentoFormulario_General,
  getArchivoDocumentoGeneral,
  getFotosDocumentosGeneral,
} = require("../controllers/ArchivosController/archivos");

const {
  postEnviarJson_InfoFixture,
  postEnviarJson_InfoTabla_Resultados,
  postEnviarJson_InfoTabla_Posiciones,
  postEnviarJson_InfoTabla_Goleadores,
  postEnviarJson_InfoTabla_Amonestaciones,
  postEnviarJson_Fases,
  postEnviarJson_Jornadas,
  postEnviarJson_Goleadores_Categoria
} = require("../controllers/DataEnvioController/DatosFixture");


const {
  ejecutarFirmaXADES,
  firmarComprobante,
  enviarComprobanteSRI,
  autorizarComprobanteSRI
} = require("../controllers/FirmasXML/Firma_XML_Xades");

const {
  ejecutarFirma
} = require("../controllers/FirmasXML/FirmaXML");

const {
  ejecutarFirmaXml2
} = require("../controllers/FirmasXML/OtroFirmaXML");

const {
  ejecutarFirmaXml4,
  postDocArchivoXML
  //inspeccionarCertificado,
 // diagnosticoCompleto
} = require("../controllers/FirmasXML/FirmaXML_copy");

const {
  ejecutarFirmaXml3
} = require("../controllers/FirmasXML/FinalFirmaXML");

const {
  ejecutarFirmaXMLDSIG
} = require("../controllers/FirmasXML/FirmaXML_XMLDSIG");
const { default: asyncHandler } = require("../middlewares/asyncHandler");


router.get("/waiting", getWaitingURL).get("/nextPage", pageInDeveloper);

// Para visualizar documentos PDF consumiendo una url externa (Para reportes de Jasper Report)
router.post("/pdf_return", postPDF);

// ENDPOINTS PARA MANEJO DE ARCHIVOS
// Solo para Migracion de Archivos de APEX al Servidor

// PARA LIGA

router
.post("/migrarDocumentos", authenticate, postMigrar_Doc_Pagos_Medio_factura)

router
.post("/infoFixtureJornada", authenticate, postEnviarJson_InfoFixture)
.post("/infoTablaResultados", authenticate, postEnviarJson_InfoTabla_Resultados)
.post("/infoTablaPosiciones", authenticate, postEnviarJson_InfoTabla_Posiciones)
.post("/infoTablaGoleadores", authenticate, postEnviarJson_InfoTabla_Goleadores)
.post("/infoTablaAmonestaciones", authenticate, postEnviarJson_InfoTabla_Amonestaciones)
.post("/infoFases", authenticate, postEnviarJson_Fases)
.post("/infoJornadas", authenticate, postEnviarJson_Jornadas)
.post("/infoGoleadoresxCategoria", authenticate, postEnviarJson_Goleadores_Categoria)


// Solo para Guardar, Eliminar y Visualizar documentos del servidor
  .post("/saveDocuments",authenticate, upload.fields([{ name: "doc", maxCount: 5 }]),postDocumentoFormulario)
  
  .get("/getDocuments", authenticate, getArchivoDocumentos);
  router
  .post("/deleteDocuments", authenticate, deleteArchivosDocumentos);
  router
  .get("/getImagenesDocsLiga",getFotosDocumentosLiga);


  // PARA IMAGENES DE LOS CORREOS
    router.get("/getImagenCorreo",getImagenesCorreo);

   // PARA IMAGENES DE LAS APPS
   router.get("/getImagenApps",getImagenesApp);


  ///// PARA APP CV
  router.post("/saveDocumentsGeneral",authenticate, upload.fields([{ name: "doc", maxCount: 5 }]),postDocumentoFormulario_General)
  .get("/getDocumentsGeneral", authenticate, getArchivoDocumentoGeneral)
  .get("/getImagenesDocsGeneral",getFotosDocumentosGeneral);
  //router.get("/getDocumentsNoAuth", getArchivoDocumentosNoAuth);


  // ENDPOINTS PARA FIRMAR XML
  router.post("/FirmarXML_XADES",ejecutarFirmaXADES);
  router.post("/FirmarXML",ejecutarFirma);
  router.post("/FirmarXML2",ejecutarFirmaXml2);
  router.post("/FirmarXML3",ejecutarFirmaXml3);
  router.post("/FirmarXML4",ejecutarFirmaXml4);
  router.post("/firmar-comprobante",asyncHandler(firmarComprobante));
  router.post("/enviar-comprobante",asyncHandler(enviarComprobanteSRI));
  router.post("/consultar-comprobante",asyncHandler(autorizarComprobanteSRI));
  router.get("/prueba-log",(req, res) => {
    console.log("✅ LOG DE PRUEBA: el endpoint fue llamado");
    
    // También puedes loggear algo del request
    console.log("Headers:", req.headers);
    console.log("Query Params:", req.query);
  
    res.json({
      message: "Logs enviados al servidor. Revisa la consola."
    });
  });
  
  //----
  router.post("/Firmar_XMLDSIG",ejecutarFirmaXMLDSIG);
  //---
  //router.post("/FirmarXML_Final",postDocArchivoXML);
  router.post("/FirmarXML_Final",authenticate, upload.fields([{ name: "doc", maxCount: 1 }]),postDocArchivoXML);

 // router.post("/InspecionarCert",inspeccionarCertificado);
 // router.post("/DiagnosticoCert",diagnosticoCompleto);
  

module.exports = router;