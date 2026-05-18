-- =========================================
-- VIEW 1 - Travel Agency Perspective
-- =========================================

CREATE OR REPLACE VIEW Travel_Agency_View AS
SELECT
    c.customer_id,
    c.first_name,
    c.last_name,
    b.booking_id,
    vp.package_name,
    h.hotel_name,
    d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN HOTELS h ON vp.hotel_id = h.hotel_id
JOIN DESTINATIONS d ON h.destination_id = d.destination_id;

SELECT *
FROM Travel_Agency_View
LIMIT 10;

SELECT first_name, last_name, city
FROM Travel_Agency_View
WHERE city = 'Yangzhong';

SELECT hotel_name, COUNT(booking_id) AS total_bookings
FROM Travel_Agency_View
GROUP BY hotel_name;


-- =========================================
-- VIEW 2 - Hotel Department Perspective
-- =========================================

CREATE OR REPLACE VIEW Hotel_Department_View AS
SELECT
    h.hotel_name,
    r.room_id,
    r.room_type,
    r.price_per_night,
    r.availability_status
FROM HOTELS h
JOIN Rooms r ON h.hotel_id = r.hotel_id;

SELECT *
FROM Hotel_Department_View
LIMIT 10;

SELECT hotel_name, room_type
FROM Hotel_Department_View
WHERE availability_status = 'Available';

SELECT hotel_name, AVG(price_per_night) AS avg_price
FROM Hotel_Department_View
GROUP BY hotel_name;


-- =========================================
-- VIEW 3 - Services Perspective
-- =========================================

CREATE OR REPLACE VIEW Hotel_Services_View AS
SELECT
    h.hotel_name,
    s.service_name,
    s.service_description
FROM HOTELS h
JOIN Service_Hotel sh ON h.hotel_id = sh.hotel_id
JOIN Services s ON sh.service_id = s.service_id;

SELECT *
FROM Hotel_Services_View
LIMIT 10;

SELECT hotel_name, service_name
FROM Hotel_Services_View
WHERE service_name = 'Spa Package 371';

SELECT hotel_name, COUNT(service_name) AS total_services
FROM Hotel_Services_View
GROUP BY hotel_name;