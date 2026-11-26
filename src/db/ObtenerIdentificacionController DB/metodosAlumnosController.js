const {
    OracleDBAdapterSIAC,
  } = require("../../adapters/Oracle/oracleDBAdapter");
  
  const oracledb = require("oracledb");
  
  const oracleDBAdapterSIAC_ = new OracleDBAdapterSIAC();
  oracleDBAdapterSIAC_.connect();

function getIdentificacionAlumno(cod_alumno) {
    return new Promise(async function (resolve, reject) {
        const query = `
            SELECT AL.PNA_COD_IDENTIFICACION
            FROM ALUMNO AL
            WHERE AL.PNA_COD_ALUMNO = '${cod_alumno}'
              `;
        const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
        resolve(data);
      });
}

module.exports = {
    getIdentificacionAlumno
}