const {
  OracleDBAdapterSIAC,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracleDBAdapter = new OracleDBAdapterSIAC();
oracleDBAdapter.connect();

function getDataEstudiantes_Facturas() {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
            DECLARE 
            CURSOR REGISTRO IS SELECT DISTINCT FC.ALU_PNA_COD_ALUMNO COD_ESTUDIANTE,PR.TOKEN,PE.EMAIL, PE.NOMBRES || ' ' || PE.APELLIDOS NOMBRE_ALUMNO
                FROM CAJ_FACT_CABECERA FC,CAJ_PAGOS_RECURRENTES PR,PERSONA PE,ALUMNO AL
                WHERE TRUNC(FC.FECHA_VCMTO) BETWEEN (TRUNC(SYSDATE) - 3) AND TRUNC(SYSDATE)
                AND FC.SUBTOTAL_PROD_SINIVA+FC.SUBTOTAL_PROD_IVA+FC.IVA-FC.TOTAL_ABONADO-FC.DESCUENTO >= 1
                AND FC.ALU_PNA_COD_ALUMNO = PR.COD_ALUMNO
                AND PR.RECURRENTE = 'S'
                AND PR.ESTADO = 'A'
                AND FC.ALU_PNA_COD_ALUMNO = AL.PNA_COD_ALUMNO
                AND AL.PNA_TIP_COD_TIPO_ID = PE.TIP_COD_TIPO_ID
                AND AL.PNA_COD_IDENTIFICACION = PE.COD_IDENTIFICACION
                
                UNION
                SELECT ND.COD_ALUM,PR.TOKEN,PE.EMAIL,PE.NOMBRES||' '||PE.APELLIDOS
                FROM CAJ_NOTAS_DEBITO_CREDITO ND,CAJ_PAGOS_RECURRENTES PR,PERSONA PE,ALUMNO AL,CAJ_TIPOS_NOTA TN
                WHERE TRUNC(ND.FECHA) BETWEEN (TRUNC(SYSDATE) - 3) AND TRUNC(SYSDATE)
                AND ND.SALDO > 1
                AND ND.TIP_NOT_CODIGO = TN.CODIGO
                AND TN.CREDITO_DEBITO = 'D'
                AND ND.COD_ALUM = PR.COD_ALUMNO
                AND PR.RECURRENTE = 'S'
                AND PR.ESTADO = 'A'
                AND ND.COD_ALUM = AL.PNA_COD_ALUMNO
                AND AL.PNA_TIP_COD_TIPO_ID = PE.TIP_COD_TIPO_ID
                AND AL.PNA_COD_IDENTIFICACION = PE.COD_IDENTIFICACION;
            CURSOR REGISTRO2 (P_CODIGO_ESTUDIANTE VARCHAR2) IS
                SELECT 'F-' TIPO, FC.NUMERO,FC.SUBTOTAL_PROD_SINIVA+FC.SUBTOTAL_PROD_IVA+FC.IVA-FC.TOTAL_ABONADO-FC.DESCUENTO VALOR
                FROM CAJ_FACT_CABECERA FC
                WHERE FC.ALU_PNA_COD_ALUMNO = P_CODIGO_ESTUDIANTE
                AND TRUNC(FC.FECHA_VCMTO) BETWEEN (TRUNC(SYSDATE) - 3) AND TRUNC(SYSDATE)
                AND FC.SUBTOTAL_PROD_SINIVA+FC.SUBTOTAL_PROD_IVA+FC.IVA-FC.TOTAL_ABONADO-FC.DESCUENTO >= 1
                UNION
                SELECT 'N-',ND.NUMERO,ND.SALDO
                FROM CAJ_NOTAS_DEBITO_CREDITO ND
                WHERE ND.COD_ALUM = P_CODIGO_ESTUDIANTE
                AND TRUNC(ND.FECHA) BETWEEN (TRUNC(SYSDATE) - 3) AND TRUNC(SYSDATE)
                AND ND.SALDO >= 1;
            
                V_COD_PAGO NUMBER;
                V_CONTADOR NUMBER;
                V_C_FACTURA VARCHAR2(1000);
                V_TOTAL_PAGAR NUMBER;
                V_MENSAJE VARCHAR2(200);
                V_ERROR VARCHAR2(200);
                V_COD_ERROR VARCHAR2(200);
            BEGIN 
            FOR REG IN REGISTRO LOOP
                V_CONTADOR := 0;
                V_TOTAL_PAGAR := 0;
                V_C_FACTURA := '';
                FOR REG2 IN REGISTRO2(REG.COD_ESTUDIANTE) LOOP
                  V_CONTADOR := V_CONTADOR + 1;
                  V_C_FACTURA := V_C_FACTURA || REG2.TIPO || REG2.NUMERO || ';';
                  V_TOTAL_PAGAR := V_TOTAL_PAGAR + REG2.VALOR;
                END LOOP;
                V_C_FACTURA := SUBSTR(V_C_FACTURA, 1, LENGTH(V_C_FACTURA) - 1);
                Select S_PAGO_INTGERNET.nextval INTO V_COD_PAGO from dual;
                PKG_SERVICIOS_LINEA.P_INSERTA_PAGOS_INTERNET (sysdate, REG.COD_ESTUDIANTE, V_C_FACTURA, '071', V_TOTAL_PAGAR, V_COD_PAGO,'', REG.NOMBRE_ALUMNO,'','PML','INTERNET','','',V_MENSAJE,V_ERROR,V_COD_ERROR);
                
                INSERT INTO PROCESO_PAGO_REC(COD_PAGO_INTERNET, COD_ESTUDIANTE, TOKEN, CORREO, VALOR, FACTURAS, FECHA_PROCESO, PROCESADO)
                VALUES (V_COD_PAGO, REG.COD_ESTUDIANTE, REG.TOKEN, REG.EMAIL, V_TOTAL_PAGAR, V_C_FACTURA, SYSDATE, 'N');
            END LOOP;
            COMMIT;
    
            END;
            `;
      const data = await oracleDBAdapter.executeQuery(query, []);
      resolve(data);
    } catch (error) {
        reject(error)
    }
  });
}

function getDataEstudiantes_PorPagar() {
    return new Promise(async function (resolve, reject) {
        try {
            const query = `SELECT * FROM PROCESO_PAGO_REC WHERE TRUNC(FECHA_PROCESO) = TRUNC(SYSDATE) AND PROCESADO = 'N'`;
            const data = await oracleDBAdapter.executeQuery(query, []);
            resolve(data)
        } catch (error) {
            reject(error)
        }
    })
    
}

module.exports = {
  getDataEstudiantes_Facturas,
  getDataEstudiantes_PorPagar
};
