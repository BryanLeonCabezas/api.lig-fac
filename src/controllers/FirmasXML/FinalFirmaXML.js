const fs = require("fs");
const path = require("path");
const { DOMParser, XMLSerializer } = require("xmldom");
const forge = require("node-forge");
const { Crypto } = require("@peculiar/webcrypto");
const xadesjs = require("xadesjs");

// Configurar WebCrypto para Node.js
const crypto = new Crypto();
xadesjs.Application.setEngine("NodeJS", crypto);

/**
 * Cargar el archivo .p12 y extraer clave y certificado
 */
async function loadP12(p12Buffer, password) {
    try {
        console.log('Tamaño del buffer P12:', p12Buffer.length);
        console.log('Password proporcionada:', password);

        // Verificar que el buffer no esté vacío
        if (!p12Buffer || p12Buffer.length === 0) {
            throw new Error("El buffer del archivo P12 está vacío");
        }

        // Crear buffer de forge
        const forgeBuffer = forge.util.createBuffer(p12Buffer);
        
        // Convertir de DER a ASN.1
        const p12Asn1 = forge.asn1.fromDer(forgeBuffer);
        
        // Leer el PKCS#12
        const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);

        // Obtener todas las bags disponibles para debugging
        console.log('Bags disponibles:');
        const bags = p12.getBags();
        
        // Debugging detallado de las bags
        Object.keys(bags).forEach(bagType => {
            console.log(`- ${bagType}:`, bags[bagType]);
            if (bags[bagType] && bags[bagType].length > 0) {
                bags[bagType].forEach((bag, index) => {
                    console.log(`  [${index}]:`, bag);
                });
            }
        });

        // Intentar obtener la clave privada de diferentes formas
        let privateKey = null;
        let certificate = null;

        // Método 1: Buscar en todas las bags posibles
        const keyBagTypes = [
            forge.pki.oids.pkcs8ShroudedKeyBag,
            forge.pki.oids.keyBag,
            forge.pki.oids.privateKey
        ];

        for (const bagType of keyBagTypes) {
            try {
                const keyBags = p12.getBags({ bagType: bagType });
                if (keyBags[bagType] && keyBags[bagType].length > 0 && keyBags[bagType][0].key) {
                    privateKey = keyBags[bagType][0].key;
                    console.log(`Clave encontrada en: ${bagType}`);
                    break;
                }
            } catch (e) {
                console.log(`No se encontró clave en: ${bagType}`, e.message);
            }
        }

        // Buscar certificado
        const certBagTypes = [
            forge.pki.oids.certBag,
            forge.pki.oids.x509Certificate
        ];

        for (const bagType of certBagTypes) {
            try {
                const certBags = p12.getBags({ bagType: bagType });
                if (certBags[bagType] && certBags[bagType].length > 0) {
                    if (certBags[bagType][0].cert) {
                        certificate = certBags[bagType][0].cert;
                    } else if (certBags[bagType][0].certs && certBags[bagType][0].certs.length > 0) {
                        certificate = certBags[bagType][0].certs[0];
                    }
                    console.log(`Certificado encontrado en: ${bagType}`);
                    break;
                }
            } catch (e) {
                console.log(`No se encontró certificado en: ${bagType}`, e.message);
            }
        }

        // Método alternativo: buscar por friendlyName o localKeyId
        if (!privateKey || !certificate) {
            console.log('Buscando por friendlyName o localKeyId...');
            const allBags = p12.getBags();
            
            for (const bagType in allBags) {
                const bagsOfType = allBags[bagType];
                for (const bag of bagsOfType) {
                    if (bag.key && !privateKey) {
                        privateKey = bag.key;
                        console.log(`Clave encontrada en bag general: ${bagType}`);
                    }
                    if ((bag.cert || (bag.certs && bag.certs.length > 0)) && !certificate) {
                        certificate = bag.cert || bag.certs[0];
                        console.log(`Certificado encontrado en bag general: ${bagType}`);
                    }
                }
            }
        }

        if (!privateKey) {
            throw new Error("No se pudo extraer la clave privada del P12");
        }

        if (!certificate) {
            throw new Error("No se pudo extraer el certificado del P12");
        }

        console.log('Clave privada y certificado extraídos exitosamente');

        // Convertir certificado a PEM
        const certPem = forge.pki.certificateToPem(certificate);
        
        // Convertir la clave privada a formato PEM
        const privateKeyPem = forge.pki.privateKeyToPem(privateKey);

        // Convertir la clave privada de forge a CryptoKey para xadesjs
        const pkcs8Der = forge.pki.privateKeyToAsn1(privateKey);
        const pkcs8Buffer = forge.asn1.toDer(pkcs8Der).getBytes();
        
        // Convertir a ArrayBuffer para WebCrypto
        const pkcs8ArrayBuffer = new Uint8Array(pkcs8Buffer.length);
        for (let i = 0; i < pkcs8Buffer.length; i++) {
            pkcs8ArrayBuffer[i] = pkcs8Buffer.charCodeAt(i);
        }

        const cryptoKey = await crypto.subtle.importKey(
            "pkcs8",
            pkcs8ArrayBuffer,
            {
                name: "RSASSA-PKCS1-v1_5",
                hash: "SHA-256",
            },
            true,
            ["sign"]
        );

        return {
            key: cryptoKey,
            cert: certPem,
            privateKeyPem: privateKeyPem
        };

    } catch (error) {
        console.error('Error detallado en loadP12:', error);
        console.error('Stack trace:', error.stack);
        throw new Error(`Error al cargar el archivo P12: ${error.message}`);
    }
}

/**
 * Firmar XML con XAdES-BES usando xadesjs
 */
async function firmarXML(xmlString, p12Buffer, password) {
    try {
        console.log('Iniciando proceso de firma...');

        // 1. Cargar clave y certificado desde P12
        const { key, cert } = await loadP12(p12Buffer, password);
        
        console.log('Certificado PEM obtenido correctamente');

        // Certificado en base64
        const certBase64 = cert
            .replace(/-----BEGIN CERTIFICATE-----/g, "")
            .replace(/-----END CERTIFICATE-----/g, "")
            .replace(/\s+/g, "");

        console.log('Certificado base64 extraído');

        // 2. Parsear XML
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, "application/xml");

        // Verificar que el XML se parseó correctamente
        const parserErrors = doc.getElementsByTagName("parsererror");
        if (parserErrors.length > 0) {
            throw new Error("Error al parsear el XML: " + parserErrors[0].textContent);
        }

        console.log('XML parseado correctamente');

        // 3. Crear instancia de SignedXml
        const signedXml = new xadesjs.SignedXml();

        // 4. Firmar
        console.log('Configurando firma...');
        await signedXml.Sign(
            {
                name: "RSASSA-PKCS1-v1_5",
                hash: "SHA-256",
            },
            key,
            doc.documentElement,
            {
                references: [
                    {
                        hash: "SHA-256",
                        transforms: ["enveloped", "c14n"],
                        uri: "#comprobante",
                    },
                ],
                signingCertificate: Buffer.from(certBase64, "base64"),
                policy: {
                    hash: "SHA-256",
                    identifier: {
                        qualifier: "OIDAsURI",
                        value: "1.3.6.1.4.1.10015.1000.3.2.1",
                    },
                },
            }
        );

        console.log('Firma completada');

        // 5. Insertar firma en el documento
        doc.documentElement.appendChild(signedXml.XmlSignature.GetXml());

        // 6. Devolver XML firmado completo
        const serializer = new XMLSerializer();
        return serializer.serializeToString(doc);

    } catch (error) {
        console.error('Error en firmarXML:', error);
        throw new Error(`Error en el proceso: ${error.message}`);
    }
}

// Función principal
const ejecutarFirmaXml3 = async (req, res) => {
    try {
        const baseUri = "C:\\Users\\Administrator\\Documents\\PruebaXML";
        const p12Path = `${baseUri}\\Archivo_p12\\HUGO MAURICIO QUINTANA JEDERMANN 0905802427-011124102951.p12`;
        const password = "Maus19700717";
        const xmlPath = `${baseUri}\\F1109202501120292784200120010030000562170000274313.xml`;

        console.log("🚀 INICIANDO PROCESO DE FIRMA SRI");

        // Verificar que los archivos existan
        if (!fs.existsSync(p12Path)) {
            throw new Error(`El archivo P12 no existe: ${p12Path}`);
        }
        if (!fs.existsSync(xmlPath)) {
            throw new Error(`El archivo XML no existe: ${xmlPath}`);
        }

        // Leer archivos
        const xmlString = fs.readFileSync(xmlPath, "utf-8");
        const p12Buffer = fs.readFileSync(p12Path);

        console.log("🔏 Firmando XML...");
        const xmlFirmado = await firmarXML(xmlString, p12Buffer, password);

        const outputDir = `${baseUri}\\XML_Firmados`;
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const outputPath = path.join(outputDir, path.basename(xmlPath));
        fs.writeFileSync(outputPath, xmlFirmado);

        console.log("\n✅✅✅ FIRMA SRI COMPLETADA EXITOSAMENTE");
        console.log("📁 XML firmado guardado en:", outputPath);

        return res.json({ 
            message: "XML firmado exitosamente",
            path: outputPath 
        });

    } catch (error) {
        console.error("❌ Error en el proceso:", error.message);
        console.error("Stack trace:", error.stack);
        return res.status(500).json({ 
            error: 'Error en el proceso: ' + error.message 
        });
    }
};

module.exports = {
    ejecutarFirmaXml3
};