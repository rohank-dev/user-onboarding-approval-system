const sql = require('mssql');
require('dotenv').config();

// Azure SQL Database configuration
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  options: {
    encrypt: true, // Use encryption for Azure SQL
    trustServerCertificate: false // Required for Azure SQL
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

// Connection pool
let poolPromise;

const getPool = () => {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then(pool => {
        console.log('Connected to Azure SQL Database');
        return pool;
      })
      .catch(err => {
        console.error('Database connection failed:', err);
        poolPromise = null; // Reset on failure
        throw err;
      });
  }
  return poolPromise;
};

// Database operations helper
const db = {
  // Execute a query with parameters
  async query(queryString, params = {}) {
    try {
      const pool = await getPool();
      const request = pool.request();
      
      // Add parameters to request
      Object.keys(params).forEach(key => {
        request.input(key, params[key]);
      });
      
      const result = await request.query(queryString);
      return result;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  },

  // Execute a stored procedure
  async execute(procName, params = {}) {
    try {
      const pool = await getPool();
      const request = pool.request();
      
      // Add parameters to request
      Object.keys(params).forEach(key => {
        request.input(key, params[key]);
      });
      
      const result = await request.execute(procName);
      return result;
    } catch (error) {
      console.error('Database procedure error:', error);
      throw error;
    }
  },

  // Close connection pool
  async close() {
    if (poolPromise) {
      const pool = await poolPromise;
      await pool.close();
      poolPromise = null;
    }
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  await db.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await db.close();
  process.exit(0);
});

module.exports = { db, sql };