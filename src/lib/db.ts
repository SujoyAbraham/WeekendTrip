import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;

export function getPool(): mysql.Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.TIDB_HOST,
      port: Number(process.env.TIDB_PORT) || 4000,
      user: process.env.TIDB_USER,
      password: process.env.TIDB_PASSWORD,
      database: process.env.TIDB_DATABASE || 'weekendtrip',
      ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      connectionLimit: 1,
      maxIdle: 1,
      enableKeepAlive: true,
    });
  }
  return pool;
}

export async function query<T = unknown>(sql: string, params?: mysql.QueryValues): Promise<T[]> {
  const p = getPool();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rows] = await p.execute(sql, params as any);
  return rows as T[];
}

export async function queryOne<T = unknown>(sql: string, params?: mysql.QueryValues): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}
