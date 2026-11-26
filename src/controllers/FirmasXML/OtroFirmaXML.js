const fs = require("fs");
const path = require("path");
const { DOMParser, XMLSerializer } = require('xmldom');
const forge = require("node-forge");
const SignedXml = require("xml-crypto");

// Función para cargar P12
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

// Función para obtener información del certificado
function obtenerInfoCertificado(certificatePem) {
    const cert = forge.pki.certificateFromPem(certificatePem);
    const serialNumber = cert.serialNumber;
    const notBefore = cert.validity.notBefore;
    const notAfter = cert.validity.notAfter;
    
    // Manejar diferentes formatos de serial number
    let serialHex;
    try {
        // Intentar convertir a BigInt si es numérico
        if (typeof serialNumber === 'string' && /^[0-9]+$/.test(serialNumber)) {
            serialHex = BigInt(serialNumber).toString(16).toUpperCase();
        } else if (typeof serialNumber === 'string') {
            // Si ya es hexadecimal o tiene letras, usarlo directamente
            serialHex = serialNumber.toUpperCase();
        } else if (typeof serialNumber === 'number') {
            serialHex = serialNumber.toString(16).toUpperCase();
        } else {
            // Para otros casos, convertir a string
            serialHex = serialNumber.toString().toUpperCase();
        }
    } catch (error) {
        // Si falla la conversión, usar el valor original como string
        console.warn("⚠️  No se pudo convertir serial number a hexadecimal, usando valor original:", serialNumber);
        serialHex = serialNumber.toString().toUpperCase();
    }
    
    return {
        serialNumber: serialHex,
        notBefore: notBefore,
        notAfter: notAfter,
        issuer: cert.issuer.attributes.map(attr => `${attr.name}=${attr.value}`).join(', '),
        subject: cert.subject.attributes.map(attr => `${attr.name}=${attr.value}`).join(', ')
    };
}

// Función para crear timestamp en formato ISO con timezone
function getTimestamp() {
    const now = new Date();
    return now.toISOString();
}

// Función para calcular digest SHA256
function calcularDigestSHA256(data) {
    const md = forge.md.sha256.create();
    md.update(data);
    return forge.util.encode64(md.digest().getBytes());
}

// Función para calcular digest del certificado
function calcularDigestCertificado(certificatePem) {
    const cleanCert = certificatePem
        .replace(/-----BEGIN CERTIFICATE-----/g, "")
        .replace(/-----END CERTIFICATE-----/g, "")
        .replace(/\n/g, "")
        .replace(/\r/g, "")
        .trim();
    
    const certDer = forge.util.decode64(cleanCert);
    return calcularDigestSHA256(certDer);
}

function validarXml(xmlString) {
    const doc = new DOMParser().parseFromString(xmlString, 'text/xml');
    const root = doc.documentElement;

    if (root.nodeName !== 'factura') {
        throw new Error("❌ El nodo raíz no es <factura>");
    }

    if (!root.getAttribute('id') || root.getAttribute('id') !== 'comprobante') {
        throw new Error("❌ El nodo <factura> no tiene id='comprobante'");
    }

    return true;
}

// Función para firmar con XAdES usando xml-crypto correctamente
function firmarXmlXAdES(xmlString, p12Path, password) {
    console.log("🔏 Iniciando firma XAdES-BES para SRI...");
    
    const { privateKey, certificate } = loadP12(p12Path, password);
    const certInfo = obtenerInfoCertificado(certificate);
    
    console.log("📋 Información del certificado:");
    console.log("   Serial:", certInfo.serialNumber);
    console.log("   Emisor:", certInfo.issuer);

    // Asegurar que el XML tenga el ID correcto
    let xmlToSign = xmlString;
    if (!xmlToSign.includes('id="comprobante"')) {
        xmlToSign = xmlToSign.replace('<factura', '<factura id="comprobante"');
    }

    console.log("Paso validacion de ID correcto");

    // Crear el parser y documento
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlToSign, 'text/xml');

    // Configurar la firma
    const sig =  SignedXml;
    sig.signingKey = privateKey;
    sig.signatureAlgorithm = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256";
    sig.canonicalizationAlgorithm = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315";

    // Preparar el certificado limpio
    const cleanCert = certificate
        .replace(/-----BEGIN CERTIFICATE-----/g, "")
        .replace(/-----END CERTIFICATE-----/g, "")
        .replace(/\n/g, "")
        .replace(/\r/g, "")
        .trim();

    // KeyInfo con información XAdES
    sig.keyInfoProvider = {
        getKeyInfo: () => {
            return `
        <ds:KeyInfo xmlns:ds="http://www.w3.org/2000/09/xmldsig#">
            <ds:X509Data>
                <ds:X509Certificate>${cleanCert}</ds:X509Certificate>
            </ds:X509Data>
        </ds:KeyInfo>`;
        }        
    };

    // Referencia al documento principal
    sig.addReference(
        "//*[@id='comprobante']",
        [
            "http://www.w3.org/2000/09/xmldsig#enveloped-signature",
            "http://www.w3.org/TR/2001/REC-xml-c14n-20010315"
        ],
        "http://www.w3.org/2001/04/xmlenc#sha256",
        "",
        "",
        "",
        true
    );

    // Validar XML
    validarXml(xmlToSign);

    // Calcular la firma
    sig.computeSignature(xmlToSign, {
        location: { 
            reference: "//*[@id='comprobante']", 
            action: "after" 
        },
        prefix: 'ds',
        attrs: { Id: "Signature" }
    });

    let signedXml = sig.getSignedXml();

    // Agregar propiedades XAdES
    signedXml = agregarPropiedadesXAdES(signedXml, certificate, certInfo);

    console.log("✅ Firma XAdES-BES completada");
    return signedXml;
}

// Función para agregar propiedades XAdES-BES (CORREGIDA)
function agregarPropiedadesXAdES(signedXml, certificate, certInfo) {
    const timestamp = getTimestamp();
    const certDigest = calcularDigestCertificado(certificate);

    // Parsear el XML firmado
    const parser = new DOMParser();
    const doc = parser.parseFromString(signedXml, 'text/xml');

    // Encontrar el elemento Signature
    const signature = doc.getElementsByTagName('Signature')[0];
    if (!signature) {
        console.warn("No se encontró elemento Signature");
        return signedXml;
    }

    // Crear el elemento Object
    const object = doc.createElement('Object');

    // Crear QualifyingProperties
    const qualifyingProperties = doc.createElement('QualifyingProperties');
    qualifyingProperties.setAttribute('xmlns', 'http://uri.etsi.org/01903/v1.3.2#');
    qualifyingProperties.setAttribute('Target', '#Signature');

    // Crear SignedProperties
    const signedProperties = doc.createElement('SignedProperties');
    signedProperties.setAttribute('Id', 'xades-signedprops');

    // Crear SignedSignatureProperties
    const signedSignatureProperties = doc.createElement('SignedSignatureProperties');

    // SigningTime
    const signingTime = doc.createElement('SigningTime');
    signingTime.textContent = timestamp;
    signedSignatureProperties.appendChild(signingTime);

    // SigningCertificate
    const signingCertificate = doc.createElement('SigningCertificate');
    const cert = doc.createElement('Cert');

    // CertDigest
    const certDigestElem = doc.createElement('CertDigest');
    const digestMethod = doc.createElement('DigestMethod');
    digestMethod.setAttribute('Algorithm', 'http://www.w3.org/2001/04/xmlenc#sha256');
    const digestValue = doc.createElement('DigestValue');
    digestValue.textContent = certDigest;
    certDigestElem.appendChild(digestMethod);
    certDigestElem.appendChild(digestValue);

    // IssuerSerial
    const issuerSerial = doc.createElement('IssuerSerial');
    const x509IssuerName = doc.createElement('X509IssuerName');
    x509IssuerName.textContent = certInfo.issuer;
    const x509SerialNumber = doc.createElement('X509SerialNumber');
    x509SerialNumber.textContent = certInfo.serialNumber;
    issuerSerial.appendChild(x509IssuerName);
    issuerSerial.appendChild(x509SerialNumber);

    // Construir estructura
    cert.appendChild(certDigestElem);
    cert.appendChild(issuerSerial);
    signingCertificate.appendChild(cert);
    signedSignatureProperties.appendChild(signingCertificate);
    signedProperties.appendChild(signedSignatureProperties);
    qualifyingProperties.appendChild(signedProperties);
    object.appendChild(qualifyingProperties);

    // Agregar Object al Signature
    signature.appendChild(object);

    // Serializar de vuelta a string
    //const serializer = new xmldom.XMLSerializer();
    return XMLSerializer.call.toString(doc);
}


// Función para escapar caracteres XML
function escapeXml(string) {
    return string
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

// Agregar namespaces necesarios al XML base
function mejorarFirmaSRI(xmlFirmado) {
    // Evita agregar namespace si ya existe
    if (!xmlFirmado.includes('xmlns:ds="http://www.w3.org/2000/09/xmldsig#"')) {
        xmlFirmado = xmlFirmado.replace('<ds:Signature', '<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"');
        xmlFirmado = xmlFirmado.replace('<Signature', '<Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"');
    }
    return xmlFirmado;
}


// Función principal
const ejecutarFirmaXml2 = async () => {
    try {
        const baseUri = "C:\\Users\\Administrator\\Documents\\PruebaXML";
        const p12Path = `${baseUri}\\Archivo_p12\\HUGO MAURICIO QUINTANA JEDERMANN 0905802427-011124102951.p12`;
        const password = "Maus19700717";
        const xmlPath = `${baseUri}\\F1109202501120292784200120010030000562170000274313.xml`;

        console.log("🚀 INICIANDO PROCESO DE FIRMA XAdES-BES");
        console.log("=======================================");

        // 1. Cargar y firmar XML
        console.log("📄 Cargando XML...");
        const xmlString = fs.readFileSync(xmlPath, "utf-8");
        //const xmlMejorado = mejorarFirmaSRI(xmlString);
        
        console.log("🔏 Firmando XML con XAdES-BES...");
        const xmlFirmado = firmarXmlXAdES(xmlString, p12Path, password);

        // 3. Guardar
        const outputDir = `${baseUri}\\XML_Firmados`;
        if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
        
        const outputPath = path.join(outputDir, path.basename(xmlPath));
        fs.writeFileSync(outputPath, xmlFirmado);

        console.log("\n✅✅✅ FIRMA XAdES-BES COMPLETADA EXITOSAMENTE");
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
    ejecutarFirmaXml2
};