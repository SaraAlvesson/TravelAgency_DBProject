/* =============================================================
   Stage 3 - Queries.sql
   Updated for the integrated database

   Run mode:
   This file starts with BEGIN and ends with ROLLBACK so it can be
   executed fully for testing without permanently changing the database.
   If you want the UPDATE/DELETE commands to stay permanently,
   replace ROLLBACK with COMMIT.
   ============================================================= */

BEGIN;

-- -------------------------------------------------------------
-- Part 1: 4 SELECT queries in 2 versions
-- -------------------------------------------------------------

-- Query 1: Customers who booked a package to a specific destination.
-- Version A: JOIN
SELECT DISTINCT c.first_name, c.last_name, c.email, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE vp.flight_id IS NOT NULL
  AND d.city = 'Sosnovka';

-- Version B: Nested Sub-Queries with IN
SELECT first_name, last_name, email
FROM CUSTOMERS
WHERE customer_id IN (
    SELECT customer_id
    FROM BOOKINGS
    WHERE package_id IN (
        SELECT package_id
        FROM VACATIONPACKAGES
        WHERE flight_id IS NOT NULL
          AND flight_id IN (
              SELECT flight_id
              FROM FLIGHTS
              WHERE destination_id IN (
                  SELECT destination_id
                  FROM DESTINATIONS
                  WHERE city = 'Sosnovka'
              )
          )
    )
);

-- Query 2: Agents who did not handle any booking.
-- Version A: NOT EXISTS
SELECT a.first_name, a.last_name, a.email
FROM AGENTS a
WHERE NOT EXISTS (
    SELECT 1
    FROM BOOKINGS b
    WHERE b.agent_id = a.agent_id
);

-- Version B: EXCEPT
SELECT first_name, last_name, email
FROM AGENTS
EXCEPT
SELECT a.first_name, a.last_name, a.email
FROM AGENTS a
JOIN BOOKINGS b ON a.agent_id = b.agent_id;

-- Query 3: Hotels whose price per night is higher than the average price
-- of hotels in the same destination.
-- Version A: Sub-query in WHERE
SELECT h.hotel_name, h.price_per_night, d.city
FROM HOTELS h
JOIN DESTINATIONS d ON h.destination_id = d.destination_id
WHERE h.price_per_night > (
    SELECT AVG(h2.price_per_night)
    FROM HOTELS h2
    WHERE h2.destination_id = h.destination_id
);

-- Version B: JOIN with calculated average table
SELECT h.hotel_name, h.price_per_night, d.city
FROM HOTELS h
JOIN DESTINATIONS d ON h.destination_id = d.destination_id
JOIN (
    SELECT destination_id, AVG(price_per_night) AS avg_price
    FROM HOTELS
    GROUP BY destination_id
) AS avg_table
ON h.destination_id = avg_table.destination_id
WHERE h.price_per_night > avg_table.avg_price;

-- Query 4: Customers whose total payments are higher than the average payment.
-- Version A: GROUP BY with HAVING and sub-query
SELECT c.first_name, c.last_name, SUM(p.amount) AS total_spent
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN PAYMENTS p ON b.booking_id = p.booking_id
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.amount) > (
    SELECT AVG(amount)
    FROM PAYMENTS
);

-- Version B: Sub-query in FROM
SELECT t.first_name, t.last_name, t.total_spent
FROM (
    SELECT c.first_name, c.last_name, SUM(p.amount) AS total_spent
    FROM CUSTOMERS c
    JOIN BOOKINGS b ON c.customer_id = b.customer_id
    JOIN PAYMENTS p ON b.booking_id = p.booking_id
    GROUP BY c.customer_id, c.first_name, c.last_name
) AS t
WHERE t.total_spent > (
    SELECT AVG(amount)
    FROM PAYMENTS
);

-- -------------------------------------------------------------
-- Part 2: 4 additional SELECT queries
-- -------------------------------------------------------------

-- 5. Monthly revenue analysis.
SELECT
    EXTRACT(YEAR FROM payment_date) AS year,
    EXTRACT(MONTH FROM payment_date) AS month,
    COUNT(payment_id) AS total_transactions,
    SUM(amount) AS monthly_revenue
FROM PAYMENTS
GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
ORDER BY year DESC, month DESC;

-- 6. Vacation packages with hotels rated 4 or higher and flights not from Israel.
-- Updated only to ignore integrated packages without hotel_id/flight_id.
SELECT vp.package_name, h.hotel_name, h.rating, f.airline, d.country
FROM VACATIONPACKAGES vp
JOIN HOTELS h ON vp.hotel_id = h.hotel_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE vp.hotel_id IS NOT NULL
  AND vp.flight_id IS NOT NULL
  AND h.rating >= 4
  AND f.origin <> 'Israel'
ORDER BY h.rating DESC;

-- 7. Agents whose number of bookings is higher than the average number of bookings.
SELECT a.first_name, a.last_name, COUNT(b.booking_id) AS total_bookings
FROM AGENTS a
JOIN BOOKINGS b ON a.agent_id = b.agent_id
GROUP BY a.agent_id, a.first_name, a.last_name
HAVING COUNT(b.booking_id) > (
    SELECT AVG(booking_count)
    FROM (
        SELECT COUNT(booking_id) AS booking_count
        FROM BOOKINGS
        GROUP BY agent_id
    ) AS sub
);

-- 8. Customers who travel in their birthday month.
-- Updated only to ignore integrated packages without a flight.
SELECT c.first_name, c.last_name, c.birth_date, f.departure_date, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE vp.flight_id IS NOT NULL
  AND c.birth_date IS NOT NULL
  AND EXTRACT(MONTH FROM c.birth_date) = EXTRACT(MONTH FROM f.departure_date);

-- -------------------------------------------------------------
-- Part 3: 3 UPDATE queries and 3 DELETE queries
-- -------------------------------------------------------------

-- UPDATE 1: Increase flight prices to USA destinations by 10%.
UPDATE FLIGHTS
SET price = price * 1.10
WHERE destination_id IN (
    SELECT destination_id
    FROM DESTINATIONS
    WHERE country = 'USA'
);

-- UPDATE 2: Update bookings with unpaid payments to 'Payment Pending'.
UPDATE BOOKINGS
SET status = 'Payment Pending'
WHERE booking_id IN (
    SELECT booking_id
    FROM PAYMENTS
    WHERE payment_status <> 'Paid'
);

-- UPDATE 3: Discount vacation packages that start in winter months.
UPDATE VACATIONPACKAGES
SET price_per_person = price_per_person * 0.9
WHERE EXTRACT(MONTH FROM start_date) IN (12, 1, 2);

-- DELETE 1: Delete payments for bookings from the earliest booking year.
DELETE FROM PAYMENTS
WHERE booking_id IN (
    SELECT b.booking_id
    FROM BOOKINGS b
    WHERE EXTRACT(YEAR FROM b.booking_date) = (
        SELECT MIN(EXTRACT(YEAR FROM booking_date))
        FROM BOOKINGS
    )
);

-- DELETE 2: Delete bookings without a payment.
DELETE FROM BOOKINGS
WHERE booking_id IN (
    SELECT b.booking_id
    FROM BOOKINGS b
    WHERE NOT EXISTS (
        SELECT 1
        FROM PAYMENTS p
        WHERE p.booking_id = b.booking_id
    )
);

-- DELETE 3: Delete vacation packages without bookings.
DELETE FROM VACATIONPACKAGES
WHERE package_id IN (
    SELECT vp.package_id
    FROM VACATIONPACKAGES vp
    WHERE NOT EXISTS (
        SELECT 1
        FROM BOOKINGS b
        WHERE b.package_id = vp.package_id
    )
);

-- Final check after test run, before rollback.
SELECT 'queries_test_finished_successfully' AS status;

ROLLBACK;
