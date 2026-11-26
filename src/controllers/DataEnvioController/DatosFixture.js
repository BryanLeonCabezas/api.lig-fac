import fs from "node:fs";
import { getFormattedDate } from "../../controllers/MensajesFechasLogController/MensajeFechasLog";

const {
    OracleDBAdapterLigaProKids_user,
  } = require("../../adapters/Oracle/oracleDBAdapter");
const oracledb = require("oracledb");
const axios = require("axios");
const OracleDBAdapterLigaProKids_user_ = new   OracleDBAdapterLigaProKids_user();
OracleDBAdapterLigaProKids_user_.connect();


const postEnviarJson_InfoFixture = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        const { jornada } = req.body;

        if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        }

        console.log(`[${formattedDate}] Comienza el envío de datos del FIXTURE en formato JSON para la jornada: ${jornada}`);

        const query = `
            SELECT * FROM (
                SELECT 
                    PA.COD_ESTADIO,
                    --PA.FECHA AS FECHA_1,
                    TO_CHAR(PA.FECHA,'DD/MM/YYYY') AS FECHA,
                    (SELECT ES.ESTADO FROM ESTADIOS ES WHERE ES.COD_ESTADIO = PA.COD_ESTADIO) AS ESTADO_CANCHA,
                    (SELECT ES.NOMBRE_CORTO FROM ESTADIOS ES WHERE ES.COD_ESTADIO = PA.COD_ESTADIO) AS NOMBRE_CANCHA,
                    (SELECT CL.DESCRIPCION FROM CLUBES CL, CATEGORIA_CLUB CB WHERE CL.COD_CLUB = CB.COD_CLUB AND CB.COD_CAT_CLUB = PA.COD_CAT_CLUB) AS NOMBRE_CLUB1,
                    (SELECT CL.DESCRIPCION FROM CLUBES CL, CATEGORIA_CLUB CB WHERE CL.COD_CLUB = CB.COD_CLUB AND CB.COD_CAT_CLUB = PA.COD_CAT_CLUB2) AS NOMBRE_CLUB2,
                    (SELECT ES.NOMBRE_LARGO FROM ESTADIOS ES WHERE PA.COD_ESTADIO = ES.COD_ESTADIO) AS LUGAR,
                    CA.DESCRIPCION AS CATEGORIA,
                    CA.CATEGORIA_COLOR,
                    DECODE(CA.GENERO,'M','FEMENINO','H','MASCULINO') AS GENERO,
                    PA.HORA_PARTIDO,
                    TRIM((TO_CHAR(TO_DATE(PA.FECHA),'DAY','nls_date_language=spanish'))) AS DIA_SEMANA,
                    (TO_CHAR(TO_DATE(PA.FECHA),'dd')||' de '||TRIM(TO_CHAR(TO_DATE(PA.FECHA),'month','nls_date_language=spanish'))) AS DIA_MES
                FROM PARTIDOS PA, JORNADAS JO,CATEGORIAS CA
                WHERE PA.COD_JORNADA = JO.COD_JORNADA
                AND JO.COD_CATEGORIA = CA.COD_CATEGORIA
                AND UPPER(JO.DESCRIPCION) = :jornada  --'JORNADA 1' -- UPPER($P{CodJornada})
                AND CA.COD_CAMPEONATO = 7
                ORDER BY FECHA ASC, HORA_PARTIDO ASC,PA.COD_ESTADIO asc
            ) 
            WHERE ESTADO_CANCHA = 'A'
            order by FECHA,COD_ESTADIO,HORA_PARTIDO asc
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            [`JORNADA ${jornada}`]
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para la Jornada ${jornada}` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR FIXTURE] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};


const postEnviarJson_InfoTabla_Resultados = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        const { jornada } = req.body;

        if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        }

        console.log(`[${formattedDate}] Comienza el envío de datos de la TABLA DE RESULTADOS en formato JSON para la jornada: ${jornada}`);

        const query = `
            SELECT * FROM (SELECT
                (SELECT ES.ESTADO FROM ESTADIOS ES WHERE ES.COD_ESTADIO = PA.COD_ESTADIO) AS ESTADO_CANCHA, 
                TO_CHAR(PA.FECHA,'DD/MM/YYYY') AS FECHA,
                TRIM(TO_CHAR(TO_DATE(PA.FECHA),'DAY','nls_date_language=spanish')) AS DIA_SEMANA,
                (TO_CHAR(TO_DATE(PA.FECHA),'dd')||' de '||TO_CHAR(TO_DATE(PA.FECHA),'Month','nls_date_language=spanish')) AS DIA_MES,
                CA.DESCRIPCION AS CATEGORIA,
                CA.CATEGORIA_COLOR,
                DECODE(CA.GENERO,'M','FEMENINO','H','MASCULINO') AS GENERO,
                (SELECT CL.DESCRIPCION FROM CLUBES CL, CATEGORIA_CLUB CB WHERE CL.COD_CLUB = CB.COD_CLUB AND CB.COD_CAT_CLUB = PA.COD_CAT_CLUB) AS NOMBRE_CLUB1,
                (SELECT CL.DESCRIPCION FROM CLUBES CL, CATEGORIA_CLUB CB WHERE CL.COD_CLUB = CB.COD_CLUB AND CB.COD_CAT_CLUB = PA.COD_CAT_CLUB2) AS NOMBRE_CLUB2,
                CASE 
                        WHEN PKG_DETALLE_PARTIDOS.F_NO_PRESENTO(PA.COD_PARTIDO, PA.COD_CAT_CLUB) = 1 THEN '-'
                        ELSE TO_CHAR(PA.MARCADOR_CLUB1)
                    END AS MARCADOR_CLUB1,
                    CASE 
                        WHEN PKG_DETALLE_PARTIDOS.F_NO_PRESENTO(PA.COD_PARTIDO, PA.COD_CAT_CLUB2) = 1 THEN '-'
                        ELSE TO_CHAR(PA.MARCADOR_CLUB2)
                    END AS MARCADOR_CLUB2,
                (SELECT DESCRIPCION FROM GRUPO G WHERE G.COD_GRUPO = JO.COD_GRUPO) AS DESC_GRUPO,
                TO_CHAR(SYSDATE,'DD/MM/YYYY') AS FECHA_ACTUAL
                FROM PARTIDOS PA, JORNADAS JO, CATEGORIAS CA
                WHERE 1=1
                AND PA.COD_JORNADA = JO.COD_JORNADA
                AND JO.COD_CATEGORIA = CA.COD_CATEGORIA
                AND PA.ESTADO IN ('T','M')
                AND UPPER(JO.DESCRIPCION) = :jornada
                AND CA.COD_CAMPEONATO = 7
                ORDER BY TO_NUMBER(CATEGORIA) ASC, NOMBRE_CLUB1 ASC,PA.FECHA ASC)
                WHERE ESTADO_CANCHA = 'A'
                ORDER BY FECHA ASC,TO_NUMBER(CATEGORIA) ASC, DESC_GRUPO ASC, NOMBRE_CLUB1 ASC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            [`JORNADA ${jornada}`]
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para la Jornada ${jornada}` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR TABLA DE RESULTADOS] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};



const postEnviarJson_InfoTabla_Posiciones = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        /* const { jornada } = req.body; */

       /*  if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        } */

        console.log(`[${formattedDate}] Comienza el envío de datos de TABLA DE POSICIONES en formato JSON`);

        const query = `
            SELECT CAT.DESCRIPCION AS CATEGORIA,
                CAT.CATEGORIA_COLOR,
                DECODE(CAT.GENERO,'M','FEMENINO','H','MASCULINO') AS GENERO,
                G.COD_GRUPO AS COD_GRUPO,
                G.DESCRIPCION AS DESC_GRUPO,
                TO_NUMBER(SUBSTR(G.DESCRIPCION,7)) AS NUMERO_GRUPO,
                PKG_EQUIPOS_KIDS.F_NOMBRE_EQUIPO(GE.COD_CAT_CLUB) AS EQUIPO,
                PKG_DETALLE_PARTIDOS.F_PARTIDOS_JUGADOS(GE.COD_CAT_CLUB) AS PJ,
                PKG_DETALLE_PARTIDOS.F_PARTIDOS_GANADOS(GE.COD_CAT_CLUB) AS PG,
                PKG_DETALLE_PARTIDOS.F_PARTIDOS_EMPATADOS(GE.COD_CAT_CLUB) AS PE,
                PKG_DETALLE_PARTIDOS.F_PARTIDOS_PERDIDOS(GE.COD_CAT_CLUB) AS PP,
                PKG_DETALLE_PARTIDOS.F_GOLES_AFAVOR(GE.COD_CAT_CLUB) AS GF,
                PKG_DETALLE_PARTIDOS.F_GOLES_ENCONTRA(GE.COD_CAT_CLUB) AS GC,
                PKG_DETALLE_PARTIDOS.F_GOLES_DIFERENCIA(GE.COD_CAT_CLUB) AS DG,
                PKG_DETALLE_PARTIDOS.F_PUNTOS_TABLA(GE.COD_CAT_CLUB) AS Pts,
                ROUND(PKG_DETALLE_PARTIDOS.F_PORCENTAJE_TABLA(GE.COD_CAT_CLUB),0)||'%' AS Porcentaje,
                CASE WHEN (SELECT COUNT(1) 
                FROM EVENTOS EV, CATEGORIA_CLUB CC, CLUBES CL,CATEGORIAS CA
                WHERE 1=1
                AND EV.COD_EQUIPO = CC.COD_CAT_CLUB
                AND CC.COD_CLUB = CL.COD_CLUB
                AND CC.COD_CATEGORIA = CA.COD_CATEGORIA
                AND EV.COD_TIPEVENTO = 9
                AND CA.COD_CAMPEONATO = 7
                AND CC.COD_CAT_CLUB = GE.COD_CAT_CLUB
                HAVING COUNT(EV.COD_EQUIPO) >= 2) > 0 THEN 'SI' 
                WHEN
                (SELECT COUNT(*) FROM EVENTO_COMITE EV WHERE EV.COD_EQUIPO = GE.COD_CAT_CLUB AND EV.COD_TIPEVENTO IN (12,14,15) ) > 0 THEN 'SI' 
                ELSE 'NO' END AS EQUIPO_ELIMINADO,
                TO_CHAR(SYSDATE,'DD/MM/YYYY') AS FECHA_ACTUAL
            FROM CATEGORIAS CAT,GRUPO G,GRUPO_EQUIPO GE
            WHERE 1 = 1
            AND CAT.COD_CATEGORIA = G.CATEGORIA
            AND G.COD_GRUPO = GE.COD_GRUPO
            AND CAT.COD_CAMPEONATO = 7
            ORDER BY TO_NUMBER(CAT.DESCRIPCION) ASC,CAT.GENERO ASC,G.COD_GRUPO, PKG_DETALLE_PARTIDOS.F_PUNTOS_TABLA(GE.COD_CAT_CLUB) DESC,PKG_DETALLE_PARTIDOS.F_GOLES_DIFERENCIA(GE.COD_CAT_CLUB)  DESC,PKG_DETALLE_PARTIDOS.F_GOLES_AFAVOR(GE.COD_CAT_CLUB) DESC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            {}
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para la tabla de posiciones` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR TABLA DE POSICIONES] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};



const postEnviarJson_InfoTabla_Goleadores = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        const { jornada } = req.body;

        if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        }

        console.log(`[${formattedDate}] Comienza el envío de datos de TABLA DE GOLEADORES en formato JSON`);

        const query = `
            SELECT * FROM (
                SELECT DISTINCT
                    TO_NUMBER(CAT.DESCRIPCION) AS NUM_CATEGORIA,
                    DECODE(CAT.GENERO,'M','FEMENINO','H','MASCULINO') AS GENERO,
                    CAT.CATEGORIA_COLOR,
                    NVL(PKG_DETALLE_PARTIDOS.F_EQUIPO_GOLEADOR(CAT.COD_CATEGORIA,J.DESCRIPCION),'SIN DATOS') AS EQUIPO,
                    NVL(PKG_DETALLE_PARTIDOS.F_NOMBRE_GOLEADOR_JORNADA(CAT.COD_CATEGORIA,J.DESCRIPCION),'SIN DATOS') AS JUGADOR,
                    NVL(PKG_DETALLE_PARTIDOS.F_GOLES_JUGADOR_JORNADA(CAT.COD_CATEGORIA,J.DESCRIPCION),0) AS GOLES,
                    J.DESCRIPCION AS JORNADA
                FROM CATEGORIAS CAT,JORNADAS J
                WHERE J.COD_CATEGORIA = CAT.COD_CATEGORIA
                AND CAT.COD_CAMPEONATO = 7
                AND UPPER(J.DESCRIPCION) = :jornada
                ORDER BY J.DESCRIPCION ASC --CAT.DESCRIPCION||DECODE(CAT.GENERO,'H','','M','F','')ASC
            ) 
            ORDER BY TO_NUMBER(SUBSTR(JORNADA,9)),NUM_CATEGORIA ASC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            [`JORNADA ${jornada}`]
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para la tabla de goleadores para la jornada ${jornada}` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR TABLA DE GOLEADORES] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};


const postEnviarJson_InfoTabla_Amonestaciones = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        /* const { jornada } = req.body; */

       /*  if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        } */

        console.log(`[${formattedDate}] Comienza el envío de datos de TABLA DE AMONESTACIONES en formato JSON`);

        const query = `
            SELECT * FROM (
                SELECT J.NOMBRES||' '||J.APELLIDO_PATERNO||' '||J.APELLIDO_MATERNO AS NOMBRE,CL.DESCRIPCION EQUIPO,COUNT(EV.COD_TIPEVENTO) CANTIDAD_TARJETAS,EV.COD_TIPEVENTO,TEV.DESCRIPCION TIPO_TARJETA,CAT.DESCRIPCION CATEGORIA,
                DECODE(CAT.GENERO,'M','FEMENINO','H','MASCULINO') AS GENERO,CAT.CATEGORIA_COLOR
                FROM EVENTOS EV,TIPOS_EVENTO TEV ,JUGADOR_PARTIDO JP ,JUGADORES J,CLUBES CL,CATEGORIA_CLUB CAT_CLUB,CATEGORIAS CAT
                WHERE 1 = 1
                AND EV.COD_TIPEVENTO = TEV.COD_TIPEVENTO
                AND EV.COD_JUGPARTIDO = JP.COD_JUGPARTIDO
                AND JP.CODIGO = J.CODIGO
                AND J.COD_CLUB = CL.COD_CLUB
                AND J.COD_CAT_CLUB = CAT_CLUB.COD_CAT_CLUB
                AND CAT_CLUB.COD_CATEGORIA = CAT.COD_CATEGORIA
                AND CAT.COD_CAMPEONATO = 7
                and EV.COD_TIPEVENTO not in (3,2,9,10)  
                GROUP BY (EV.COD_TIPEVENTO,J.NOMBRES||' '||J.APELLIDO_PATERNO||' '||J.APELLIDO_MATERNO,CL.DESCRIPCION,CAT.DESCRIPCION,TEV.DESCRIPCION,CAT.GENERO,CAT.CATEGORIA_COLOR))
            ORDER BY TO_NUMBER(CATEGORIA) ASC, CANTIDAD_TARJETAS DESC, COD_TIPEVENTO ASC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            {}
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para la tabla de amonestaciones` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR TABLA DE AMONESTACIONES] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};


const postEnviarJson_Fases = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        /* const { jornada } = req.body; */

       /*  if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        } */

        console.log(`[${formattedDate}] Comienza el envío de datos de FASES (ETAPAS DE CAMPEONATO) en formato JSON`);

        const query = `
            SELECT COD_ETAPA, DESCRIPCION 
            FROM ETAPAS_CAMPEONATO
            WHERE COD_CAMPEONATO = 7
            ORDER BY COD_ETAPA ASC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            {}
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para las FASES (ETAPAS DE CAMPEONATO)` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR FASES (ETAPAS DE CAMPEONATO)] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};


const postEnviarJson_Jornadas = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        /* const { jornada } = req.body; */

       /*  if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        } */

        console.log(`[${formattedDate}] Comienza el envío de datos de JORNADAS en formato JSON`);

        const query = `
            SELECT DISTINCT TO_NUMBER(SUBSTR(J.DESCRIPCION,9)) AS COD_JORNADA,J.DESCRIPCION 
            FROM CATEGORIAS CAT,JORNADAS J
            WHERE J.COD_CATEGORIA = CAT.COD_CATEGORIA
            AND CAT.COD_CAMPEONATO = 7
            ORDER BY TO_NUMBER(SUBSTR(J.DESCRIPCION,9)) ASC
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            {}
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para las JORNADAS` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR JORNADAS] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};



const postEnviarJson_Goleadores_Categoria = async (req, res) => {
    try {
        const formattedDate = getFormattedDate();
        /* const { jornada } = req.body; */

       /*  if (!jornada || isNaN(jornada)) {
            return res.status(400).json({ error: 'El parámetro jornada es obligatorio y debe ser numérico' });
        } */

        console.log(`[${formattedDate}] Comienza el envío de datos de Goleadores por Categoria en formato JSON`);

        const query = `
            SELECT 
                CATEGORIA,
                GENERO,
                NOMBRE_JUGADOR,
                NUMERO_CAMISETA,
                GOLES_ANOTADOS,
                EQUIPO
            FROM (
                SELECT 
                    CATEGORIA,
                    GENERO,
                    NOMBRE_JUGADOR,
                    NUMERO_CAMISETA,
                    GOLES_ANOTADOS,
                    EQUIPO,
                    ROW_NUMBER() OVER (PARTITION BY CATEGORIA, GENERO ORDER BY GOLES_ANOTADOS DESC) AS RANKING
                FROM VW_GOLEADORES_TORNEO
            )
            WHERE RANKING = 1
        `;

        const result = await OracleDBAdapterLigaProKids_user_.executeQuery(
            query,
            {}
        );
        
        // SI NO SE ENCONTRARON DATOS CON ESA NUMERO DE JORNADA
        if (result.length === 0) {
            return res.json({ message: `No se encontraron datos para Goleadores por Categoria` });
        }
        //console.log(result);
        //res.json(result.rows);
        res.json(result);

    } catch (err) {
        console.error(`[ERROR Goleadores por Categoria] ${err.message}`);
        res.status(500).json({ error: 'Error interno del servidor', detalle: err.message });
    }
};

module.exports = {
    postEnviarJson_InfoFixture,
    postEnviarJson_InfoTabla_Resultados,
    postEnviarJson_InfoTabla_Posiciones,
    postEnviarJson_InfoTabla_Goleadores,
    postEnviarJson_InfoTabla_Amonestaciones,
    postEnviarJson_Fases,
    postEnviarJson_Jornadas,
    postEnviarJson_Goleadores_Categoria
};