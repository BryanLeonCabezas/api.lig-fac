const { OracleDBAdapterSIAC } = require("../../adapters/Oracle/oracleDBAdapter");

const oracleDBAdapter = new OracleDBAdapterSIAC();
oracleDBAdapter.connect();

const getFotosPersona_Profesor = (id_persona) => {
  return new Promise(async function (resolve, reject) {
    try {
      const query = `
        SELECT FOTO
        FROM FOTO_PERSONA
        WHERE PNA_COD_IDENTIFICACION = '${id_persona}'
      `;
      const data = await oracleDBAdapter.executeQuery(query, []);
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
};

const getFotosPersona_estudiantes = (id_estudiante) => {
    
}

module.exports = {
  getFotosPersona_Profesor,
};
