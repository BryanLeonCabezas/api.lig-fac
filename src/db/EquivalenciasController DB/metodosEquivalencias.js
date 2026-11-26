const {
  OracleDBAdapterSIAC,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracledb = require("oracledb");

const oracleDBAdapterSIAC_ = new OracleDBAdapterSIAC();
oracleDBAdapterSIAC_.connect();

function postCertificadoRecordNotas(codigo_alumno, tipoDoc) {
  return new Promise(async function (resolve, reject) {
    if (tipoDoc == 1) {
      const query = `
        BEGIN
            INSERT INTO ADMOL_CERTIFICADOS_REG(COD_ADMOL_CERTIFICADOS_REG,COD_ALUMNO,TIPO_CERTIFICADO,FECHA_SOLICITA, FECHA_VALIDEZ)
	        VALUES(NULL,'${codigo_alumno}',2,SYSDATE, ADD_MONTHS(SYSDATE, 12));
            COMMIT;
        END;
          `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } else if (tipoDoc == 2) {
      const query = `
        BEGIN
            INSERT INTO ADMOL_CERTIFICADOS_REG(COD_ADMOL_CERTIFICADOS_REG,COD_ALUMNO,TIPO_CERTIFICADO,FECHA_SOLICITA, FECHA_VALIDEZ)
	        VALUES(NULL,'${codigo_alumno}',3,SYSDATE, ADD_MONTHS(SYSDATE, 12));
            COMMIT;
        END;
          `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    }
  });
}

function getIDCertificadoRecordNotas(cod_alumno) {
  return new Promise(async function (resolve, reject) {
    const query = `
        SELECT MAX(COD_ADMOL_CERTIFICADOS_REG) AS REG_MAX
		FROM ADMOL_CERTIFICADOS_REG
		WHERE COD_ALUMNO = '${cod_alumno}'
		AND TIPO_CERTIFICADO = 2
          `;
    const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
    resolve(data);
  });
}

function getNivelAcad(cod_alumno, cod_equivalencia) {
  return new Promise(async function (resolve, reject) {
    const params = {
      tipo_al: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
      cod_sub_uni: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
      cod_programa: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
      cod_especialidad: { type: oracledb.STRING, dir: oracledb.BIND_OUT },
    };
    const query = `
        DECLARE
            V_SUB_UNID VARCHAR2(4);
            V_PROGRAMA VARCHAR2(2);
            V_ESPECIALIDAD VARCHAR2(3);
        BEGIN
            select TA.PSU_SUA_COD_SUB_UNIDAD, TA.PSU_COD_PROGRAMA, TA.COD_ESPECIALIZAC INTO V_SUB_UNID, V_PROGRAMA, V_ESPECIALIDAD
            from TITULOS_ALUMNOS TA, T_EQUIVAL_PROGRAMA TEP 
            WHERE TA.PSU_SUA_COD_SUB_UNIDAD = TEP.COD_SUB_UNIDAD 
            AND TA.PSU_COD_PROGRAMA = TEP.COD_PROGRAMA 
            AND TEP.COD_CARRERA_EQUIVALENCIA = '${cod_equivalencia}'
            AND TA.ALU_PNA_COD_ALUMNO = '${cod_alumno}'
            AND TA.EQUIVALENCIA_ACAD IS NULL;

            :tipo_al := PKG_SERVICIOS_LINEA.F_NIVELACAD2(V_SUB_UNID);
            :cod_sub_uni := V_SUB_UNID;
            :cod_programa := V_PROGRAMA;
            :cod_especialidad := V_ESPECIALIDAD;
        END; `;
    const data = await oracleDBAdapterSIAC_.executeQueryOutBinds(query, params);
    console.log(data);
    resolve({
      tipo_al: data.tipo_al,
      cod_sub_uni: data.cod_sub_uni,
      cod_programa: data.cod_programa,
      cod_especialidad: data.cod_especialidad,
    });
  });
}

function getIDNextCal(cod_alumno, tipoDoc, nextValTitulo) {
  return new Promise(async function (resolve, reject) {
    let data;
    if (tipoDoc == 1 && nextValTitulo !== null) {
      console.log("Record con valortitulo");
      const query = `
        DECLARE
          V_NEXT_VAL NUMBER; 
        BEGIN
          V_NEXT_VAL := S_DOCUMENTOS.NEXTVAL;
  
          INSERT INTO DOCUMENTOS_DIGITALES (CODIGO_DOCUMENTO, FECHA_ELABORACION, DESCRIPCION, NOMBRE_ARCHIVO, COD_ESTUDIANTE, PROVEEDOR_FIRMA, SECUENCIA_UANATACA)
          VALUES (V_NEXT_VAL, SYSDATE, 'RECORD ACADEMICO EQUIVALENCIAS PRODUCCION', V_NEXT_VAL || '.pdf', ${cod_alumno}, 'UANATACA', 'FUT-'||V_NEXT_VAL);
  
          INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
          VALUES (V_NEXT_VAL, 1, 'AAAXF+AAGAACNu7AAd', 'S', 'LIC. JORGE PÁEZ GALÁRRAGA');

          INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
          VALUES (V_NEXT_VAL, 2, 'AAAXF+AAIAAO1vkAAC', 'S', 'Phd. JOAQUIN HERNANDEZ ALVARADO');

          UPDATE DOCUMENTOS_DIGITALES
          SET SECUENCIA_UANATACA = 'FUT-'||V_NEXT_VAL
          WHERE CODIGO_DOCUMENTO = ${nextValTitulo};
  
          COMMIT;
  
          :nextVal := V_NEXT_VAL; -- Asignar el valor a la variable de salida
  
        END;`;
      data = await oracleDBAdapterSIAC_.executeQueryOutBinds(query, {
        nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
      });
    } else if (tipoDoc == 1 && nextValTitulo == null) {
      console.log("Record sin valortitulo");
      const query = `
        DECLARE
          V_NEXT_VAL NUMBER; 
        BEGIN
          V_NEXT_VAL := S_DOCUMENTOS.NEXTVAL;
  
          INSERT INTO DOCUMENTOS_DIGITALES (CODIGO_DOCUMENTO, FECHA_ELABORACION, DESCRIPCION, NOMBRE_ARCHIVO, COD_ESTUDIANTE, PROVEEDOR_FIRMA, SECUENCIA_UANATACA)
          VALUES (V_NEXT_VAL, SYSDATE, 'RECORD ACADEMICO EQUIVALENCIAS PRODUCCION', V_NEXT_VAL || '.pdf', ${cod_alumno}, 'UANATACA', 'FUT-'||V_NEXT_VAL);
  
          INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
          VALUES (V_NEXT_VAL, 1, 'AAAXF+AAGAACNu7AAd', 'S', 'LIC. JORGE PÁEZ GALÁRRAGA');

          INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
          VALUES (V_NEXT_VAL, 2, 'AAAXF+AAIAAO1vkAAC', 'S', 'Phd. JOAQUIN HERNANDEZ ALVARADO');
  
          COMMIT;
  
          :nextVal := V_NEXT_VAL; -- Asignar el valor a la variable de salida
  
        END;`;
      data = await oracleDBAdapterSIAC_.executeQueryOutBinds(query, {
        nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
      });
    } else if (tipoDoc == 2) {
      console.log("titulo");
      const query = `
      DECLARE
        V_NEXT_VAL NUMBER; 
      BEGIN
        V_NEXT_VAL := S_DOCUMENTOS.NEXTVAL;

        INSERT INTO DOCUMENTOS_DIGITALES (CODIGO_DOCUMENTO, FECHA_ELABORACION, DESCRIPCION, NOMBRE_ARCHIVO, COD_ESTUDIANTE, PROVEEDOR_FIRMA, SECUENCIA_UANATACA)
        VALUES (V_NEXT_VAL, SYSDATE, 'CERTIFICADO DE TITULO ACADEMICO EQUIVALENCIAS PRODUCCION', V_NEXT_VAL || '.pdf', ${cod_alumno}, 'UANATACA', 'FUT-'||V_NEXT_VAL);

        INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
        VALUES (V_NEXT_VAL, 1, 'AAAXF+AAGAACNu7AAd', 'S', 'LIC. JORGE PÁEZ GALÁRRAGA');

        INSERT INTO FIRMAS_DIGITALES (COD_DOCUMENTO, LINEA, COD_PERSONA, FIRMADO, DESCRIPCION)
        VALUES (V_NEXT_VAL, 2, 'AAAXF+AAIAAO1vkAAC', 'S', 'Phd. JOAQUIN HERNANDEZ ALVARADO');

        COMMIT;

        :nextVal := V_NEXT_VAL; -- Asignar el valor a la variable de salida

      END;`;
      data = await oracleDBAdapterSIAC_.executeQueryOutBinds(query, {
        nextVal: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT },
      });
    }
    resolve({
      nextVal: data.nextVal,
    });
  });
}

const getPersonasEnvioCorreos = () => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
      SELECT * FROM (
        SELECT TECA.ID_CORREO,
               TECA.COD_IDENTIFICACION IDENTIFICACION,
               TECG.CARRERA_EQUIVALENCIA,
               P.NOMBRES || ' ' || P.APELLIDOS NOMBRES,
               SUBSTR(P.EMAIL, 1, INSTR(P.EMAIL, '@') - 1) USUARIO,
               P.EMAIL CORREO_USUARIO,
               P.EMAIL_OPCIONAL CORREO_PERSONAL,
               P.CLAVE_INTERNET CLAVE_INTERNET,
               TECA.ESTADO_ENVIO,
               TECA.FECHA_REGISTRO_FROM_ENVIO,
               TECA.USUARIO_ENVIO,
               TECA.ESTADO_SOLICITUD
        FROM T_EQU_CORREOS_ALUMNI TECA, PERSONA P, T_EQUIVAL_CARRERA_GLOBAL TECG
        WHERE TECA.COD_IDENTIFICACION = P.COD_IDENTIFICACION
        AND TECA.CODIGO_EQUIVALENCIA = TECG.COD_CARRERA_EQUIVALENCIA
        AND TECA.ESTADO_ENVIO = 'N'
    )
    WHERE ROWNUM <= 400
        `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

const getPersonasEnvioCorreosEstados = () => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
            SELECT * FROM (
              SELECT TECA.ID_CORREO,
                     TECA.COD_IDENTIFICACION IDENTIFICACION,
                     TECG.CARRERA_EQUIVALENCIA,
                     P.NOMBRES || ' ' || P.APELLIDOS NOMBRES,
                     SUBSTR(P.EMAIL, 1, INSTR(P.EMAIL, '@') - 1) USUARIO,
                     P.EMAIL CORREO_USUARIO,
                     P.CLAVE_INTERNET CLAVE_INTERNET,
                     TECA.ESTADO_ENVIO,
                     TECA.FECHA_REGISTRO_FROM_ENVIO,
                     TECA.USUARIO_ENVIO,
                     TECA.ESTADO_SOLICITUD
              FROM T_EQU_CORREOS_ALUMNI TECA, PERSONA P, T_EQUIVAL_CARRERA_GLOBAL TECG
              WHERE TECA.COD_IDENTIFICACION = P.COD_IDENTIFICACION
              AND TECA.CODIGO_EQUIVALENCIA = TECG.COD_CARRERA_EQUIVALENCIA
              AND TECA.ESTADO_ENVIO = 'N'
          )
          WHERE ROWNUM <= 400
              `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

const updatePersonaEnvioCorreos = (id_correo) => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
            BEGIN
                UPDATE T_EQU_CORREOS_ALUMNI
                SET ESTADO_ENVIO = 'S'
                WHERE ID_CORREO = '${id_correo}';
                COMMIT;
            END;
            `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

const updatePersonaEnvioCorreosPasados = (id_correo) => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
              BEGIN
                  UPDATE T_EQU_CORREOS_ALUMNI
                  SET ESTADO_ENVIO = 'P'
                  WHERE ID_CORREO = '${id_correo}';
                  COMMIT;
              END;
              `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

const updatePersonaEnvioCorreosFallidos = (id_correo) => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
              BEGIN
                  UPDATE T_EQU_CORREOS_ALUMNI
                  SET ESTADO_ENVIO = 'F'
                  WHERE ID_CORREO = '${id_correo}';
                  COMMIT;
              END;
              `;
      const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  postCertificadoRecordNotas,
  getIDCertificadoRecordNotas,
  getNivelAcad,
  getIDNextCal,
  getPersonasEnvioCorreos,
  updatePersonaEnvioCorreos,
  updatePersonaEnvioCorreosFallidos,
  updatePersonaEnvioCorreosPasados,
  getPersonasEnvioCorreosEstados,
};
