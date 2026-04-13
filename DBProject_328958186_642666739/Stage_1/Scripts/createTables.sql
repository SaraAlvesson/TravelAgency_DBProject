-- 1. טבלת לקוחות
CREATE TABLE CUSTOMERS
(
  customer_id INT NOT NULL,
  first_name VARCHAR(50) NOT NULL, -- שונה מ-INT למחרוזת
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  birth_date DATE NOT NULL,        -- שונה מ-INT לתאריך
  passport_number VARCHAR(20) NOT NULL,
  PRIMARY KEY (customer_id),
  UNIQUE (email),
  UNIQUE (passport_number)
);

-- 2. טבלת סוכנים
CREATE TABLE AGENTS
(
  agent_id INT NOT NULL,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  PRIMARY KEY (agent_id),
  UNIQUE (email)
);

-- 3. טבלת יעדים
CREATE TABLE DESTINATIONS
(
  destination_id INT NOT NULL,
  country VARCHAR(50) NOT NULL,
  city VARCHAR(50) NOT NULL,
  description TEXT, -- תיאור יכול להיות ארוך
  PRIMARY KEY (destination_id)
);

-- 4. טבלת מלונות
CREATE TABLE HOTELS
(
  hotel_id INT NOT NULL,
  hotel_name VARCHAR(100) NOT NULL,
  rating NUMERIC(2,1) CHECK (rating BETWEEN 1 AND 5), -- דירוג בין 1 ל-5
  price_per_night NUMERIC(10,2) NOT NULL CHECK (price_per_night > 0),
  destination_id INT NOT NULL,
  PRIMARY KEY (hotel_id),
  FOREIGN KEY (destination_id) REFERENCES DESTINATIONS(destination_id)
);

-- 5. טבלת טיסות
CREATE TABLE FLIGHTS
(
  flight_id INT NOT NULL,
  airline VARCHAR(50) NOT NULL,
  origin VARCHAR(50) NOT NULL,
  departure_date DATE NOT NULL,
  return_date DATE,
  price NUMERIC(10,2) NOT NULL CHECK (price > 0),
  destination_id INT NOT NULL,
  PRIMARY KEY (flight_id),
  FOREIGN KEY (destination_id) REFERENCES DESTINATIONS(destination_id)
);

-- 6. טבלת חבילות נופש
CREATE TABLE VACATIONPACKAGES
(
  package_id INT NOT NULL,
  package_name VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  price_per_person NUMERIC(10,2) NOT NULL CHECK (price_per_person > 0),
  hotel_id INT NOT NULL,
  flight_id INT NOT NULL,
  PRIMARY KEY (package_id),
  CONSTRAINT check_dates CHECK (end_date >= start_date), -- אילוץ מציאות לתאריכים
  FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id),
  FOREIGN KEY (flight_id) REFERENCES FLIGHTS(flight_id)
);

-- 7. טבלת הזמנות
CREATE TABLE BOOKINGS
(
  booking_id INT NOT NULL,
  booking_date DATE DEFAULT CURRENT_DATE NOT NULL, -- ברירת מחדל תאריך היום
  travelers_count INT NOT NULL CHECK (travelers_count > 0),
  status VARCHAR(20) NOT NULL, -- למשל: 'Confirmed', 'Pending'
  customer_id INT NOT NULL,
  package_id INT NOT NULL,
  agent_id INT NOT NULL,
  PRIMARY KEY (booking_id),
  FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id),
  FOREIGN KEY (package_id) REFERENCES VACATIONPACKAGES(package_id),
  FOREIGN KEY (agent_id) REFERENCES AGENTS(agent_id)
);

-- 8. טבלת תשלומים
CREATE TABLE PAYMENTS
(
  payment_id INT NOT NULL,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  payment_date DATE NOT NULL,
  payment_method VARCHAR(30) NOT NULL, -- למשל: 'Credit Card', 'Cash'
  payment_status VARCHAR(20) NOT NULL,
  booking_id INT NOT NULL,
  PRIMARY KEY (payment_id),
  FOREIGN KEY (booking_id) REFERENCES BOOKINGS(booking_id)
);