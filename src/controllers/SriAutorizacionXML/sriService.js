// services/sriService.js
const axios = require('axios');
const xml2js = require('xml2js');
const sriConfig = require('../../../config/sriConfig');

class SriService {
  constructor(ambiente = 'production') {
    this.config = sriConfig[ambiente];
    this.parser = new xml2js.Parser({ explicitArray: false });
    this.builder = new xml2js.Builder({
      xmldec: { version: '1.0', encoding: 'UTF-8' }
    });
  }

  /**
   * Envía un comprobante XML firmado al SRI para recepción
   * @param {string} xmlFirmado - XML firmado en base64
   * @returns {Promise<Object>} Respuesta del SRI
   */
  async enviarComprobante(xmlFirmado) {
    try {
      const soapEnvelope = this._crearSoapEnvelopeRecepcion(xmlFirmado);
      
      const response = await this._hacerRequestSOAP(
        this.config.recepcion,
        soapEnvelope,
        'validarComprobante'
      );

      return this._procesarRespuestaRecepcion(response);
    } catch (error) {
      throw this._manejarError(error);
    }
  }

  /**
   * Consulta la autorización de un comprobante
   * @param {string} claveAcceso - Clave de acceso del comprobante
   * @returns {Promise<Object>} Estado de autorización
   */
  async consultarAutorizacion(claveAcceso) {
    try {
      const soapEnvelope = this._crearSoapEnvelopeAutorizacion(claveAcceso);
      
      const response = await this._hacerRequestSOAP(
        this.config.autorizacion,
        soapEnvelope,
        'autorizacionComprobante'
      );

      return this._procesarRespuestaAutorizacion(response);
    } catch (error) {
      throw this._manejarError(error);
    }
  }

  /**
   * Crea el envelope SOAP para recepción
   */
  _crearSoapEnvelopeRecepcion(xmlFirmado) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <validarComprobante xmlns="http://ec.gob.sri.ws.recepcion">
      <xml>${xmlFirmado}</xml>
    </validarComprobante>
  </soap:Body>
</soap:Envelope>`;
  }

  /**
   * Crea el envelope SOAP para autorización
   */
  _crearSoapEnvelopeAutorizacion(claveAcceso) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <autorizacionComprobante xmlns="http://ec.gob.sri.ws.autorizacion">
      <claveAccesoComprobante>${claveAcceso}</claveAccesoComprobante>
    </autorizacionComprobante>
  </soap:Body>
</soap:Envelope>`;
  }

  /**
   * Realiza la petición SOAP con reintentos
   */
  async _hacerRequestSOAP(url, soapEnvelope, action, intento = 1) {
    try {
      const headers = {
        ...sriConfig.common.soapHeaders,
        'SOAPAction': `http://ec.gob.sri.ws.${action.split('/')[0]}/${action}`
      };

      const response = await axios.post(url, soapEnvelope, {
        headers: headers,
        timeout: this.config.timeout,
        validateStatus: (status) => status < 500
      });

      return response.data;
    } catch (error) {
      if (intento < this.config.maxRetries && this._esErrorReintentable(error)) {
        await this._esperar(this.config.retryDelay);
        return this._hacerRequestSOAP(url, soapEnvelope, action, intento + 1);
      }
      throw error;
    }
  }

  /**
   * Procesa la respuesta de recepción
   */
  async _procesarRespuestaRecepcion(xmlResponse) {
    try {
      const result = await this.parser.parseStringPromise(xmlResponse);
      
      const soapBody = result['soap:Envelope']['soap:Body'];
      const respuesta = soapBody.validarComprobanteResponse.return;
      
      return {
        estado: respuesta.estado,
        comprobantes: this._procesarComprobantes(respuesta.comprobantes)
      };
    } catch (error) {
      throw new Error(`Error procesando respuesta de recepción: ${error.message}`);
    }
  }

  /**
   * Procesa la respuesta de autorización
   */
  async _procesarRespuestaAutorizacion(xmlResponse) {
    try {
      const result = await this.parser.parseStringPromise(xmlResponse);
      
      const soapBody = result['soap:Envelope']['soap:Body'];
      const respuesta = soapBody.autorizacionComprobanteResponse.return;
      
      return {
        claveAcceso: respuesta.claveAcceso,
        numeroComprobantes: respuesta.numeroComprobantes,
        autorizaciones: this._procesarAutorizaciones(respuesta.autorizaciones)
      };
    } catch (error) {
      throw new Error(`Error procesando respuesta de autorización: ${error.message}`);
    }
  }

  /**
   * Procesa la lista de comprobantes
   */
  _procesarComprobantes(comprobantes) {
    if (!comprobantes) return [];
    
    const comps = comprobantes.comprobante;
    return Array.isArray(comps) ? comps : [comps];
  }

  /**
   * Procesa las autorizaciones
   */
  _procesarAutorizaciones(autorizaciones) {
    if (!autorizaciones) return [];
    
    const auths = autorizaciones.autorizacion;
    const authArray = Array.isArray(auths) ? auths : [auths];
    
    return authArray.map(auth => ({
      estado: auth.estado,
      numeroAutorizacion: auth.numeroAutorizacion,
      fechaAutorizacion: auth.fechaAutorizacion,
      ambiente: auth.ambiente,
      comprobante: auth.comprobante
    }));
  }

  /**
   * Determina si un error es reintentable
   */
  _esErrorReintentable(error) {
    return error.code === 'ECONNRESET' || 
           error.code === 'ETIMEDOUT' || 
           error.response?.status === 503;
  }

  /**
   * Espera un tiempo determinado
   */
  _esperar(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Maneja errores de forma uniforme
   */
  _manejarError(error) {
    if (error.response) {
      // Error del servidor SRI
      return new Error(`Error SRI: ${error.response.status} - ${error.response.statusText}`);
    } else if (error.request) {
      // Error de conexión
      return new Error(`Error de conexión: ${error.message}`);
    } else {
      // Error interno
      return new Error(`Error interno: ${error.message}`);
    }
  }
}

module.exports = {
    SriService
}