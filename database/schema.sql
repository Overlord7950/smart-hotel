DROP TABLE IF EXISTS cleaning_requests CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS booking_services CASCADE;
DROP TABLE IF EXISTS services CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS rooms CASCADE;
DROP TABLE IF EXISTS room_types CASCADE;
DROP TABLE IF EXISTS users CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS room_status CASCADE;
DROP TYPE IF EXISTS booking_status CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;

CREATE TYPE user_role AS ENUM ('guest', 'receptionist', 'admin');

CREATE TYPE room_status AS ENUM ('green', 'red', 'orange', 'yellow', 'gray');

CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled');

CREATE TYPE payment_status AS ENUM ('pending', 'partial', 'paid', 'refunded');

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'guest',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE room_types (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name JSONB NOT NULL,
    description JSONB NOT NULL,
    base_price DECIMAL(10, 2) NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 2,
    amenities JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    id SERIAL PRIMARY KEY,
    room_number VARCHAR(10) UNIQUE NOT NULL,
    room_type_id INTEGER NOT NULL REFERENCES room_types(id),
    floor INTEGER NOT NULL,
    status room_status NOT NULL DEFAULT 'green',
    available_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    room_id INTEGER NOT NULL REFERENCES rooms(id),
    guest_name VARCHAR(200),
    guest_phone VARCHAR(20),
    source VARCHAR(20) NOT NULL DEFAULT 'online',
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    guests_count INTEGER NOT NULL DEFAULT 1,
    total_amount DECIMAL(10, 2) NOT NULL,
    prepaid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    status booking_status NOT NULL DEFAULT 'pending',
    special_requests TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_dates CHECK (check_out_date > check_in_date),
    CONSTRAINT check_guests CHECK (guests_count > 0)
);

CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name JSONB NOT NULL,
    description JSONB NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE booking_services (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    service_id INTEGER NOT NULL REFERENCES services(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    price_at_booking DECIMAL(10, 2) NOT NULL,
    service_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL REFERENCES bookings(id),
    amount DECIMAL(10, 2) NOT NULL,
    payment_type VARCHAR(20) NOT NULL,
    status payment_status NOT NULL DEFAULT 'pending',
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_amount CHECK (amount > 0)
);

CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_bookings_room_status ON bookings(room_id, status);
CREATE INDEX idx_bookings_user ON bookings(user_id);

CREATE TABLE cleaning_requests (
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
CREATE INDEX idx_cleaning_room_status ON cleaning_requests(room_id, status);
CREATE INDEX idx_cleaning_booking ON cleaning_requests(booking_id);

INSERT INTO users (email, password_hash, first_name, last_name, phone, role) VALUES
('admin@smarthotel.com', '$2a$10$2XhOBYV69foqa6pqv8dI7.SM7k0anoOsLf4mFFB769ZdxWOaYdk6K', 'Admin', 'System', '+998901234567', 'admin'),
('reception@smarthotel.com', '$2a$10$2XhOBYV69foqa6pqv8dI7.SM7k0anoOsLf4mFFB769ZdxWOaYdk6K', 'Anna', 'Ivanova', '+998901234568', 'receptionist');

INSERT INTO room_types (code, name, description, base_price, capacity, amenities) VALUES
('standard',
 '{"ru": "Стандарт", "en": "Standard", "uz": "Standart"}',
 '{"ru": "Уютный номер со всеми удобствами", "en": "Cozy room with all amenities", "uz": "Qulay xona"}',
 800000.00, 2,
 '{"ru": ["Wi-Fi", "Кондиционер", "Телевизор"], "en": ["Wi-Fi", "AC", "TV"], "uz": ["Wi-Fi", "AC", "TV"]}'),

('business',
 '{"ru": "Бизнес", "en": "Business", "uz": "Biznes"}',
 '{"ru": "Просторный номер с рабочей зоной", "en": "Spacious business room", "uz": "Keng biznes xona"}',
 1500000.00, 2,
 '{"ru": ["Wi-Fi", "Кондиционер", "Мини-бар"], "en": ["Wi-Fi", "AC", "Mini-bar"], "uz": ["Wi-Fi", "AC", "Mini-bar"]}'),

('lux',
 '{"ru": "Люкс", "en": "Lux", "uz": "Lyuks"}',
 '{"ru": "Роскошный люкс с панорамным видом", "en": "Luxurious suite", "uz": "Hashamatli lyuks"}',
 2500000.00, 4,
 '{"ru": ["Wi-Fi", "Джакузи", "Балкон"], "en": ["Wi-Fi", "Jacuzzi", "Balcony"], "uz": ["Wi-Fi", "Jakuzi", "Balkon"]}');

INSERT INTO services (code, name, description, price) VALUES
('breakfast',
 '{"ru": "Завтрак", "en": "Breakfast", "uz": "Nonushta"}',
 '{"ru": "Шведский стол", "en": "Buffet breakfast", "uz": "Shved stoli"}',
 100000.00),

('transfer',
 '{"ru": "Трансфер", "en": "Transfer", "uz": "Transfer"}',
 '{"ru": "Трансфер из/в аэропорт", "en": "Airport transfer", "uz": "Aeroport transport"}',
 300000.00),

('car_rental',
 '{"ru": "Аренда машины", "en": "Car Rental", "uz": "Avtomobil ijarasi"}',
 '{"ru": "Аренда автомобиля", "en": "Car rental", "uz": "Mashina ijarasi"}',
 500000.00),

('spa',
 '{"ru": "СПА", "en": "SPA", "uz": "SPA"}',
 '{"ru": "SPA-процедуры", "en": "SPA treatments", "uz": "SPA xizmatlari"}',
 400000.00),

('laundry',
 '{"ru": "Прачечная", "en": "Laundry", "uz": "Kir yuvish"}',
 '{"ru": "Услуги прачечной", "en": "Laundry service", "uz": "Kir yuvish"}',
 150000.00);

DO $$
DECLARE
    f INT;
    r INT;
    t_id INT;
    r_num TEXT;
BEGIN
    SELECT id INTO t_id FROM room_types WHERE code = 'standard';
    FOR f IN 1..3 LOOP
        FOR r IN 1..15 LOOP
            r_num := f || CASE WHEN r < 10 THEN '0' || r ELSE '' || r END;
            INSERT INTO rooms (room_number, room_type_id, floor, status) VALUES (r_num, t_id, f, 'green');
        END LOOP;
    END LOOP;

    SELECT id INTO t_id FROM room_types WHERE code = 'business';
    FOR r IN 1..10 LOOP
        r_num := '4' || CASE WHEN r < 10 THEN '0' || r ELSE '' || r END;
        INSERT INTO rooms (room_number, room_type_id, floor, status) VALUES (r_num, t_id, 4, 'green');
    END LOOP;

    SELECT id INTO t_id FROM room_types WHERE code = 'lux';
    FOR r IN 1..15 LOOP
        r_num := '5' || CASE WHEN r < 10 THEN '0' || r ELSE '' || r END;
        INSERT INTO rooms (room_number, room_type_id, floor, status) VALUES (r_num, t_id, 5, 'green');
    END LOOP;
END $$;
