import mysql from 'mysql2/promise';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const defaultConfig: DatabaseConfig = {
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: 'Disha271003',
  database: 'cc_dw'
};

let pool: mysql.Pool | null = null;

export function createDatabaseConnection(): mysql.Pool {
  if (pool) return pool;

  pool = mysql.createPool({
    ...defaultConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 60000  // ✅ use connectTimeout instead of acquireTimeout
  });

  return pool;
}

export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const connection = await getDatabasePool().getConnection();
    await connection.ping();
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

export function getDatabasePool(): mysql.Pool {
  if (!pool) {
    pool = createDatabaseConnection();
  }
  return pool;
}
