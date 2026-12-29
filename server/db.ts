import mysql from 'mysql2/promise';
import type { Pool, PoolConnection, ResultSetHeader } from 'mysql2/promise';
import { config } from './config.ts';

const schema = [
  `users (id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(40) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL,
    must_change TINYINT NOT NULL DEFAULT 0)`,
  `sessions (token_hash CHAR(64) PRIMARY KEY, user_id INT NOT NULL, expires_at BIGINT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`,
  `settings (name VARCHAR(30) PRIMARY KEY, value VARCHAR(300) NOT NULL)`,
  `products (id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(20) NOT NULL UNIQUE, kind VARCHAR(10) NOT NULL, series VARCHAR(30) NOT NULL,
    name VARCHAR(120) NOT NULL, price DECIMAL(12,2) NOT NULL, stock INT NOT NULL DEFAULT 0, warranty SMALLINT NOT NULL DEFAULT 0,
    summary VARCHAR(500) NOT NULL DEFAULT '', specs VARCHAR(1500) NOT NULL DEFAULT '', published TINYINT NOT NULL DEFAULT 1)`,
  `product_images (id INT AUTO_INCREMENT PRIMARY KEY, product_id INT NOT NULL, file VARCHAR(80) NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE)`,
  `orders (id INT AUTO_INCREMENT PRIMARY KEY, code CHAR(8) NOT NULL UNIQUE, name VARCHAR(100) NOT NULL, phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NOT NULL DEFAULT '', address VARCHAR(300) NOT NULL, note VARCHAR(500) NOT NULL DEFAULT '',
    status VARCHAR(10) NOT NULL DEFAULT 'new', courier VARCHAR(100) NOT NULL DEFAULT '', delivery_fee DECIMAL(12,2) NOT NULL,
    total DECIMAL(12,2) NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (status))`,
  `order_items (order_id INT NOT NULL, product_id INT NOT NULL, qty INT NOT NULL, price DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (order_id, product_id), FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id))`,
  `messages (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL DEFAULT '',
    topic VARCHAR(60) NOT NULL, order_code VARCHAR(8) NOT NULL DEFAULT '', body VARCHAR(1500) NOT NULL, handled TINYINT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
];
type Params = unknown[];
type Runner = Pool | PoolConnection;

export interface Db {
  all<T = any>(sql: string, params?: Params): Promise<T[]>;
  one<T = any>(sql: string, params?: Params): Promise<T | undefined>;
  run(sql: string, params?: Params): Promise<ResultSetHeader>;
}

const wrap = (r: Runner): Db => ({
  async all<T>(sql: string, params: Params = []) { return (await r.query(sql, params))[0] as T[]; },
  async one<T>(sql: string, params: Params = []) { return ((await r.query(sql, params))[0] as T[])[0]; },
  async run(sql: string, params: Params = []) { return (await r.query(sql, params))[0] as ResultSetHeader; },
});

let pool: Pool;
export let db: Db;

/** Creates the database and tables when they do not exist, then opens the pool. */
export async function initDb() {
  const { database, ...server } = config.db;
  if (!/^\w+$/.test(database)) throw new Error('DB_NAME may contain only letters, numbers and underscores.');
  const boot = await mysql.createConnection(server);
  await boot.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
  await boot.end();
  pool = mysql.createPool({ ...config.db, dateStrings: true, decimalNumbers: true, connectionLimit: 10 });
  for (const table of schema) await pool.query(`CREATE TABLE IF NOT EXISTS ${table} ENGINE=InnoDB`);
  db = wrap(pool);
}

export async function transaction<T>(work: (tx: Db) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(wrap(conn));
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export const closeDb = () => pool.end();
