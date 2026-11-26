const fs = require("fs");
const path = require("path");
const { DOMParser, XMLSerializer } = require('@xmldom/xmldom');
const forge = require("node-forge");
const { SignedXml } = require("xmldsigjs");

// RUTAS EXACTAS para tus certificados
const RUTAS_CERTIFICADOS = {
    raiz: "C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_ca.cer",
    intermedio: "C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_subca_2.cer"
};

// Función para cargar P12 (se mantiene igual)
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

// Función para cargar certificados públicos (se mantiene igual)
function cargarCertificadosPublicos() {
    try {
        console.log("📁 Cargando certificados públicos de Security Data...");
        
        const cargarCertificado = (ruta) => {
            const contenido = fs.readFileSync(ruta, 'utf8');
            
            if (contenido.includes('-----BEGIN CERTIFICATE-----')) {
                console.log(`✅ ${path.basename(ruta)}: Formato PEM`);
                return contenido;
            }
            
            console.log(`🔄 ${path.basename(ruta)}: Formato DER, convirtiendo...`);
            const buffer = fs.readFileSync(ruta, 'binary');
            const der = forge.util.createBuffer(buffer);
            const asn1 = forge.asn1.fromDer(der);
            const cert = forge.pki.certificateFromAsn1(asn1);
            return forge.pki.certificateToPem(cert);
        };

        const raizPem = cargarCertificado(RUTAS_CERTIFICADOS.raiz);
        const intermedioPem = cargarCertificado(RUTAS_CERTIFICADOS.intermedio);
        
        console.log("✅ Certificados públicos cargados correctamente");
        
        return {
            raiz: raizPem,
            intermedio: intermedioPem
        };
        
    } catch (error) {
        console.error("❌ Error cargando certificados públicos:", error.message);
        console.log("\n🔍 Verificando existencia de archivos:");
        console.log("Raíz existe:", fs.existsSync(RUTAS_CERTIFICADOS.raiz));
        console.log("Intermedio existe:", fs.existsSync(RUTAS_CERTIFICADOS.intermedio));
        throw error;
    }
}

// Función para verificar la cadena completa (se mantiene igual)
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

// 🔥 FUNCIÓN MODIFICADA - firmarXmlParaSRI con xmldsigjs
function firmarXmlParaSRI(xmlString, p12Path, password) {
    console.log("🔏 Iniciando firma electrónica para SRI con xmldsigjs...");
    
    const { privateKey, certificate } = loadP12(p12Path, password);
    const certificadosPublicos = cargarCertificadosPublicos();
    
    // Asegurar que el XML tenga el ID correcto
    let xmlToSign = xmlString;
    if (!xmlToSign.includes('id="comprobante"')) {
        xmlToSign = xmlToSign.replace('<factura', '<factura id="comprobante"');
    }

    // Crear documento XML
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlToSign, "application/xml");
    
    // Crear instancia de SignedXml
    const sig = new SignedXml();
    
    // Configurar la firma
    //SignedInfo.CanonicalizationMethod.Algorithm
    sig.XmlSignature.SignedInfo.CanonicalizationMethod.Algorithm = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";
    //SignedInfo.SignatureMethod.Algorithm 
    sig.XmlSignature.SignedInfo.SignatureMethod.Algorithm = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256";
    
    // Agregar referencia
    //.AddReference
    //reference.Add("//*[@id='comprobante']");
//XmlSignature.SignedInfo.References;
    
    const reference = sig.References;
    reference.AddReference = ("//*[@id='comprobante']");
    reference.DigestMethod.Algorithm = "http://www.w3.org/2001/04/xmlenc#sha256";
    reference.Transforms.AddTransform("http://www.w3.org/2000/09/xmldsig#enveloped-signature");
    reference.Transforms.AddTransform("http://www.w3.org/TR/2001/REC-xml-c14n-20010315");
    
    // Configurar la clave privada
    const key = new CryptoKey();
    // Convertir PEM private key to CryptoKey (necesitarás una función adicional para esto)
    const cryptoKey = convertPemToCryptoKey(privateKey);
    sig.SigningKey = cryptoKey;
    
    // Configurar información de clave (certificados)
    const keyInfo = sig.KeyInfo;
    
    // Agregar cadena de certificación completa
    const x509Data = new X509Data();
    
    // Tu certificado
    const tuCert = new X509Certificate();
    tuCert.Value = certificate.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\n|\r/g, "");
    x509Data.X509Certificates.Add(tuCert);
    
    // Certificado intermedio
    const intermedioCert = new X509Certificate();
    intermedioCert.Value = certificadosPublicos.intermedio.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\n|\r/g, "");
    x509Data.X509Certificates.Add(intermedioCert);
    
    // Certificado raíz
    const raizCert = new X509Certificate();
    raizCert.Value = certificadosPublicos.raiz.replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\n|\r/g, "");
    x509Data.X509Certificates.Add(raizCert);
    
    keyInfo.X509Data.Add(x509Data);
    
    // Firmar el XML
    sig.Sign(xmlDoc); // Asíncrono
    
    // Obtener el XML firmado
    const serializer = new XMLSerializer();
    const xmlFirmado = serializer.serializeToString(xmlDoc);
    
    console.log("✅ Firma electrónica con xmldsigjs completada");
    return xmlFirmado;
}

// 🔥 NUEVA FUNCIÓN - Convertir PEM a CryptoKey
async function convertPemToCryptoKey(pemPrivateKey) {
    // Extraer el contenido base64 de la clave privada PEM
    const pemHeader = "-----BEGIN PRIVATE KEY-----";
    const pemFooter = "-----END PRIVATE KEY-----";
    const pemContents = pemPrivateKey
        .replace(pemHeader, "")
        .replace(pemFooter, "")
        .replace(/\n/g, "")
        .trim();
    
    // Decodificar base64 a ArrayBuffer
    const binaryDer = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0));
    
    // Importar la clave usando Web Crypto API
    const cryptoKey = await crypto.subtle.importKey(
        "pkcs8",
        binaryDer,
        {
            name: "RSASSA-PKCS1-v1_5",
            hash: { name: "SHA-256" }
        },
        true,
        ["sign"]
    );
    
    return cryptoKey;
}

// Función para agregar namespaces (se mantiene igual)
function mejorarFirmaSRI(xmlFirmado) {
    if (!xmlFirmado.includes('xmlns:ds="http://www.w3.org/2000/09/xmldsig#"')) {
        xmlFirmado = xmlFirmado.replace('<Signature', '<Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"');
    }
    
    if (!xmlFirmado.includes('xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"')) {
        xmlFirmado = xmlFirmado.replace('<factura', '<factura xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"');
    }
    
    return xmlFirmado;
}

// Función principal MODIFICADA para ser asíncrona
const ejecutarFirmaXMLDSIG = async () => {
    try {
        const baseUri = "C:\\Users\\Administrator\\Documents\\PruebaXML";
        const p12Path = `${baseUri}\\Archivo_p12\\HUGO MAURICIO QUINTANA JEDERMANN 0905802427-011124102951.p12`;
        const password = "Maus19700717";
        const xmlPath = `${baseUri}\\F1609202501120292784200120010030000562930000281813.xml`;

        console.log("🚀 INICIANDO PROCESO DE FIRMA SRI CON XMLDSIGJS");
        console.log("==============================================");

        // 1. Verificar cadena
        console.log("🔍 Verificando cadena de certificación...");
        if (!verificarCadenaCompleta(p12Path, password)) {
            throw new Error("La cadena de certificación no es válida");
        }

        // 2. Cargar y firmar XML
        console.log("📄 Cargando XML...");
        const xmlString = fs.readFileSync(xmlPath, "utf-8");
        const xmlMejorado = mejorarFirmaSRI(xmlString);
        
        console.log("🔏 Firmando XML con xmldsigjs...");
        const xmlFirmado = await firmarXmlParaSRI(xmlMejorado, p12Path, password);

        // 3. Guardar
        const outputDir = `${baseUri}\\XML_Firmados`;
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        
        const outputPath = path.join(outputDir, path.basename(xmlPath));
        fs.writeFileSync(outputPath, xmlFirmado);

        console.log("\n✅✅✅ FIRMA SRI CON XMLDSIGJS COMPLETADA EXITOSAMENTE");
        console.log("📁 XML firmado guardado en:", outputPath);
        console.log("🎯 Listo para enviar al SRI");
        
        return { success: true, path: outputPath };

    } catch (error) {
        console.error("❌ Error en el proceso:", error.message);
        return { success: false, error: error.message };
    }
};

// Ejecutar
module.exports = {
    ejecutarFirmaXMLDSIG,
    verificarCadenaCompleta
};