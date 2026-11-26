const {
  OracleDBAdapterSIAC,
} = require("../../adapters/Oracle/oracleDBAdapter");

const oracleDBAdapterSIAC_ = new OracleDBAdapterSIAC();
oracleDBAdapterSIAC_.connect();

function getRucUEES() {
  return new Promise(async function (resolve, reject) {
    const query = `
      SELECT RUC FROM CNT_COMPANIAS
      WHERE ID_CIA = 1
      `;
    const data = await oracleDBAdapterSIAC_.executeQuery(query, []);
    resolve(data);
  });
}

module.exports = {
    getRucUEES,
};
