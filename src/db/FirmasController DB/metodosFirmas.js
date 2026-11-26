const {
  OracleDBAdapterSIAC,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracledb = require("oracledb");

const oracleDBAdapterSIAC_ = new OracleDBAdapterSIAC();
oracleDBAdapterSIAC_.connect();

function postCertificadosLaborales(id_colaborador, tipoDoc) {
  return new Promise(async function (resolve, reject) {
    const query = `
        BEGIN
            INSERT INTO ADMOL_CERTIFICADOS_REG(COD_ADMOL_CERTIFICADOS_REG,COD_ALUMNO,TIPO_CERTIFICADO,FECHA_SOLICITA, FECHA_VALIDEZ)
	        VALUES(NULL,'${id_colaborador}',${tipoDoc},SYSDATE, ADD_MONTHS(SYSDATE, 2));
            COMMIT;
        END;`;
    const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
    resolve(data);
  });
}

function getIDNext(id_colaborador, nombre_certificado) {
  return new Promise(async function (resolve, reject) {
    let data;
    const query = `
        DECLARE
          V_NEXT_VAL NUMBER; 
        BEGIN
          V_NEXT_VAL := S_DOCUMENTOS.NEXTVAL;
  
          INSERT INTO DOCUMENTOS_DIGITALES (CODIGO_DOCUMENTO, FECHA_ELABORACION, DESCRIPCION, NOMBRE_ARCHIVO, COD_ESTUDIANTE, PROVEEDOR_FIRMA, SECUENCIA_UANATACA)
          VALUES (V_NEXT_VAL, SYSDATE, '${nombre_certificado}', V_NEXT_VAL || '.pdf', ${id_colaborador}, 'UANATACA', 'FUT-'||V_NEXT_VAL);
  
          INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
          VALUES (V_NEXT_VAL, 1, 'AAAXF+AAGAACNu7AAd', 'S', 'LIC. JORGE PÁEZ GALÁRRAGA');
  
          COMMIT;
  
          :nextVal := V_NEXT_VAL; -- Asignar el valor a la variable de salida
  
        END;`;
    data = await oracleDBAdapterSIAC_.executeQueryOutBinds(query, {
      nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
    });
    resolve({
      nextVal: data.nextVal,
    });
  });
}

module.exports = {
  postCertificadosLaborales,
  getIDNext,
};
