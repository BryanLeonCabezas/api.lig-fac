const {
  OracleDBAdapterSIAC,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracleDBAdapterSIAC = new OracleDBAdapterSIAC();
oracleDBAdapterSIAC.connect();
const oracledb = require("oracledb");

function setDataFacturas(
  q_fechaEmision,
  q_v_fecha_fin_corte,
  q_cod_tipo_identificacion,
  q_cod_identificacion,
  q_secuencial,
  q_estab,
  q_ptoEmi,
  q_numeroAutorizacion,
  q_ruc,
  q_v_periodo_pago,
  q_v_sub_unidad,
  q_v_es_taller,
  q_v_migrado,
  params
) {
  return new Promise(async function (resolve, reject) {
    const query = `
        DECLARE 
        V_CONTADOR NUMBER := 0;
        V_CONTADOR2 NUMBER := 0;
        V_BANDERA NUMBER;
        V_SECUENCIA NUMBER;
        fecha_factura DATE := TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY');
        fecha_fin_corte DATE := TO_DATE('${q_v_fecha_fin_corte}', 'DD/MM/YYYY'); --TO_DATE(TO_CHAR(TO_DATE('${q_v_fecha_fin_corte}', 'MM/DD/YYYY'), 'DD/MM/YYYY'),'DD/MM/YYYY');
      BEGIN
        V_SECUENCIA := s_factura_xml_pdf.NEXTVAL;
        BEGIN
          SELECT COUNT(*) INTO V_CONTADOR2 FROM (
            SELECT 1 FROM FACTURAS_PROFESOR
            WHERE  TIPO_ID = '${q_cod_tipo_identificacion}' AND COD_ID = '${q_cod_identificacion}' AND ((NUMERO_FACTURA = '${q_secuencial}' AND ESTABLECIMIENTO = '${q_estab}' AND PTO_VENTA = '${q_ptoEmi}') OR NUMERO_AUTORIZACION = '${q_numeroAutorizacion}')
            UNION -- hacerlo de ley en el else 
            SELECT 1 FROM FACTURAS_PROFESOR_ATRASADAS
            WHERE  TIPO_ID = '${q_cod_tipo_identificacion}' AND COD_ID = '${q_cod_identificacion}' AND ((NUMERO_FACTURA = '${q_secuencial}' AND ESTABLECIMIENTO = '${q_estab}' AND PTO_VENTA = '${q_ptoEmi}') OR NUMERO_AUTORIZACION = '${q_numeroAutorizacion}')
          );
        END;
        --IF TO_CHAR(fecha_factura, 'MM/YYYY') = TO_CHAR(SYSDATE, 'MM/YYYY') THEN
          -- Validar que la fecha_factura sea menor a la fecha fecha_fin_corte
          --IF fecha_factura <= fecha_fin_corte THEN
            IF '${q_cod_tipo_identificacion}' = 'P' THEN
              BEGIN
                SELECT COUNT(*) INTO V_CONTADOR FROM CNT_PROVEEDORES WHERE IDENTIFICACION = '${q_ruc}';
              END; 
              IF V_CONTADOR >= 1 THEN
                IF V_CONTADOR2 = 0 THEN
                  INSERT INTO FACTURAS_PROFESOR
                  (TIPO_ID,COD_ID,PERIODO_PAGO,SUB_UNIDAD,NUMERO_AUTORIZACION,FECHA_VENCIMIENTO,NUMERO_FACTURA,RUC,ESTABLECIMIENTO,PTO_VENTA,ES_TALLER,MIGRADO, ARCHIVO_XLM)
                  VALUES('${q_cod_tipo_identificacion}','${q_cod_identificacion}',${q_v_periodo_pago},'${q_v_sub_unidad}','${q_numeroAutorizacion}',TO_DATE(TO_CHAR(TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY'), 'MM-DD-YYYY'),'MM-DD-YYYY'),'${q_secuencial}','${q_ruc}','${q_estab}','${q_ptoEmi}','${q_v_es_taller}','${q_v_migrado}', V_SECUENCIA);
                ELSE
                  V_BANDERA := 2;--ESTA DATOS DE FACTURACION YA SE ENCUENTRAN REGISTRADOS EN EL SISTEMA
                END IF;
              ELSE
                V_BANDERA := 1;
              END IF;
            ELSE
              IF V_CONTADOR2 = 0 THEN
                INSERT INTO FACTURAS_PROFESOR
                (TIPO_ID,COD_ID,PERIODO_PAGO,SUB_UNIDAD,NUMERO_AUTORIZACION,FECHA_VENCIMIENTO,NUMERO_FACTURA,RUC,ESTABLECIMIENTO,PTO_VENTA,ES_TALLER,MIGRADO, ARCHIVO_XLM)
                VALUES('${q_cod_tipo_identificacion}','${q_cod_identificacion}',${q_v_periodo_pago},'${q_v_sub_unidad}','${q_numeroAutorizacion}',TO_DATE(TO_CHAR(TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY'), 'MM-DD-YYYY'),'MM-DD-YYYY'),'${q_secuencial}','${q_ruc}','${q_estab}','${q_ptoEmi}','${q_v_es_taller}','${q_v_migrado}', V_SECUENCIA);
              ELSE
                V_BANDERA := 2;--ESTA DATOS DE FACTURACION YA SE ENCUENTRAN REGISTRADOS EN EL SISTEMA
              END IF;
            END IF;
          --ELSE
            --V_BANDERA := 3; --La fecha_factura es del mes y año actual no esta dentro del rango del cierre del periodo de pago.
          --END IF;
        --ELSE
          --V_BANDERA := 4; --La fecha_factura no es del mes y año actual.
        --END IF;
        :bandera_mensaje := V_BANDERA;
        :secuencia_archivo := V_SECUENCIA;
        COMMIT;
      END;
        `;
    const data = await oracleDBAdapterSIAC.executeQueryOutBinds(query, params);
    resolve({
      bandera_mensaje: data.bandera_mensaje,
      secuencia_archivo: data.secuencia_archivo,
    });
  });
}

const setDataFacturasAtrasadas = (
  q_fechaEmision,
  q_v_fecha_fin_corte,
  q_cod_tipo_identificacion,
  q_cod_identificacion,
  q_secuencial,
  q_estab,
  q_ptoEmi,
  q_numeroAutorizacion,
  q_ruc,
  q_v_periodo_pago,
  q_v_sub_unidad,
  q_v_es_taller,
  q_v_migrado,
  q_v_periodo_pago_original,
  params
) => {
  return new Promise(async function (resolve, reject) {
    const query = `
    DECLARE 
      V_CONTADOR NUMBER := 0;
      V_CONTADOR2 NUMBER := 0;
      V_BANDERA NUMBER;
      V_SECUENCIA NUMBER;
      fecha_factura DATE := TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY');
      fecha_fin_corte DATE := TO_DATE(TO_CHAR(TO_DATE('${q_v_fecha_fin_corte}', 'MM/DD/YYYY'), 'DD/MM/YYYY'),'DD/MM/YYYY');
    BEGIN
      V_SECUENCIA := s_factura_xml_pdf.NEXTVAL;
      BEGIN
        SELECT COUNT(*) INTO V_CONTADOR2 FROM (
          SELECT 1 FROM FACTURAS_PROFESOR
          WHERE  TIPO_ID = '${q_cod_tipo_identificacion}' AND COD_ID = '${q_cod_identificacion}' AND ((NUMERO_FACTURA = '${q_secuencial}' AND ESTABLECIMIENTO = '${q_estab}' AND PTO_VENTA = '${q_ptoEmi}' AND ARCHIVO_XLM IS NOT NULL) OR NUMERO_AUTORIZACION = '${q_numeroAutorizacion}')
          UNION -- hacerlo de ley en el else 
          SELECT 1 FROM FACTURAS_PROFESOR_ATRASADAS
          WHERE  TIPO_ID = '${q_cod_tipo_identificacion}' AND COD_ID = '${q_cod_identificacion}' AND ((NUMERO_FACTURA = '${q_secuencial}' AND ESTABLECIMIENTO = '${q_estab}' AND PTO_VENTA = '${q_ptoEmi}' AND ARCHIVO_XML IS NOT NULL) OR NUMERO_AUTORIZACION = '${q_numeroAutorizacion}')
        );
      END;
      --IF TO_CHAR(fecha_factura, 'MM/YYYY') = TO_CHAR(SYSDATE, 'MM/YYYY') THEN
        -- Validar que la fecha_factura sea menor a la fecha fecha_fin_corte
        --IF fecha_factura <= fecha_fin_corte THEN
          IF '${q_cod_tipo_identificacion}' = 'P' THEN
            BEGIN
              SELECT COUNT(*) INTO V_CONTADOR FROM CNT_PROVEEDORES WHERE IDENTIFICACION = '${q_ruc}';
            END; 
            IF V_CONTADOR >= 1 THEN
              IF V_CONTADOR2 = 0 THEN
                INSERT INTO FACTURAS_PROFESOR_ATRASADAS
                (TIPO_ID,COD_ID,PERIODO_PAGO,SUB_UNIDAD,NUMERO_AUTORIZACION,FECHA_VENCIMIENTO,NUMERO_FACTURA,RUC,PERIODO_PAGO_ORIGINAL,ESTABLECIMIENTO,PTO_VENTA,ES_TALLER,MIGRADO, ARCHIVO_XML)
                VALUES('${q_cod_tipo_identificacion}','${q_cod_identificacion}',${q_v_periodo_pago},'${q_v_sub_unidad}','${q_numeroAutorizacion}',TO_DATE(TO_CHAR(TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY'), 'MM-DD-YYYY'),'MM-DD-YYYY'),'${q_secuencial}','${q_ruc}',${q_v_periodo_pago_original},'${q_estab}','${q_ptoEmi}','${q_v_es_taller}','${q_v_migrado}', V_SECUENCIA);
              ELSE
                V_BANDERA := 2;--ESTA DATOS DE FACTURACION YA SE ENCUENTRAN REGISTRADOS EN EL SISTEMA
              END IF;
            ELSE
              V_BANDERA := 1;
            END IF;
          ELSE
            IF V_CONTADOR2 = 0 THEN
              INSERT INTO FACTURAS_PROFESOR_ATRASADAS
              (TIPO_ID,COD_ID,PERIODO_PAGO,SUB_UNIDAD,NUMERO_AUTORIZACION,FECHA_VENCIMIENTO,NUMERO_FACTURA,RUC,PERIODO_PAGO_ORIGINAL,ESTABLECIMIENTO,PTO_VENTA,ES_TALLER,MIGRADO, ARCHIVO_XML)
              VALUES('${q_cod_tipo_identificacion}','${q_cod_identificacion}',${q_v_periodo_pago},'${q_v_sub_unidad}','${q_numeroAutorizacion}',TO_DATE(TO_CHAR(TO_DATE('${q_fechaEmision}', 'DD/MM/YYYY'), 'MM-DD-YYYY'),'MM-DD-YYYY'),'${q_secuencial}','${q_ruc}',${q_v_periodo_pago_original},'${q_estab}','${q_ptoEmi}','${q_v_es_taller}','${q_v_migrado}', V_SECUENCIA);
            ELSE
              V_BANDERA := 2;--ESTA DATOS DE FACTURACION YA SE ENCUENTRAN REGISTRADOS EN EL SISTEMA
            END IF;
          END IF;
        --ELSE
        --  V_BANDERA := 3; --La fecha_factura es del mes y año actual no esta dentro del rango del cierre del periodo de pago.
        --END IF;
      --ELSE
        --V_BANDERA := 4; --La fecha_factura no es del mes y año actual.
      --END IF;
      :bandera_mensaje := V_BANDERA;
      :secuencia_archivo := V_SECUENCIA;
      COMMIT;
    END;`;
    const data = await oracleDBAdapterSIAC.executeQueryOutBinds(query, params);
    resolve({
      bandera_mensaje: data.bandera_mensaje,
      secuencia_archivo: data.secuencia_archivo,
    });
  });
};

function actualizaRegistroFactura(
  claveAccesoAnt,
  claveAccesoN,
  cod_archivo,
  numFactura,
  fechaEmision
) {
  return new Promise(async function (resolve, reject) {
    const query = `
    DECLARE
      V_COUNT_FP NUMBER;
      V_COUNT_FPA NUMBER;
    BEGIN
            SELECT COUNT(*) INTO V_COUNT_FP
            FROM FACTURAS_PROFESOR FP
            WHERE FP.ARCHIVO_XLM = '${cod_archivo}'
            AND FP.NUMERO_AUTORIZACION = '${claveAccesoAnt}';

            SELECT COUNT(*) INTO V_COUNT_FPA
            FROM FACTURAS_PROFESOR_ATRASADAS FPA
            WHERE FPA.ARCHIVO_XML = '${cod_archivo}'
            AND FPA.NUMERO_AUTORIZACION = '${claveAccesoAnt}';

        IF V_COUNT_FP >= 1 THEN
            UPDATE FACTURAS_PROFESOR
            SET NUMERO_AUTORIZACION = '${claveAccesoN}',
                NUMERO_FACTURA = '${numFactura}',
                FECHA_VENCIMIENTO = TO_DATE('${fechaEmision}', 'DD-MM-YYYY')
            WHERE ARCHIVO_XLM = '${cod_archivo}'
            AND NUMERO_AUTORIZACION = '${claveAccesoAnt}';
        ELSIF V_COUNT_FPA >= 1 THEN
            UPDATE FACTURAS_PROFESOR_ATRASADAS
            SET NUMERO_AUTORIZACION = '${claveAccesoN}',
                  NUMERO_FACTURA = '${numFactura}',
                  FECHA_VENCIMIENTO = TO_DATE('${fechaEmision}', 'DD-MM-YYYY')
            WHERE ARCHIVO_XML = '${cod_archivo}'
            AND NUMERO_AUTORIZACION = '${claveAccesoAnt}';
        END IF; 
        COMMIT;
    END;`;
    console.log(query);
    const data = await oracleDBAdapterSIAC.executeQuery(query, []);
    resolve(data);
  });
}

module.exports = {
  setDataFacturas,
  setDataFacturasAtrasadas,
  actualizaRegistroFactura,
};
