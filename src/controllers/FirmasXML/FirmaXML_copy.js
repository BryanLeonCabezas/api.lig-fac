const fs = require("fs");
const path = require("path");
const forge = require("node-forge");
const { SignedXml } = require("xml-crypto");

// RUTAS EXACTAS para tus certificados
const RUTAS_CERTIFICADOS = {
    raiz: "C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_ca.cer",
    intermedio: "C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_subca_2.cer"
};

// Función para cargar P12 (esta está correcta)
function loadP12(p12Path, password) {
    const p12Buffer = fs.readFileSync(p12Path);
    const p12Asn1 = forge.asn1.fromDer(p12Buffer.toString("binary"), false);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);

    let privateKey, certificate;
    
    for (const safeContent of p12.safeContents) {
        for (const bag of safeContent.safeBags) {
            if (bag.type === forge.pki.oids.pkcs8ShroudedKeyBag && !privateKey) {
                privateKey = forge.pki.privateKeyToPem(bag.key);
            }
            if (bag.type === forge.pki.oids.certBag && !certificate) {
                certificate = forge.pki.certificateToPem(bag.cert);
            }
            if (privateKey && certificate) break;
        }
        if (privateKey && certificate) break;
    }

    if (!privateKey || !certificate) {
        throw new Error("No se pudo extraer clave o certificado del P12");
    }

    return { privateKey, certificate };
}

// 🔥 FUNCIÓN CORREGIDA - cargarCertificadosPublicos
function cargarCertificadosPublicos() {
    try {
        console.log("📁 Cargando certificados públicos de Security Data...");
        
        // ✅ CORRECCIÓN: Cargar según el formato de cada archivo
        const cargarCertificado = (ruta) => {
            const contenido = fs.readFileSync(ruta, 'utf8');
            
            // Si ya está en formato PEM (texto)
            if (contenido.includes('-----BEGIN CERTIFICATE-----')) {
                console.log(`✅ ${path.basename(ruta)}: Formato PEM`);
                return contenido;
            }
            
            // Si está en formato DER (binario), convertir
            console.log(`🔄 ${path.basename(ruta)}: Formato DER, convirtiendo...`);
            const buffer = fs.readFileSync(ruta, 'binary');
            const der = forge.util.createBuffer(buffer);
            const asn1 = forge.asn1.fromDer(der);
            const cert = forge.pki.certificateFromAsn1(asn1);
            return forge.pki.certificateToPem(cert);
        };

        // Cargar ambos certificados
        const raizPem = cargarCertificado(RUTAS_CERTIFICADOS.raiz);
        const intermedioPem = cargarCertificado(RUTAS_CERTIFICADOS.intermedio);
        
        console.log("✅ Certificados públicos cargados correctamente");
        
        return {
            raiz: raizPem,
            intermedio: intermedioPem
        };
        
    } catch (error) {
        console.error("❌ Error cargando certificados públicos:", error.message);
        
        // Verificar que los archivos existan
        console.log("\n🔍 Verificando existencia de archivos:");
        console.log("Raíz existe:", fs.existsSync(RUTAS_CERTIFICADOS.raiz));
        console.log("Intermedio existe:", fs.existsSync(RUTAS_CERTIFICADOS.intermedio));
        
        throw error;
    }
}

// Función para verificar la cadena completa
function verificarCadenaCompleta(p12Path, password) {
    try {
        const { certificate } = loadP12(p12Path, password);
        const certificadosPublicos = cargarCertificadosPublicos();
        
        const tuCert = forge.pki.certificateFromPem(certificate);
        const intermedioCert = forge.pki.certificateFromPem(certificadosPublicos.intermedio);
        const raizCert = forge.pki.certificateFromPem(certificadosPublicos.raiz);
        
        console.log("\n🔐 VERIFICACIÓN COMPLETA DE CADENA:");
        console.log("====================================");
        
        console.log("\n1. TU CERTIFICADO:");
        console.log("   Emisor:", tuCert.issuer.attributes.find(a => a.name === 'commonName')?.value);
        
        console.log("\n2. CERTIFICADO INTERMEDIO (SUBCA-2):");
        console.log("   Subject:", intermedioCert.subject.attributes.find(a => a.name === 'commonName')?.value);
        console.log("   Emisor:", intermedioCert.issuer.attributes.find(a => a.name === 'commonName')?.value);
        
        console.log("\n3. CERTIFICADO RAÍZ:");
        console.log("   Subject:", raizCert.subject.attributes.find(a => a.name === 'commonName')?.value);
        
        // Verificar cadena
        const emisorTuCert = tuCert.issuer.attributes.find(a => a.name === 'commonName')?.value;
        const subjectIntermedio = intermedioCert.subject.attributes.find(a => a.name === 'commonName')?.value;
        
        const emisorIntermedio = intermedioCert.issuer.attributes.find(a => a.name === 'commonName')?.value;
        const subjectRaiz = raizCert.subject.attributes.find(a => a.name === 'commonName')?.value;
        
        if (emisorTuCert === subjectIntermedio) {
            console.log("\n✅ SUBCA-2 emitió tu certificado: CORRECTO");
        } else {
            console.log("\n❌ ERROR: SUBCA-2 NO emitió tu certificado");
            return false;
        }
        
        if (emisorIntermedio === subjectRaiz) {
            console.log("✅ Raíz emitió a SUBCA-2: CORRECTO");
            console.log("\n✅✅✅ CADENA COMPLETA VALIDADA");
            return true;
        } else {
            console.log("❌ ERROR: El raíz NO emitió a SUBCA-2");
            return false;
        }
        
    } catch (error) {
        console.error("Error en verificación:", error.message);
        return false;
    }
}

// Función completa de firma para SRI
function firmarXmlParaSRI(xmlString, p12Path, password) {
    console.log("🔏 Iniciando firma electrónica para SRI...");
    
    const { privateKey, certificate } = loadP12(p12Path, password);
    const certificadosPublicos = cargarCertificadosPublicos();
    
    // Asegurar que el XML tenga el ID correcto
    let xmlToSign = xmlString;
    if (!xmlToSign.includes('id="comprobante"')) {
        xmlToSign = xmlToSign.replace('<factura', '<factura id="comprobante"');
    }

    const sig = new SignedXml();
    sig.signingKey = privateKey;
    sig.signatureAlgorithm = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256";
    sig.canonicalizationAlgorithm = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

    // Cadena de certificación COMPLETA para SRI
    sig.keyInfoProvider = {
        getKeyInfo: () => {
            const certs = [
                certificate, // Tu certificado
                certificadosPublicos.intermedio, // SUBCA-2
                certificadosPublicos.raiz // Raíz
            ];

            const certsXml = certs.map(certPem => {
                const cleanCert = certPem
                    .replace(/-----BEGIN CERTIFICATE-----/g, "")
                    .replace(/-----END CERTIFICATE-----/g, "")
                    .replace(/\n/g, "")
                    .replace(/\r/g, "")
                    .trim();
                return `<X509Certificate>${cleanCert}</X509Certificate>`;
            }).join('');

            return `<X509Data>${certsXml}</X509Data>`;
        }
    };

    sig.addReference(
        "//*[@id='comprobante']",
        [
            "http://www.w3.org/2000/09/xmldsig#enveloped-signature",
            "http://www.w3.org/TR/2001/REC-xml-c14n-20010315"
        ],
        "http://www.w3.org/2001/04/xmlenc#sha256"
    );

    sig.computeSignature(xmlToSign);
    
    console.log("✅ Firma electrónica completada");
    return sig.getSignedXml();
}

// Agregar estos namespaces que espera el SRI
function mejorarFirmaSRI(xmlFirmado) {
    // Agregar namespace ds si no existe
    if (!xmlFirmado.includes('xmlns:ds="http://www.w3.org/2000/09/xmldsig#"')) {
        xmlFirmado = xmlFirmado.replace('<Signature', '<Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"');
    }
    
    // Agregar namespace xsi si no existe
    if (!xmlFirmado.includes('xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"')) {
        xmlFirmado = xmlFirmado.replace('<factura', '<factura xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"');
    }
    
    return xmlFirmado;
}

// Función principal
const ejecutarFirmaXml4 = async (nombre_doc,req, res) => {
    try {
        const baseUri = "C:\\Users\\Administrator\\Documents\\PruebaXML";
        const p12Path = `${baseUri}\\Archivo_p12\\HUGO MAURICIO QUINTANA JEDERMANN 0905802427-011124102951.p12`;
        const password = "Maus19700717";
        const xmlPath = `${baseUri}\\${nombre_doc}.xml`;
        //const xmlPath = `${baseUri}\\F1609202501120292784200120010030000562930000281813.xml`;

        console.log("🚀 INICIANDO PROCESO DE FIRMA SRI");
        console.log("=================================");
        
        console.log("nombre_doc: "+nombre_doc);
        console.log("xmlPath: "+xmlPath);

        throw new Error("Prueba");
        // 1. Verificar cadena
        console.log("🔍 Verificando cadena de certificación...");
        if (!verificarCadenaCompleta(p12Path, password)) {
            throw new Error("La cadena de certificación no es válida");
        }

        // 2. Cargar y firmar XML
        console.log("📄 Cargando XML...");
        const xmlString = fs.readFileSync(xmlPath, "utf-8");
        const xmlMejorado = mejorarFirmaSRI(xmlString);
        
        console.log("🔏 Firmando XML...");
        const xmlFirmado = firmarXmlParaSRI(xmlMejorado, p12Path, password);

        // 3. Guardar
        const outputDir = `${baseUri}\\XML_Firmados`;
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        
        const outputPath = path.join(outputDir, path.basename(xmlPath));
        fs.writeFileSync(outputPath, xmlFirmado);

        console.log("\n✅✅✅ FIRMA SRI COMPLETADA EXITOSAMENTE");
        console.log("📁 XML firmado guardado en:", outputPath);
        console.log("🎯 Listo para enviar al SRI");
        
        //return { success: true, path: outputPath };
        return res.json({ 
            message: "XML firmado exitosamente",
            path: outputPath 
        });

    } catch (error) {
        console.error("❌ Error en el proceso:", error.message);
        //return { success: false, error: error.message };
        return res.status(500).json({ 
            error: 'Error en el proceso: ' + error.message 
        });
    }
};

/* ------------------ SUBIDA DEL ARCHIVO ----------------- */
const postDocArchivoXML = async (req, res) => {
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

    if (mimetype != 'xml') {
        console.log(
          `[${formattedDate}] Se ingreso un doc que no es formato .xml.`
        );
        return res.status(404).json({
          status: "E",
          message: `El documento ingresado no es un documento .xml, por favor verifique.`,
          code_http: 401,
        });
    }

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
        `[${formattedDate}] Inicia proceso de guardado de documento XML en ${nombreCarpeta}`
      );
  
      const documento_subido = req.files.doc;
  
      try {
        const l_mimetypes = mimetype;
        const l_documentos_id = id_documento;
        await fs.promises.rename(
        documento_subido[0]["path"],
        `C:/Users/Administrator/Documents/PruebaXML/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`,
        (err) => {
            if (err) throw err;
            console.log(
            `[${formattedDate}] Archivo movido a C:/Users/Administrator/Documents/PruebaXML/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
            );
        }
        );
        console.log(
        `[${formattedDate}] Archivo archivo se guardo exitosamente en C:/Users/Administrator/Documents/PruebaXML/${nombreCarpeta}/${l_documentos_id}.${l_mimetypes}`
        );
  
        // return res.status(200).json({
        //   status: "A",
        //   message: "Documentos guardados exitosamente",
        // });
        
        // MANDAR A FIRMAR
        await ejecutarFirmaXml4(id_documento);

      } catch (error) {
        console.log(error);
        //res.status(404).json
        return res.status(404).json({
          status: "E",
          message: `Ocurrio un error al guardar el XML sin firmar en la carpeta ${nombreCarpeta}`,
        });
      }
    }
  };

// Ejecutar
module.exports = {
    ejecutarFirmaXml4,
    verificarCadenaCompleta,
    postDocArchivoXML
};