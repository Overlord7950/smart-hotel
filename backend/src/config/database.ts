import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool, types } = pg;

types.setTypeParser(1082, (value: string) => value);

function getPoolConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };
  }
  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'smarthotel',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };
}

const pool = new Pool(getPoolConfig());

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export async function ensureSchema(): Promise<void> {
  const tableCheck = await pool.query(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'bookings'
    ) as exists
  `);

  if (!tableCheck.rows[0].exists) {
    console.log('Tables not found, skipping schema migrations');
    return;
  }

  await pool.query(`
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guest_name VARCHAR(200);
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guest_phone VARCHAR(20);
    ALTER TABLE bookings ADD COLUMN IF NOT EXISTS source VARCHAR(20) NOT NULL DEFAULT 'online';
    ALTER TABLE bookings ALTER COLUMN user_id DROP NOT NULL;
    UPDATE bookings b
       SET guest_name = COALESCE(b.guest_name, u.first_name || ' ' || u.last_name),
           guest_phone = COALESCE(b.guest_phone, u.phone)
      FROM users u
     WHERE u.id = b.user_id AND (b.guest_name IS NULL OR b.guest_phone IS NULL);
    CREATE INDEX IF NOT EXISTS idx_bookings_room_status ON bookings(room_id, status);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE TABLE IF NOT EXISTS cleaning_requests (
      id SERIAL PRIMARY KEY,
      room_id INTEGER NOT NULL REFERENCES rooms(id),
      booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
      requested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      source VARCHAR(20) NOT NULL DEFAULT 'guest',
      scheduled_date DATE NOT NULL,
      scheduled_time TIME NOT NULL,
      note VARCHAR(300),
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT check_cleaning_status CHECK (status IN ('pending', 'accepted', 'in_progress', 'done', 'cancelled')),
      CONSTRAINT check_cleaning_source CHECK (source IN ('guest', 'reception'))
    );
    CREATE INDEX IF NOT EXISTS idx_cleaning_room_status ON cleaning_requests(room_id, status);
    CREATE INDEX IF NOT EXISTS idx_cleaning_booking ON cleaning_requests(booking_id);
  `);
}

export default pool;
