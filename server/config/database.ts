import mysql from 'mysql2/promise';

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const baseConfig = {
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'Disha271003',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 60000
};

let pools: Record<string, mysql.Pool> = {};

export function getDatabasePool(database: string = 'cc_dw'): mysql.Pool {
  if (!pools[database]) {
    pools[database] = mysql.createPool({
      ...baseConfig,
      database
    });
  }
  return pools[database];
}

export async function queryDatabase(database: string, query: string, params?: any[]): Promise<any[]> {
  try {
    const pool = getDatabasePool(database);
    const [rows] = await pool.execute(query, params || []);
    return rows as any[];
  } catch (error) {
    throw error;
  }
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
