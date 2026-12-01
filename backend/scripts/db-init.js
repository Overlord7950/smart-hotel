import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function initDatabase() {
  const schemaPath = path.resolve(__dirname, '../../database/schema.sql');

  if (!fs.existsSync(schemaPath)) {
    console.log('Schema file not found, skipping db:init');
    process.exit(0);
  }

  const schema = fs.readFileSync(schemaPath, 'utf-8');

  let poolConfig;
  if (process.env.DATABASE_URL) {
    poolConfig = {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    };
  } else {
    poolConfig = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'smarthotel',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres'
    };
  }

  const pool = new pg.Pool(poolConfig);

  try {
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'users'
      ) as exists
    `);

    if (tableCheck.rows[0].exists) {
      console.log('Database already initialized, skipping');
      await pool.end();
      process.exit(0);
    }

    console.log('Initializing database schema...');
    await pool.query(schema);
    console.log('Database schema initialized successfully');
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Database initialization error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

initDatabase();
