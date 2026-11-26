const {
  OracleDBAdapterLigaProKids,
  OracleDBAdapterLigaProKids_user,
  OracleDBAdapter_Bscdesa52,
  OracleDBAdapter_ControlEC,
  OracleDBAdapter_User_Medios,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracledb = require("oracledb");

//const OracleDBAdapterMedios_ = new OracleDBAdapterMedios();
const OracleDBAdapterLigaProKids_ = new   OracleDBAdapterLigaProKids();
OracleDBAdapterLigaProKids_.connect();

const OracleDBAdapterLigaProKids_user_ = new   OracleDBAdapterLigaProKids_user();
OracleDBAdapterLigaProKids_user_.connect();

const OracleDBAdapter_Bscdesa52_ = new OracleDBAdapter_Bscdesa52();
OracleDBAdapter_Bscdesa52_.connect();

const OracleDBAdapter_ControlEC_ = new OracleDBAdapter_ControlEC();
OracleDBAdapter_ControlEC_.connect();

const OracleDBAdapter_User_Medios_ = new OracleDBAdapter_User_Medios();
OracleDBAdapter_User_Medios_.connect();


function getData_Documentos_Pago_Medio() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM DOCUMENTOS_PAGO_MEDIO WHERE FACT_XMLFILENAME IS NOT NULL AND FACT_XMLMIMETYPE IS NOT NULL
    ORDER BY COD_DOC_PAGO_MEDIO ASC
    `;
    const data = await OracleDBAdapter_User_Medios_.executeQuery(query, []); //OracleDBAdapter_Bscdesa52_
    resolve(data);
  });
}

function updateDataTabla_Documentos_Pago_Medio(cod_documento, extensionArchivo_doc) {
  return new Promise(async function (resolve, reject) {
    const query = `
    BEGIN
      UPDATE DOCUMENTOS_PAGO_MEDIO 
      SET FILE_MIMETYPE = :extensionArchivo_doc
      WHERE COD_DOC_PAGO_MEDIO = :cod_documento;
      COMMIT;
    END;
    `;

    // Bind variables
    const bindParams = {
      cod_documento: cod_documento,
      extensionArchivo_doc: extensionArchivo_doc
    };

    try {
      const data = await OracleDBAdapter_User_Medios_.executeQuery(query, bindParams); 
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}

function postDataTabla_Pago_Medio(cod_pago_medio,cod_medio,filename,mimetype) {
  return new Promise(async function (resolve, reject) {
    const query = `
    DECLARE
      V_SECUENCIA NUMBER;
    BEGIN
      V_SECUENCIA := DOCUMENTOS_PAGO_MEDIO_SEQ.NEXTVAL;
      INSERT INTO DOCUMENTOS_PAGO_MEDIO (COD_DOC_PAGO_MEDIO, COD_PAGO_MEDIO, COD_MEDIO, FILENAME, FILE_MIMETYPE, ID_TIPO_DOC)
      VALUES (V_SECUENCIA, ${cod_pago_medio}, ${cod_medio}, '${filename}', '${mimetype}', 5);
      COMMIT;
      :nextVal := V_SECUENCIA;
    END; 
    `;
    const data = await OracleDBAdapter_User_Medios_.executeQueryOutBinds(query, {
      nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    });
    resolve({
      nextVal: data.nextVal,
    });
  })
}


function getData_Documentos_Reporteros() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM DOCUMENTOS_REPORTERO WHERE FILENAME_FOTO IS NOT NULL AND MIMETYPE_FOTO IS NOT NULL
    ORDER BY COD_DOC_REPORTERO ASC
    `;
    const data = await OracleDBAdapter_User_Medios_.executeQuery(query, []); //OracleDBAdapter_Bscdesa52_
    resolve(data);
  });
}

function updateDataTabla_Documentos_Reportero(cod_documento, extensionArchivo_doc) {
  return new Promise(async function (resolve, reject) {
    const query = `
    BEGIN
      UPDATE DOCUMENTOS_REPORTERO 
      SET MIMETYPE_FOTO = :extensionArchivo_doc
      WHERE COD_DOC_REPORTERO = :cod_documento;
      COMMIT;
    END;
    `;

    // Bind variables
    const bindParams = {
      cod_documento: cod_documento,
      extensionArchivo_doc: extensionArchivo_doc
    };

    try {
      const data = await OracleDBAdapter_User_Medios_.executeQuery(query, bindParams); 
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}


function getData_Documentos_Medios() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM DOCUMENTOS_MEDIO WHERE FILENAME IS NOT NULL AND FILE_MIMETYPE IS NOT NULL
    ORDER BY COD_DOC_MEDIO ASC
    `;
    const data = await OracleDBAdapter_User_Medios_.executeQuery(query, []); //OracleDBAdapter_Bscdesa52_
    resolve(data);
  });
}

function updateDataTabla_Documentos_Medio(cod_documento, extensionArchivo_doc) {
  return new Promise(async function (resolve, reject) {
    const query = `
    BEGIN
      UPDATE DOCUMENTOS_MEDIO 
      SET FILE_MIMETYPE = :extensionArchivo_doc
      WHERE COD_DOC_MEDIO = :cod_documento;
      COMMIT;
    END;
    `;

    // Bind variables
    const bindParams = {
      cod_documento: cod_documento,
      extensionArchivo_doc: extensionArchivo_doc
    };

    try {
      const data = await OracleDBAdapter_User_Medios_.executeQuery(query, bindParams); 
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}


function getData_Documentos_Items() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM DOCUMENTOS_ITEMS WHERE FILENAME_FOTO IS NOT NULL AND MIMETYPE_FOTO IS NOT NULL
    ORDER BY COD_DOC_ITEM ASC
    `;
    const data = await OracleDBAdapter_User_Medios_.executeQuery(query, []); //OracleDBAdapter_Bscdesa52_
    resolve(data);
  });
}


function updateDataTabla_Documentos_Items(cod_doc_item, extensionArchivo_foto) {
  return new Promise(async function (resolve, reject) {
    const query = `
    BEGIN
      UPDATE DOCUMENTOS_ITEMS 
      SET MIMETYPE_FOTO = :extensionArchivo_foto
      WHERE COD_DOC_ITEM = :cod_doc_item;
      COMMIT;
    END;
    `;

    // Bind variables
    const bindParams = {
      cod_doc_item: cod_doc_item,
      extensionArchivo_foto: extensionArchivo_foto
    };

    try {
      const data = await OracleDBAdapter_User_Medios_.executeQuery(query, bindParams); 
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}


// ---- BSCDESA52
function getData_Contrato_Plantilla() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM CONTRATO_PLANTILLA WHERE CONTRATO_FILENAME IS NOT NULL AND FOTO_FILENAME IS NOT NULL
    ORDER BY COD_CONTRATO ASC
    `;
    const data = await OracleDBAdapter_ControlEC_.executeQuery(query, []); //OracleDBAdapter_Bscdesa52_
    resolve(data);
  });
}

function updateDataTabla_Contrato_Plantilla(cod_contrato, contrato_format_mimetype, cod_anexo4_cpd, foto_format_mimetype) {
  return new Promise(async function (resolve, reject) {
    const query = `
    BEGIN
      UPDATE CONTRATO_PLANTILLA 
      SET CONTRATO_MIMETYPE = :contrato_format_mimetype, 
          FOTO_MIMETYPE = :foto_format_mimetype
      WHERE COD_CONTRATO = :cod_contrato AND COD_ANEXO4_CDP = :cod_anexo4_cpd;
      COMMIT;
    END;
    `;

    // Bind variables
    const bindParams = {
      contrato_format_mimetype: contrato_format_mimetype,
      foto_format_mimetype: foto_format_mimetype,
      cod_contrato: cod_contrato,
      cod_anexo4_cpd: cod_anexo4_cpd
    };

    try {
      const data = await OracleDBAdapter_ControlEC_.executeQuery(query, bindParams); 
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}


function getData_Documento_TipoContrato() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * DOCUMENTO_TIPO_CONTRATO WHERE TIPOCONTRATO_FILENAME IS NOT NULL
    `;
    const data = await OracleDBAdapter_Bscdesa52_.executeQuery(query, []);
    resolve(data);
  });
}

function getData_Documento_SoportesAnexo() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * SOPORTES_ANEXO1 WHERE NOMBRE_ARCHIVO IS NOT NULL
    `;
    const data = await OracleDBAdapter_Bscdesa52_.executeQuery(query, []);
    resolve(data);
  });
}

function getData_Documento_SoportesAnexo_Caja_DPR() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * SOPORTES_ANEXO_CAJA_DPR WHERE FILE_NAME IS NOT NULL
    `;
    const data = await OracleDBAdapter_Bscdesa52_.executeQuery(query, []);
    resolve(data);
  });
}

// -----
function getDataDocumentosJugadores_LgKids() {
  return new Promise(async function (resolve, reject) {
    const query = `
    SELECT * FROM DOCUMENTOS_JUGADORES WHERE 1=1 AND FOTO_FILENAME IS NOT NULL OR DOC_FILENAME IS NOT NULL
    `;
    const data = await OracleDBAdapterLigaProKids_.executeQuery(query, []);
    resolve(data);
  });
}


function getDataDocumentosEntrenadores_LgKids(offset, next) {
  return new Promise(async function (resolve, reject) {
    //await iniciarConexion();
    const query = `
      SELECT * FROM DOCUMENTOS_ENTRENADORES WHERE FILENAME IS NOT NULL
    `;
    const data = await OracleDBAdapterLigaProKids_.executeQuery(query, []);
    resolve(data);
  });
}

function postDataTablaTempJugadores(cod_jugador, filename_img, mimetype_img, filename_doc, mimetype_doc) {
  return new Promise(async function (resolve, reject) {
    const query = `
    DECLARE
      V_SECUENCIA NUMBER;
    BEGIN
      V_SECUENCIA := S_DOCS_JUGADORES.NEXTVAL;
      INSERT INTO DOCS_JUGADORES (ID_DOC_JUGADOR, ID_JUGADOR, FECHA_REGISTRO, FILENAME_IMG, MIMETYPE_IMG, FILENAME_DOC, MIMETYPE_DOC, CARPETA)
      VALUES (V_SECUENCIA, '${cod_jugador}', SYSDATE, '${filename_img}', '${mimetype_img}', '${filename_doc}', '${mimetype_doc}','LigaProKids/Jugadores');
      COMMIT;
      :nextVal := V_SECUENCIA;
    END; 
    `;
    const data = await OracleDBAdapterLigaProKids_user_.executeQueryOutBinds(query, {
      nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    });
    resolve({
      nextVal: data.nextVal,
    });
  })
}

function postDataTablaTempEntrenadores(codigo, filename_img, mimetype_img) {
  return new Promise(async function (resolve, reject) {
    const query = `
    DECLARE
      V_SECUENCIA NUMBER;
    BEGIN
      V_SECUENCIA := S_DOCS_ENTRENADORES.NEXTVAL;
      INSERT INTO DOCS_ENTRENADORES (ID_DOC_ENTRENADOR, ID_ENTRENADOR, FECHA_REGISTRO, FILENAME_FOTO, MIMETYPE_FOTO, CARPETA)
      VALUES (V_SECUENCIA, '${codigo}', SYSDATE, '${filename_img}', '${mimetype_img}', 'LigaProKids/Entrenadores');
      COMMIT;
      :nextVal := V_SECUENCIA;
    END; 
    `;
    const data = await OracleDBAdapterLigaProKids_user_.executeQueryOutBinds(query, {
      nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    });
    resolve({
      nextVal: data.nextVal,
    });
  });
}

// const saveArchivoFormulario = () => {
//   return new Promise(async function (resolve, reject) {
//     await iniciarConexion();
//     try {
//       const query = `SELECT * FROM ESP_DOCUMENTOS_HABILITANTES`;
//       const data = await OracleDBAdapterLigaProKids_.executeQuery(query, []);
//       resolve(data);
//     } catch (error) {
//       reject(error);
//     }
//   });
// };

module.exports = {
  getDataDocumentosJugadores_LgKids,
  getDataDocumentosEntrenadores_LgKids,
  postDataTablaTempJugadores,
  postDataTablaTempEntrenadores,
  getData_Contrato_Plantilla,
  getData_Documento_TipoContrato,
  getData_Documento_SoportesAnexo,
  getData_Documento_SoportesAnexo_Caja_DPR,
  updateDataTabla_Contrato_Plantilla,
  getData_Documentos_Items,
  updateDataTabla_Documentos_Items,
  getData_Documentos_Medios,
  updateDataTabla_Documentos_Medio,
  getData_Documentos_Reporteros,
  updateDataTabla_Documentos_Reportero,
  getData_Documentos_Pago_Medio,
  updateDataTabla_Documentos_Pago_Medio,
  postDataTabla_Pago_Medio
};
