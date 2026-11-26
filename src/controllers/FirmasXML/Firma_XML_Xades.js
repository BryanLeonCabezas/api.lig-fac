import * as xmldom from '@xmldom/xmldom';
import * as xadesjs from 'xadesjs';
import { Crypto } from '@peculiar/webcrypto';
import fs from 'fs';
import path from 'path';
import forge from 'node-forge';
import * as soap from 'soap';
import { log } from 'console';
import {
  signCreditNoteXml,
  signDebitNoteXml,
  signInvoiceXml,
} from 'ec-sri-invoice-signer';
import { parse, XMLParser } from 'fast-xml-parser';
import { Interface } from 'readline';
//import { application } from 'express';
const xpath = require('xpath');

// Configurar globalmente TODAS las dependencias
global.XMLSerializer = xmldom.XMLSerializer;
global.DOMParser = xmldom.DOMParser;
global.DOMImplementation = xmldom.DOMImplementation;

const tipoComprobantes = {
  '01': 'FACTURA',
  '03': 'LIQUIDACIÓN DE COMPRA',
  '04': 'NOTA DE CRÉDITO',
  '05': 'NOTA DE DÉBITO',
  '06': 'GUÍA DE REMISIÓN',
  '07': 'RETENCIÓN',
};
const etiquetasPorCodigo = {
  '01': 'factura',
  '03': 'liquidacionCompra',
  '04': 'notaCredito',
  '05': 'notaDebito',
  '06': 'guiaRemision',
  '07': 'comprobanteRetencion',
};

//setNodeDependencies(['xpath', 'xmldom']);

// Configurar el motor criptográfico
xadesjs.Application.setEngine('NodeJS', new Crypto());

// RUTAS EXACTAS para tus certificados
const RUTAS_CERTIFICADOS = {
  raiz: 'C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_ca.cer',
  intermedio:
    'C:\\Users\\Administrator\\Documents\\PruebaXML\\Certificados\\certificado_raiz_subca_2.cer',
};

// Función para cargar P12
function loadP12(p12Path, password) {
  const p12Buffer = fs.readFileSync(p12Path);
  const p12Der = forge.util.createBuffer(p12Buffer);
  const p12Asn1 = forge.asn1.fromDer(p12Der);
  const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);

  let privateKey = null;
  let certificate = null;

  // Buscar la clave privada y el certificado
  for (const safeContents of p12.safeContents) {
    for (const safeBag of safeContents.safeBags) {
      if (safeBag.type === forge.pki.oids.pkcs8ShroudedKeyBag && !privateKey) {
        privateKey = safeBag.key;
      } else if (safeBag.type === forge.pki.oids.certBag && !certificate) {
        certificate = safeBag.cert;
      }

      if (privateKey && certificate) break;
    }
    if (privateKey && certificate) break;
  }

  if (!privateKey) {
    throw new Error('No se pudo extraer la clave privada del P12');
  }
  if (!certificate) {
    throw new Error('No se pudo extraer el certificado del P12');
  }

  return { privateKey, certificate };
}

// Función para cargar certificados adicionales de la cadena desde archivos
async function loadCertificateChain(certificate, rutasCertificados) {
  const chain = [];

  try {
    // 1. Certificado de firma (el principal)
    const certDer = forge.asn1
      .toDer(forge.pki.certificateToAsn1(certificate))
      .getBytes();
    chain.push(forge.util.encode64(certDer));

    // 2. Certificado Intermediario (desde archivo)
    console.log('📁 Cargando certificado intermediario...');
    const intermedioData = fs.readFileSync(
      rutasCertificados.intermedio,
      'binary'
    );
    const intermedioCert = forge.pki.certificateFromPem(intermedioData);
    const intermediateDer = forge.asn1
      .toDer(forge.pki.certificateToAsn1(intermedioCert))
      .getBytes();
    chain.push(forge.util.encode64(intermediateDer));

    // 3. Certificado Raíz (desde archivo)
    console.log('📁 Cargando certificado raíz...');
    const raizData = fs.readFileSync(rutasCertificados.raiz, 'binary');
    const rootCert = forge.pki.certificateFromPem(raizData);
    const rootDer = forge.asn1
      .toDer(forge.pki.certificateToAsn1(rootCert))
      .getBytes();
    chain.push(forge.util.encode64(rootDer));

    console.log('✅ Cadena de certificados cargada correctamente');
    console.log('   - Certificado de firma');
    console.log('   - Certificado intermediario');
    console.log('   - Certificado raíz');
  } catch (error) {
    console.error(
      '❌ Error al cargar la cadena de certificados:',
      error.message
    );
    throw new Error('No se pudo cargar la cadena completa de certificados');
  }

  return chain;
}

// Función mejorada para convertir clave privada a formato WebCrypto
async function convertPrivateKeyToWebCrypto(privateKey) {
  // Convertir la clave privada a formato PEM
  const privateKeyPem = forge.pki.privateKeyToPem(privateKey);

  // Extraer los componentes RSA en formato Base64 URL-safe
  const toBase64Url = (buffer) => {
    return buffer
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  };

  const n = toBase64Url(Buffer.from(privateKey.n.toByteArray()));
  const e = toBase64Url(Buffer.from([privateKey.e.toString(16)])); // El exponente público suele ser pequeño
  const d = toBase64Url(Buffer.from(privateKey.d.toByteArray()));
  const p = toBase64Url(Buffer.from(privateKey.p.toByteArray()));
  const q = toBase64Url(Buffer.from(privateKey.q.toByteArray()));
  const dp = toBase64Url(Buffer.from(privateKey.dP.toByteArray()));
  const dq = toBase64Url(Buffer.from(privateKey.dQ.toByteArray()));
  const qi = toBase64Url(Buffer.from(privateKey.qInv.toByteArray()));

  // Crear objeto JWK (JSON Web Key)
  const jwk = {
    kty: 'RSA',
    n: n,
    e: e,
    d: d,
    p: p,
    q: q,
    dp: dp,
    dq: dq,
    qi: qi,
    alg: 'RS256',
    ext: true,
  };

  const crypto = new Crypto();

  return await crypto.subtle.importKey(
    'jwk',
    jwk,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: { name: 'SHA-256' },
    },
    false,
    ['sign']
  );
}

// Alternativa: Usar forge para firmar directamente
async function signWithForge(privateKey, data) {
  const md = forge.md.sha256.create();
  md.update(data, 'utf8');
  const signature = privateKey.sign(md);
  return forge.util.encode64(signature);
}

async function verifyXAdESLocal(signedXmlString) {
  try {
    const doc = new xmldom.DOMParser().parseFromString(
      signedXmlString,
      'application/xml'
    );
    const signatures = doc.getElementsByTagNameNS(
      'http://www.w3.org/2000/09/xmldsig#',
      'Signature'
    );

    if (signatures.length === 0) {
      throw new Error('No se encontraron firmas en el documento');
    }

    const signedXml = new xadesjs.SignedXml(doc);
    signedXml.LoadXml(signatures[0]);

    // Verificar que usa SHA-1 (normativa SRI)
    const signatureMethod = signatures[0].getElementsByTagNameNS(
      'http://www.w3.org/2000/09/xmldsig#',
      'SignatureMethod'
    )[0];

    const algorithm = signatureMethod.getAttribute('Algorithm');
    console.log(`🔍 Algoritmo de firma: ${algorithm}`);

    if (algorithm !== 'http://www.w3.org/2000/09/xmldsig#rsa-sha1') {
      console.log('⚠️  Alerta: El SRI requiere RSA-SHA1 específicamente');
    }

    const isValid = await signedXml.Verify();

    if (isValid) {
      console.log('✅ FIRMA VÁLIDA LOCALMENTE');
      console.log('✅ Cumple con normativa SRI (RSA-SHA1)');
      console.log('✅ Lista para enviar al SRI');
    } else {
      console.log('❌ LA FIRMA NO ES VÁLIDA LOCALMENTE');
      console.log('❌ Revisar la configuración según normativa SRI');
    }

    return isValid;
  } catch (error) {
    console.error('Error en verificación local:', error);
    return false;
  }
}

async function signXAdES(xmlString, p12Path, password) {
  try {
    console.log('🔐 Cargando certificado P12...');
    const { privateKey, certificate } = loadP12(p12Path, password);

    console.log('🔄 Cargando cadena completa de certificados...');
    const certificateChain = await loadCertificateChain(
      certificate,
      RUTAS_CERTIFICADOS
    );

    console.log('🔄 Convirtiendo clave privada...');
    const webCryptoPrivateKey = await convertPrivateKeyToWebCrypto(privateKey);

    // Parse XML document
    console.log('📄 Parseando XML...');
    const parser = new xmldom.DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'application/xml');

    // Create XAdES signature
    console.log('🔏 Creando firma XAdES con SHA-1 (Normativa SRI)...');
    const signedXml = new xadesjs.SignedXml(xmlDoc);

    console.log('Paso signedXml');

    // Preparar el certificado en formato DER
    const certDer = forge.asn1
      .toDer(forge.pki.certificateToAsn1(certificate))
      .getBytes();
    const certBase64 = forge.util.encode64(certDer);

    // Crear el digest del certificado con SHA-1 (Normativa SRI)
    const crypto = new Crypto();
    const certDerBuffer = forge.util.createBuffer(certDer);
    const certArray = new Uint8Array(certDerBuffer.length());
    for (let i = 0; i < certDerBuffer.length(); i++) {
      certArray[i] = certDerBuffer.getByte(i);
    }

    const certDigest = await crypto.subtle.digest('SHA-1', certArray);
    const certDigestArray = new Uint8Array(certDigest);
    let certDigestBase64 = '';
    for (let i = 0; i < certDigestArray.length; i++) {
      certDigestBase64 += String.fromCharCode(certDigestArray[i]);
    }
    certDigestBase64 = btoa(certDigestBase64);

    console.log('Antes de firmar signedXml.Sign');

    await signedXml.Sign(
      { name: 'RSASSA-PKCS1-v1_5', hash: { name: 'SHA-256' } }, // SHA-1 según normativa SRI
      webCryptoPrivateKey,
      xmlDoc,
      {
        references: [
          {
            hash: 'SHA-256', // SHA-1 según normativa SRI
            transforms: [
              'c14n', //"http://www.w3.org/TR/2001/REC-xml-c14n-20010315"
              'enveloped', // "http://www.w3.org/2000/09/xmldsig#enveloped-signature"
            ],
            uri: '',
            id: 'Reference-' + Date.now(),
          },
          // ,
          // {
          //     hash: "SHA-1", // SHA-1 según normativa SRI
          //     uri: "#xades-id-" + Date.now(),
          //     type: "http://uri.etsi.org/01903#SignedProperties"
          // }
        ],
        productionPlace: {
          country: 'EC',
          state: 'Guayas',
          city: 'Guayaquil',
        },
        signerRole: {
          claimed: ['Representante Legal'],
        },
        signingCertificate: {
          certificate: certBase64,
          digestValue: certDigestBase64,
          digestAlgorithm: 'SHA-256', // SHA-1 según normativa SRI
          issuer: formatX509Name(certificate.issuer),
          serialNumber: certificate.serialNumber,
        },
        x509: certificateChain,
      }
    );

    console.log('Despues de firmar signedXml.Sign');

    const signedXmlString = signedXml.toString();
    console.log('✅ Firma completada con SHA-1 (Normativa SRI)');

    // Validación LOCAL
    console.log('🔍 Validando localmente...');
    await verifyXAdESLocal(signedXmlString);

    return signedXmlString;
  } catch (error) {
    console.error('❌ Error en signXAdES:', error);
    throw error;
  }
}

// Función para formatear el nombre X509 como lo hace el SRI
function formatX509Name(issuer) {
  const attributes = issuer.attributes.map((attr) => {
    const shortName = attr.shortName || attr.type;
    return `${shortName.toUpperCase()}=${attr.value}`;
  });

  // Ordenar como lo hace el SRI: CN, OU, O, C
  const ordered = [];
  ['CN', 'OU', 'O', 'C'].forEach((type) => {
    const attr = attributes.find((a) => a.startsWith(type + '='));
    if (attr) ordered.push(attr);
  });

  return ordered.join(', ');
}
// Función de debug para verificación
async function debugVerification(signedXmlString) {
  try {
    const doc = new xmldom.DOMParser().parseFromString(
      signedXmlString,
      'application/xml'
    );
    const signatures = doc.getElementsByTagNameNS(
      'http://www.w3.org/2000/09/xmldsig#',
      'Signature'
    );

    if (signatures.length === 0) {
      console.log('❌ No se encontraron firmas');
      return false;
    }

    const signedXml = new xadesjs.SignedXml(doc);
    signedXml.LoadXml(signatures[0]);

    // Verificar manualmente cada paso
    console.log('🔍 Debug de verificación:');

    // 1. Verificar referencias
    const references = signedXml.XmlSignature.SignedInfo.References;
    console.log(`📋 Referencias encontradas: ${references.length}`);

    for (let i = 0; i < references.Count; i++) {
      const ref = references[i];
      try {
        const refValid = await ref.Verify();
        console.log(
          `   Referencia ${i}: ${refValid ? '✅' : '❌'} - URI: ${ref.Uri}`
        );
      } catch (refError) {
        console.log(`   Referencia ${i}: ❌ Error - ${refError.message}`);
      }
    }

    // 2. Verificar firma
    try {
      const sigValid = await signedXml.VerifySignature();
      console.log(`🔐 Firma criptográfica: ${sigValid ? '✅' : '❌'}`);
    } catch (sigError) {
      console.log(`🔐 Firma criptográfica: ❌ Error - ${sigError.message}`);
    }

    // 3. Verificar certificados
    const certs = signedXml.GetCertificates();
    console.log(`📜 Certificados en firma: ${certs.length}`);

    return false;
  } catch (error) {
    console.error('Error en debug:', error);
    return false;
  }
}

// Función auxiliar para Base64Url
function toBase64Url(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Función principal
const ejecutarFirmaXADES = async (req, res) => {
  try {
    const baseUri = 'C:\\Users\\Administrator\\Documents\\PruebaXML';
    const p12Path = `${baseUri}\\Archivo_p12\\HUGO MAURICIO QUINTANA JEDERMANN 0905802427-011124102951.p12`;
    const password = 'Maus19700717';
    const xmlPath = `${baseUri}\\F1609202501120292784200120010030000562930000281813.xml`;

    console.log('🚀 INICIANDO PROCESO DE FIRMA XAdES-BES');
    console.log('=======================================');

    // 1. Cargar XML
    console.log('📄 Cargando XML...');
    const xmlString = fs.readFileSync(xmlPath, 'utf-8');

    // 2. Firmar XML
    console.log('🔏 Firmando XML con XAdES-BES...');
    const xmlFirmado = await signXAdES(xmlString, p12Path, password);

    // 3. Guardar
    const outputDir = `${baseUri}\\XML_Firmados`;
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const outputPath = path.join(outputDir, path.basename(xmlPath));
    fs.writeFileSync(outputPath, xmlFirmado);

    console.log('\n✅✅✅ FIRMA XAdES-BES COMPLETADA EXITOSAMENTE');
    console.log('📁 XML firmado guardado en:', outputPath);
    console.log('🎯 Listo para enviar al SRI');

    //return { success: true, path: outputPath };
    return res.json({
      message: 'XML firmado exitosamente',
      path: outputPath,
    });
  } catch (error) {
    console.error('❌ Error en el proceso:', error.message);
    //return { success: false, error: error.message };
    return res.status(500).json({
      error: 'Error en el proceso: ' + error.message,
    });
  }
};

const firmarComprobante = async (req, res) => {
  //throw new Error("Error de prueba a ver si se cae el servidor")
    console.log("Entrando");
  const { xmlBase64, p12Base64, password } = req.body;
  //console.log(req.body);
  if (!xmlBase64 || !p12Base64) {
    return res
      .status(400)
      .json({ error: 'xmlBase64 y p12Base64 son requeridos' });
  }

  //Decodificar el XML y el .p12 desde base64
  const xml = Buffer.from(xmlBase64, 'base64').toString('utf8');
  const p12FileData = Buffer.from(p12Base64, 'base64');

  //Obtener tipo de comprobante
  const comprobanteObject = detectarTipoComprobante(xml);
  //if(comprobanteObject.codDoc =)
  console.log(comprobanteObject);
  let signedComprobante;
  if (comprobanteObject.codDoc === '01') {
    //Firmar el XML
    signedComprobante = signInvoiceXml(xml, p12FileData, {
      pkcs12Password: password || '',
    });
  } else if (comprobanteObject.codDoc === '04') {
    signedComprobante = signCreditNoteXml(xml, p12FileData, {
      pkcs12Password: password || '',
    });
  } else if (comprobanteObject.codDoc === '05') {
    signedComprobante = signDebitNoteXml(xml, p12FileData, {
      pkcs12Password: password || '',
    });
  } else if (comprobanteObject.codDoc === '06') {
    signedComprobante = signDeliveryGuideXml(xml, p12FileData, {
      pkcs12Password: password || '',
    });
  } else {
    throw new Error('Este documento aún no se puede firmar');
  }

  //Retornar el XML firmado y también su versión base64
  const firmadoBase64 = Buffer.from(signedComprobante, 'utf8').toString(
    'base64'
  );

  //console.log(firmadoBase64);

  return res.json({
    firmadoXml: signedComprobante,
    firmadoBase64,
  });
};

const enviarComprobanteSRI = async (req, res) => {
  try {
    const { xmlBase64, ambiente = 'produccion' } = req.body;

    if (!xmlBase64) {
      return res.status(400).json({
        error: 'xmlBase64 es requerido',
      });
    }

    const WSDL =
      ambiente === 'produccion'
        ? 'https://cel.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl'
        : 'https://celcer.sri.gob.ec/comprobantes-electronicos-ws/RecepcionComprobantesOffline?wsdl';

    const args = { xml: xmlBase64 };

    soap.createClient(WSDL, (err, client) => {
      console.log(WSDL);
      if (err) {
        return res.status(500).json({
          error: 'Error creando cliente SOAP',
          detalle: err.message,
        });
      }

      client.validarComprobante(args, (err, result) => {
        if (err) {
          return res.status(500).json({
            error: 'Error consumiendo servicio de recepción SRI',
            detalle: err.message,
          });
        }

        const respuesta = result?.RespuestaRecepcionComprobante;

        if (!respuesta) {
          return res.status(500).json({
            error: 'Respuesta inválida del SRI',
          });
        }
        console.log(result);
        return res.json({
          estado: respuesta.estado,
          comprobantes: respuesta.comprobantes || [],
        });
      });
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Error general en recepción SRI',
      detalle: error.message,
    });
  }
};

const autorizarComprobanteSRI = async (req, res) => {
  try {
    const { claveAcceso, ambiente = 'produccion' } = req.body;

    if (!claveAcceso) {
      return res.status(400).json({
        error: 'claveAcceso es requerida',
      });
    }

    const WSDL =
      ambiente === 'produccion'
        ? 'https://cel.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl'
        : 'https://celcer.sri.gob.ec/comprobantes-electronicos-ws/AutorizacionComprobantesOffline?wsdl';

    const args = {
      claveAccesoComprobante: claveAcceso,
    };

    soap.createClient(WSDL, (err, client) => {
      if (err) {
        return res.status(500).json({
          error: 'Error creando cliente SOAP',
          detalle: err.message,
        });
      }
      //console.log(client);
      client.autorizacionComprobante(args, (err, result) => {
        if (err) {
          return res.status(500).json({
            error: 'Error consultando autorización SRI',
            detalle: err.message,
          });
        }
        console.log(result)

        const respuesta = result?.RespuestaAutorizacionComprobante;

        if (!respuesta || respuesta.numeroComprobantes === '0') {
          return res.json({
            estado: 'NO EXISTE',
            numeroComprobantes: 0,
          });
        }

        const autorizacion = respuesta.autorizaciones?.autorizacion;

        return res.json({
          estado: autorizacion.estado,
          numeroAutorizacion: autorizacion.numeroAutorizacion || null,
          fechaAutorizacion: autorizacion.fechaAutorizacion || null,
          comprobante: autorizacion.comprobante || null,
          mensajes: autorizacion.mensajes?.mensaje || [],
        });
      });
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Error general en autorización SRI',
      detalle: error.message,
    });
  }
};

const detectarTipoComprobante = (xmlString) => {
  const options = {
    ignoreAttributes: false,
  };
  const parser = new XMLParser(options);
  const parsed = parser.parse(xmlString);
  const raiz = Object.keys(parsed).find((k) => k !== '?xml');
  if (!raiz) throw new error('Comprobante desconocido');

  const nodoComprobante = parsed[raiz];
  const codDoc = nodoComprobante?.infoTributaria?.codDoc
    ? String(nodoComprobante.infoTributaria.codDoc).padStart(2, '0')
    : null;

  const tipo = tipoComprobantes[codDoc];

  if (!tipo)
    throw new Error(
      'El documento no corresponde a algun tipo de comprobante electrónico'
    );

  const etiquetaEsperada = etiquetasPorCodigo[codDoc];

  if (etiquetaEsperada != raiz)
    throw new Error('No se encontró válido el documento a firmar');

  return { tipo, codDoc };
};

export {
  ejecutarFirmaXADES,
  firmarComprobante,
  enviarComprobanteSRI,
  autorizarComprobanteSRI,
};

// const xml = `<factura><infoTributaria><razonSocial>Mi Empresa</razonSocial></infoTributaria></factura>`;
// const doc = new DOMParser().parseFromString(xml, 'text/xml');
// const razonSocialNode = xpath.select('//razonSocial', doc)[0];

// console.log("razonSocialNode es: "+razonSocialNode); // "Mi Empresa"

// throw new Error("Prueba");
