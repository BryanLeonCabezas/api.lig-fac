const oracledb = require("oracledb");
const {
  coneccion_apex_lgkids,
  conexion_user_lgkids,
  conexion_user_bscdesa52,
  conexion_user_controlEC,
  conexion_apex_medios,
  conexion_user_medios
} = require("../../../config/dbconfig");
oracledb.initOracleClient({ libDir: "C:\\oracle_client\\instantclient_21_10" });

class OracleDBAdapterLigaProKids {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(coneccion_apex_lgkids);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Ligaprokids connection:', err);
        }
      }
    }
  }
}

class OracleDBAdapterLigaProKids_user {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(conexion_user_lgkids);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Medios connection:', err);
        }
      }
    }
  }

  async executeQueryOutBinds(sql, objRetorno) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, objRetorno);
      return result.outBinds;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Medios connection:', err);
        }
      }
    }
  }
}


class OracleDBAdapter_Bscdesa52 {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(conexion_user_bscdesa52);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Bscdesa52 connection:', err);
        }
      }
    }
  }

  async executeQueryOutBinds(sql, objRetorno) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, objRetorno);
      return result.outBinds;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Bscdesa52 connection:', err);
        }
      }
    }
  }
}

class OracleDBAdapter_ControlEC {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(conexion_user_controlEC);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing ControlEC connection:', err);
        }
      }
    }
  }

  async executeQueryOutBinds(sql, objRetorno) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, objRetorno);
      return result.outBinds;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Bscdesa52 connection:', err);
        }
      }
    }
  }
}

class OracleDBAdapter_Apex_Medios {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(conexion_apex_medios);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing APEX MEDIOS connection:', err);
        }
      }
    }
  }

  async executeQueryOutBinds(sql, objRetorno) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, objRetorno);
      return result.outBinds;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing APEX MEDIOS connection:', err);
        }
      }
    }
  }
}


class OracleDBAdapter_User_Medios {
  constructor() {
    this.pool = null;
  }

  async connect() {
    this.pool = await oracledb.createPool(conexion_user_medios);
  }

  async executeQuery(sql, params) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, params, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      return result.rows;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Oci Medios connection:', err);
        }
      }
    }
  }

  async executeQueryOutBinds(sql, objRetorno) {
    let connection;
    try {
      connection = await this.pool.getConnection();
      const result = await connection.execute(sql, objRetorno);
      return result.outBinds;
    } finally {
      if (connection) {
        try {
          await connection.close();
        } catch (err) {
          console.error('Error closing Oci Medios connection:', err);
        }
      }
    }
  }
}

module.exports = { 
  OracleDBAdapterLigaProKids, 
  OracleDBAdapterLigaProKids_user, 
  OracleDBAdapter_Bscdesa52, 
  OracleDBAdapter_ControlEC, 
  OracleDBAdapter_Apex_Medios,
  OracleDBAdapter_User_Medios
};
