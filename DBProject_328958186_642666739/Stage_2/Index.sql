-- 1. אינדקס על אימייל בטבלת נוסעים (לחיפוש מהיר של לקוח)
CREATE INDEX idx_customer_email ON CUSTOMERS(email);

-- 2. אינדקס על תאריך הטיסה (לחיפוש מהיר לפי תאריכים)
CREATE INDEX idx_flight_departure ON Flights(departure_date);

-- 3. אינדקס על מחיר חבילת נופש (לסינון לפי תקציב)
CREATE INDEX idx_package_price ON VacationPackages(price_per_person);