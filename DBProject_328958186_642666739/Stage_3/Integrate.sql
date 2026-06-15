/*
====================================================================
Stage 3 - Integrate.sql
Full integration of the second department into our existing database
====================================================================

RUN ORDER:
1) Run SECTION 1-5.
2) Import CSV files into the matching stg_* tables.
3) Import the new-table CSV files directly into Rooms, Services, Service_Hotel, Reserved_In.
4) Run SECTION 6-8.

This file is based on the final working process:
- No stg_flights, because flights are not imported from the second department.
- No stg_agents/map_agents, because agents were not imported.
- Shared tables are merged using duplicate checks and ID remapping.
*/

-- =====================================================
-- SECTION 1 - NEW TABLES FROM THE SECOND DEPARTMENT
-- =====================================================

CREATE TABLE IF NOT EXISTS Rooms (
    room_id INT PRIMARY KEY,
    hotel_id INT NOT NULL,
    booking_id INT,
    room_type VARCHAR(50),
    capacity INT,
    beds INT,
    price_per_night NUMERIC(10,2),
    availability_status VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS Services (
    service_id INT PRIMARY KEY,
    service_name VARCHAR(50),
    service_description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS Service_Hotel (
    service_id INT,
    hotel_id INT,
    PRIMARY KEY (service_id, hotel_id)
);

CREATE TABLE IF NOT EXISTS Reserved_In (
    booking_id INT,
    room_id INT,
    hotel_id INT,
    PRIMARY KEY (booking_id, room_id, hotel_id)
);

-- =====================================================
-- SECTION 2 - ADD MISSING COLUMNS TO EXISTING SHARED TABLES
-- =====================================================

ALTER TABLE CUSTOMERS
ADD COLUMN IF NOT EXISTS country VARCHAR(50);

ALTER TABLE HOTELS
ADD COLUMN IF NOT EXISTS base_price_per_night NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS location VARCHAR(100),
ADD COLUMN IF NOT EXISTS address VARCHAR(150),
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS image_url VARCHAR(255);

ALTER TABLE BOOKINGS
ADD COLUMN IF NOT EXISTS entry_date DATE,
ADD COLUMN IF NOT EXISTS end_date DATE,
ADD COLUMN IF NOT EXISTS payment_id INT;

ALTER TABLE VACATIONPACKAGES
ADD COLUMN IF NOT EXISTS destination_id INT;

ALTER TABLE PAYMENTS
ADD COLUMN IF NOT EXISTS total_amount NUMERIC(10,2);

ALTER TABLE VACATIONPACKAGES
ALTER COLUMN hotel_id DROP NOT NULL,
ALTER COLUMN flight_id DROP NOT NULL;

-- =====================================================
-- SECTION 3 - FOREIGN KEYS
-- =====================================================

ALTER TABLE Rooms DROP CONSTRAINT IF EXISTS fk_rooms_hotels;
ALTER TABLE Rooms
ADD CONSTRAINT fk_rooms_hotels
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;

-- booking_id is kept in Rooms as an integrated attribute.
-- No FK is added here because some restored schemas do not contain this column consistently.
ALTER TABLE Rooms DROP CONSTRAINT IF EXISTS fk_rooms_booking;

ALTER TABLE Service_Hotel DROP CONSTRAINT IF EXISTS fk_servicehotel_service;
ALTER TABLE Service_Hotel
ADD CONSTRAINT fk_servicehotel_service
FOREIGN KEY (service_id) REFERENCES Services(service_id)
ON DELETE CASCADE;

ALTER TABLE Service_Hotel DROP CONSTRAINT IF EXISTS fk_servicehotel_hotel;
ALTER TABLE Service_Hotel
ADD CONSTRAINT fk_servicehotel_hotel
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In DROP CONSTRAINT IF EXISTS fk_reservedin_booking;
ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_booking
FOREIGN KEY (booking_id) REFERENCES BOOKINGS(booking_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In DROP CONSTRAINT IF EXISTS fk_reservedin_room;
ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_room
FOREIGN KEY (room_id) REFERENCES Rooms(room_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In DROP CONSTRAINT IF EXISTS fk_reservedin_hotel;
ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_hotel
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;

ALTER TABLE VACATIONPACKAGES DROP CONSTRAINT IF EXISTS fk_vacationpackages_destination;
ALTER TABLE VACATIONPACKAGES
ADD CONSTRAINT fk_vacationpackages_destination
FOREIGN KEY (destination_id) REFERENCES DESTINATIONS(destination_id)
ON DELETE SET NULL;

-- =====================================================
-- SECTION 4 - STAGING TABLES FOR SHARED TABLES
-- =====================================================

DROP TABLE IF EXISTS stg_customers CASCADE;
CREATE TABLE stg_customers (
    customer_id INT,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    email VARCHAR(100),
    phone VARCHAR(20),
    passport_number VARCHAR(20),
    country VARCHAR(50),
    birth_date DATE
);
-- customer.csv: customer_id, first_name, last_name, email, phone, passport_number, country

DROP TABLE IF EXISTS stg_destinations CASCADE;
CREATE TABLE stg_destinations (
    destination_id INT,
    city VARCHAR(50),
    description TEXT,
    country VARCHAR(50),
    hotel_id INT,
    package_id INT
);
-- destination.csv: destination_id, city, description, country, hotel_id, package_id
-- If fewer columns exist in the CSV, select only the existing columns.

DROP TABLE IF EXISTS stg_hotels CASCADE;
CREATE TABLE stg_hotels (
    hotel_id INT,
    hotel_name VARCHAR(100),
    booking_id INT,
    rating NUMERIC(2,1),
    base_price_per_night NUMERIC(10,2),
    location VARCHAR(100),
    address VARCHAR(150),
    description TEXT,
    image_url VARCHAR(255)
);
-- hotel.csv: hotel_id, hotel_name, booking_id, rating, base_price_per_night, location, address, description, image_url

DROP TABLE IF EXISTS stg_vacationpackages CASCADE;
CREATE TABLE stg_vacationpackages (
    package_id INT,
    package_name VARCHAR(100),
    destination_id INT,
    start_date DATE,
    end_date DATE,
    price_per_person NUMERIC(10,2)
);
-- travelpackage.csv: package_id, package_name, destination_id, start_date, end_date, price_per_person

DROP TABLE IF EXISTS stg_bookings CASCADE;
CREATE TABLE stg_bookings (
    booking_id INT,
    customer_id INT,
    package_id INT,
    payment_id INT,
    booking_date DATE,
    entry_date DATE,
    end_date DATE,
    travelers_count INT,
    status VARCHAR(20)
);
-- bookings.csv: booking_id, customer_id, package_id, payment_id, booking_date, entry_date, end_date, travelers_count, status

DROP TABLE IF EXISTS stg_payments CASCADE;
CREATE TABLE stg_payments (
    payment_id INT,
    amount NUMERIC(10,2),
    payment_date DATE,
    payment_method VARCHAR(30),
    payment_status VARCHAR(20)
);
-- payment.csv: payment_id, payment_date, payment_method, payment_status, amount


-- =====================================================
-- AUTO CSV IMPORT FROM INSIDE THE DOCKER CONTAINER
-- =====================================================
-- Before running this file, copy your CSV folder into the container:
-- docker cp "<your Stage_3\CSV folder>" PostgreSQL_DB:/tmp/CSV

TRUNCATE TABLE stg_customers;
TRUNCATE TABLE stg_destinations;
TRUNCATE TABLE stg_hotels;
TRUNCATE TABLE stg_vacationpackages;
TRUNCATE TABLE stg_bookings;
TRUNCATE TABLE stg_payments;

COPY stg_customers(customer_id, first_name, last_name, email, phone, passport_number, country)
FROM '/tmp/CSV/customer.csv'
WITH (FORMAT csv, HEADER true);

COPY stg_destinations(destination_id, city, country, description)
FROM '/tmp/CSV/destination.csv'
WITH (FORMAT csv, HEADER true);

COPY stg_hotels(hotel_id, hotel_name, booking_id, rating, base_price_per_night, location, address, description, image_url)
FROM '/tmp/CSV/hotel.csv'
WITH (FORMAT csv, HEADER true);

COPY stg_vacationpackages(package_id, package_name, destination_id, start_date, end_date, price_per_person)
FROM '/tmp/CSV/travelpackage.csv'
WITH (FORMAT csv, HEADER true);

COPY stg_bookings(booking_id, customer_id, package_id, payment_id, booking_date, entry_date, end_date, travelers_count, status)
FROM '/tmp/CSV/bookings.csv'
WITH (FORMAT csv, HEADER true);

COPY stg_payments(payment_id, payment_date, payment_method, payment_status, amount)
FROM '/tmp/CSV/payment.csv'
WITH (FORMAT csv, HEADER true);

-- Optional check before merge
SELECT 'stg_customers' AS table_name, COUNT(*) FROM stg_customers
UNION ALL SELECT 'stg_destinations', COUNT(*) FROM stg_destinations
UNION ALL SELECT 'stg_hotels', COUNT(*) FROM stg_hotels
UNION ALL SELECT 'stg_vacationpackages', COUNT(*) FROM stg_vacationpackages
UNION ALL SELECT 'stg_bookings', COUNT(*) FROM stg_bookings
UNION ALL SELECT 'stg_payments', COUNT(*) FROM stg_payments;



-- =====================================================
-- SECTION 5 - INDEXES FOR FAST MERGE
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_customers_email_lower
ON customers (LOWER(TRIM(email)));

CREATE INDEX IF NOT EXISTS idx_stg_customers_email_lower
ON stg_customers (LOWER(TRIM(email)));

CREATE INDEX IF NOT EXISTS idx_customers_passport
ON customers (passport_number);

CREATE INDEX IF NOT EXISTS idx_stg_customers_passport
ON stg_customers (passport_number);

CREATE INDEX IF NOT EXISTS idx_destinations_country_city
ON destinations (LOWER(TRIM(country)), LOWER(TRIM(city)));

CREATE INDEX IF NOT EXISTS idx_stg_destinations_country_city
ON stg_destinations (LOWER(TRIM(country)), LOWER(TRIM(city)));

CREATE INDEX IF NOT EXISTS idx_hotels_name_lower
ON hotels (LOWER(TRIM(hotel_name)));

CREATE INDEX IF NOT EXISTS idx_stg_hotels_name_lower
ON stg_hotels (LOWER(TRIM(hotel_name)));

CREATE INDEX IF NOT EXISTS idx_vacationpackages_name_lower
ON vacationpackages (LOWER(TRIM(package_name)));

CREATE INDEX IF NOT EXISTS idx_stg_vacationpackages_name_lower
ON stg_vacationpackages (LOWER(TRIM(package_name)));

-- =====================================================
-- SECTION 6 - MERGE SHARED DATA WITHOUT DUPLICATES
-- =====================================================

-- 6.1 DESTINATIONS
DROP TABLE IF EXISTS map_destinations CASCADE;

CREATE TABLE map_destinations AS
SELECT
    s.destination_id AS old_destination_id,
    COALESCE(
        d.destination_id,
        (SELECT COALESCE(MAX(destination_id),0) FROM destinations)
        + ROW_NUMBER() OVER (ORDER BY s.destination_id)
    ) AS new_destination_id
FROM stg_destinations s
LEFT JOIN destinations d
ON LOWER(TRIM(d.country)) = LOWER(TRIM(s.country))
AND LOWER(TRIM(d.city)) = LOWER(TRIM(s.city));

INSERT INTO destinations (destination_id, country, city, description)
SELECT m.new_destination_id, s.country, s.city, s.description
FROM stg_destinations s
JOIN map_destinations m ON m.old_destination_id = s.destination_id
WHERE NOT EXISTS (
    SELECT 1 FROM destinations d
    WHERE LOWER(TRIM(d.country)) = LOWER(TRIM(s.country))
      AND LOWER(TRIM(d.city)) = LOWER(TRIM(s.city))
)
ON CONFLICT (destination_id) DO NOTHING;

-- 6.2 CUSTOMERS
DROP TABLE IF EXISTS map_customers CASCADE;

CREATE TABLE map_customers AS
SELECT
    s.customer_id AS old_customer_id,
    COALESCE(
        c_email.customer_id,
        c_pass.customer_id,
        (SELECT COALESCE(MAX(customer_id),0) FROM customers)
        + ROW_NUMBER() OVER (ORDER BY s.customer_id)
    ) AS new_customer_id
FROM stg_customers s
LEFT JOIN customers c_email
ON LOWER(TRIM(c_email.email)) = LOWER(TRIM(s.email))
LEFT JOIN customers c_pass
ON c_pass.passport_number = s.passport_number;

INSERT INTO customers
(customer_id, first_name, last_name, email, phone, birth_date, passport_number, country)
SELECT
    m.new_customer_id,
    s.first_name,
    s.last_name,
    s.email,
    s.phone,
    COALESCE(s.birth_date, CURRENT_DATE),
    s.passport_number,
    s.country
FROM stg_customers s
JOIN map_customers m ON m.old_customer_id = s.customer_id
LEFT JOIN customers c_email
ON LOWER(TRIM(c_email.email)) = LOWER(TRIM(s.email))
LEFT JOIN customers c_pass
ON c_pass.passport_number = s.passport_number
WHERE c_email.customer_id IS NULL
  AND c_pass.customer_id IS NULL
ON CONFLICT (customer_id) DO NOTHING;

-- 6.3 HOTELS
DROP TABLE IF EXISTS map_hotels CASCADE;

CREATE TABLE map_hotels AS
SELECT
    s.hotel_id AS old_hotel_id,
    COALESCE(
        h.hotel_id,
        (SELECT COALESCE(MAX(hotel_id),0) FROM hotels)
        + ROW_NUMBER() OVER (ORDER BY s.hotel_id)
    ) AS new_hotel_id
FROM stg_hotels s
LEFT JOIN hotels h
ON LOWER(TRIM(h.hotel_name)) = LOWER(TRIM(s.hotel_name));

INSERT INTO hotels
(hotel_id, hotel_name, rating, price_per_night,
 destination_id, base_price_per_night,
 location, address, description, image_url)
SELECT
    m.new_hotel_id,
    s.hotel_name,
    s.rating,
    s.base_price_per_night,
    (SELECT MIN(destination_id) FROM destinations),
    s.base_price_per_night,
    s.location,
    s.address,
    s.description,
    s.image_url
FROM stg_hotels s
JOIN map_hotels m ON m.old_hotel_id = s.hotel_id
LEFT JOIN hotels h ON LOWER(TRIM(h.hotel_name)) = LOWER(TRIM(s.hotel_name))
WHERE h.hotel_id IS NULL
ON CONFLICT (hotel_id) DO NOTHING;

-- 6.4 VACATION PACKAGES
DROP TABLE IF EXISTS map_vacationpackages CASCADE;

CREATE TABLE map_vacationpackages AS
SELECT
    s.package_id AS old_package_id,
    COALESCE(
        v.package_id,
        (SELECT COALESCE(MAX(package_id),0) FROM vacationpackages)
        + ROW_NUMBER() OVER (ORDER BY s.package_id)
    ) AS new_package_id
FROM stg_vacationpackages s
LEFT JOIN vacationpackages v
ON LOWER(TRIM(v.package_name)) = LOWER(TRIM(s.package_name));

INSERT INTO vacationpackages
(package_id, package_name, start_date, end_date,
 price_per_person, hotel_id, flight_id, destination_id)
SELECT
    m.new_package_id,
    s.package_name,
    s.start_date,
    s.end_date,
    s.price_per_person,
    NULL,
    NULL,
    s.destination_id
FROM stg_vacationpackages s
JOIN map_vacationpackages m ON m.old_package_id = s.package_id
LEFT JOIN vacationpackages v ON LOWER(TRIM(v.package_name)) = LOWER(TRIM(s.package_name))
WHERE v.package_id IS NULL
ON CONFLICT (package_id) DO NOTHING;

-- 6.5 BOOKINGS
DROP TABLE IF EXISTS map_bookings CASCADE;

CREATE TABLE map_bookings AS
SELECT
    s.booking_id AS old_booking_id,
    COALESCE(
        b.booking_id,
        (SELECT COALESCE(MAX(booking_id),0) FROM bookings)
        + ROW_NUMBER() OVER (ORDER BY s.booking_id)
    ) AS new_booking_id
FROM stg_bookings s
LEFT JOIN map_customers mc ON mc.old_customer_id = s.customer_id
LEFT JOIN map_vacationpackages mp ON mp.old_package_id = s.package_id
LEFT JOIN bookings b
ON b.booking_date = s.booking_date
AND b.customer_id = COALESCE(mc.new_customer_id, s.customer_id)
AND b.package_id = COALESCE(mp.new_package_id, s.package_id);

INSERT INTO bookings
(booking_id, booking_date, travelers_count, status,
 customer_id, package_id, agent_id, entry_date, end_date, payment_id)
SELECT
    m.new_booking_id,
    s.booking_date,
    s.travelers_count,
    s.status,
    COALESCE(mc.new_customer_id, s.customer_id),
    COALESCE(mp.new_package_id, s.package_id),
    (SELECT MIN(agent_id) FROM agents),
    s.entry_date,
    s.end_date,
    s.payment_id
FROM stg_bookings s
JOIN map_bookings m ON m.old_booking_id = s.booking_id
LEFT JOIN map_customers mc ON mc.old_customer_id = s.customer_id
LEFT JOIN map_vacationpackages mp ON mp.old_package_id = s.package_id
LEFT JOIN bookings b
ON b.booking_date = s.booking_date
AND b.customer_id = COALESCE(mc.new_customer_id, s.customer_id)
AND b.package_id = COALESCE(mp.new_package_id, s.package_id)
WHERE b.booking_id IS NULL
ON CONFLICT (booking_id) DO NOTHING;

-- 6.6 PAYMENTS
DROP TABLE IF EXISTS map_payments CASCADE;

CREATE TABLE map_payments AS
SELECT
    s.payment_id AS old_payment_id,
    (SELECT COALESCE(MAX(payment_id),0) FROM payments)
    + ROW_NUMBER() OVER (ORDER BY s.payment_id)
    + 100000 AS new_payment_id
FROM stg_payments s;

INSERT INTO payments
(payment_id, amount, payment_date,
 payment_method, payment_status, booking_id, total_amount)
SELECT
    m.new_payment_id,
    s.amount,
    s.payment_date,
    s.payment_method,
    s.payment_status,
    mb.new_booking_id,
    s.amount
FROM stg_payments s
JOIN map_payments m ON m.old_payment_id = s.payment_id
JOIN stg_bookings sb ON sb.payment_id = s.payment_id
JOIN map_bookings mb ON mb.old_booking_id = sb.booking_id
ON CONFLICT (payment_id) DO NOTHING;

-- =====================================================
-- SECTION 6.7 - LOAD NEW TABLES FROM THE SECOND DEPARTMENT
-- =====================================================
-- These tables did not exist in the original database.
-- They are loaded after the shared-table merge, so their foreign keys
-- can reference the already existing/integrated data.

TRUNCATE TABLE reserved_in CASCADE;
TRUNCATE TABLE service_hotel CASCADE;
TRUNCATE TABLE rooms CASCADE;
TRUNCATE TABLE services CASCADE;

COPY rooms(room_id, hotel_id, room_type, capacity, beds, price_per_night, availability_status)
FROM '/tmp/CSV/CSV/ROOM1.csv'
WITH (FORMAT csv, HEADER true);

COPY services(service_id, service_name, service_description)
FROM '/tmp/CSV/CSV/services.csv'
WITH (FORMAT csv, HEADER true);

COPY service_hotel(service_id, hotel_id)
FROM '/tmp/CSV/CSV/SERVICE_HOTEL.csv'
WITH (FORMAT csv, HEADER true);

COPY reserved_in(booking_id, room_id, hotel_id)
FROM '/tmp/CSV/CSV/RESERVED_IN.csv'
WITH (FORMAT csv, HEADER true);

-- =====================================================
-- SECTION 7 - FINAL CHECK
-- =====================================================

SELECT 'customers' AS table_name, COUNT(*) FROM customers
UNION ALL SELECT 'agents', COUNT(*) FROM agents
UNION ALL SELECT 'destinations', COUNT(*) FROM destinations
UNION ALL SELECT 'hotels', COUNT(*) FROM hotels
UNION ALL SELECT 'flights', COUNT(*) FROM flights
UNION ALL SELECT 'vacationpackages', COUNT(*) FROM vacationpackages
UNION ALL SELECT 'bookings', COUNT(*) FROM bookings
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'rooms', COUNT(*) FROM rooms
UNION ALL SELECT 'services', COUNT(*) FROM services
UNION ALL SELECT 'service_hotel', COUNT(*) FROM service_hotel
UNION ALL SELECT 'reserved_in', COUNT(*) FROM reserved_in;

-- =====================================================
-- SECTION 8 - CLEANUP TEMPORARY TABLES
-- =====================================================
9
DROP TABLE IF EXISTS stg_customers CASCADE;
DROP TABLE IF EXISTS stg_destinations CASCADE;
DROP TABLE IF EXISTS stg_hotels CASCADE;
DROP TABLE IF EXISTS stg_vacationpackages CASCADE;
DROP TABLE IF EXISTS stg_bookings CASCADE;
DROP TABLE IF EXISTS stg_payments CASCADE;

DROP TABLE IF EXISTS map_customers CASCADE;
DROP TABLE IF EXISTS map_destinations CASCADE;
DROP TABLE IF EXISTS map_hotels CASCADE;
DROP TABLE IF EXISTS map_vacationpackages CASCADE;
DROP TABLE IF EXISTS map_bookings CASCADE;
DROP TABLE IF EXISTS map_payments CASCADE;
