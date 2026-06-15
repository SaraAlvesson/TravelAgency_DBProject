SELECT 
    d.deal_date, 
    h.hotel_name, 
    r.room_type, 
    r.price_per_night AS original_price,
    ROUND(r.price_per_night * 0.90, 2) AS last_minute_price 
FROM hotels h
JOIN rooms r ON h.hotel_id = r.hotel_id
CROSS JOIN (
    SELECT CURRENT_DATE AS deal_date
    UNION ALL
    SELECT CURRENT_DATE + 1
    UNION ALL
    SELECT CURRENT_DATE + 2
) AS d
WHERE r.availability_status = 'Available'
AND NOT EXISTS (
    SELECT 1 
    FROM reserved_in ri
    JOIN bookings b ON ri.booking_id = b.booking_id
    WHERE ri.room_id = r.room_id 
      AND ri.hotel_id = r.hotel_id
      AND d.deal_date BETWEEN b.entry_date AND b.end_date
)
ORDER BY d.deal_date ASC, last_minute_price ASC;

SELECT 
    b.booking_id, 
    h.hotel_name, 
    d.city, 
    b.entry_date, 
    b.end_date,
    (b.end_date - b.entry_date) AS stay_duration_nights,
    p.total_amount,
    b.status
FROM bookings b
JOIN customers c ON b.customer_id = c.customer_id
JOIN reserved_in ri ON b.booking_id = ri.booking_id
JOIN hotels h ON ri.hotel_id = h.hotel_id
JOIN destinations d ON h.destination_id = d.destination_id
JOIN payments p ON b.payment_id = p.payment_id
WHERE c.customer_id = 1
ORDER BY b.entry_date DESC;

SELECT
    h.hotel_name,
    r.room_type,
    COUNT(b.booking_id) AS sales_volume
FROM hotels h
JOIN rooms r ON h.hotel_id = r.hotel_id
JOIN reserved_in ri ON r.room_id = ri.room_id AND r.hotel_id = ri.hotel_id
JOIN bookings b ON ri.booking_id = b.booking_id
WHERE b.entry_date >= '2026-04-01'
AND b.entry_date <= '2026-04-30'
GROUP BY h.hotel_name, r.room_type
ORDER BY sales_volume DESC;

SELECT 
    h.hotel_name, 
    h.rating, 
    d.city, 
    s.service_name, 
    s.service_description
FROM hotels h
JOIN destinations d ON h.destination_id = d.destination_id
JOIN service_hotel sh ON h.hotel_id = sh.hotel_id
JOIN services s ON sh.service_id = s.service_id
WHERE d.city LIKE 'London%'
ORDER BY h.hotel_name;

SELECT 
    h.hotel_name,
    SUM(p.total_amount) AS total_revenue
FROM hotels h
JOIN (
    SELECT DISTINCT booking_id, hotel_id 
    FROM reserved_in
) ri ON h.hotel_id = ri.hotel_id
JOIN bookings b ON ri.booking_id = b.booking_id
JOIN payments p ON b.payment_id = p.payment_id
WHERE p.payment_status = 'Completed'
AND EXTRACT(YEAR FROM p.payment_date) = 2026
AND EXTRACT(MONTH FROM p.payment_date) = 4
GROUP BY h.hotel_id, h.hotel_name
HAVING SUM(p.total_amount) > 5000
ORDER BY total_revenue DESC;

WITH HotelMonthlyRevenue AS (
    SELECT 
        ri.hotel_id, 
        SUM(p.total_amount) AS revenue
    FROM (
        SELECT DISTINCT booking_id, hotel_id 
        FROM reserved_in
    ) ri
    JOIN bookings b ON ri.booking_id = b.booking_id
    JOIN payments p ON b.payment_id = p.payment_id
    WHERE p.payment_status = 'Completed'
    AND EXTRACT(YEAR FROM p.payment_date) = 2026
    AND EXTRACT(MONTH FROM p.payment_date) = 4
    GROUP BY ri.hotel_id
)
SELECT 
    h.hotel_name, 
    hmr.revenue AS total_revenue
FROM hotels h
JOIN HotelMonthlyRevenue hmr ON h.hotel_id = hmr.hotel_id
WHERE hmr.revenue > 5000
ORDER BY total_revenue DESC;

SELECT DISTINCT
    c.customer_id,
    c.first_name,
    c.last_name,
    c.email,
    c.phone
FROM customers c
JOIN bookings b_2025 ON c.customer_id = b_2025.customer_id
WHERE EXTRACT(YEAR FROM b_2025.booking_date) = 2025
AND EXTRACT(MONTH FROM b_2025.booking_date) IN (7, 8)
AND NOT EXISTS (
    SELECT 1
    FROM bookings b_2026
    WHERE b_2026.customer_id = c.customer_id
    AND EXTRACT(YEAR FROM b_2026.booking_date) = 2026
    AND EXTRACT(MONTH FROM b_2026.booking_date) IN (7, 8)
)
ORDER BY c.customer_id;

SELECT 
    c.customer_id,
    c.first_name,
    c.last_name,
    c.email,
    c.phone
FROM customers c
JOIN bookings b_2025 ON c.customer_id = b_2025.customer_id
WHERE EXTRACT(YEAR FROM b_2025.booking_date) = 2025
AND EXTRACT(MONTH FROM b_2025.booking_date) IN (7, 8)

EXCEPT

SELECT 
    c.customer_id,
    c.first_name,
    c.last_name,
    c.email,
    c.phone
FROM customers c
JOIN bookings b_2026 ON c.customer_id = b_2026.customer_id
WHERE EXTRACT(YEAR FROM b_2026.booking_date) = 2026
AND EXTRACT(MONTH FROM b_2026.booking_date) IN (7, 8)

ORDER BY customer_id;

SELECT 
    vp.package_id,
    vp.package_name,
    d.city,
    vp.price_per_person AS package_price,
    (
        SELECT AVG(vp_inner.price_per_person)
        FROM vacationpackages vp_inner
        WHERE vp_inner.destination_id = vp.destination_id
    ) AS destination_avg_price,
    vp.start_date
FROM vacationpackages vp
JOIN destinations d ON vp.destination_id = d.destination_id
WHERE EXTRACT(YEAR FROM vp.start_date) = 2025
AND EXTRACT(MONTH FROM vp.start_date) IN (1, 2, 3)
AND vp.price_per_person > (
    SELECT AVG(vp_inner.price_per_person)
    FROM vacationpackages vp_inner
    WHERE vp_inner.destination_id = vp.destination_id
)
ORDER BY vp.price_per_person DESC;

WITH DestinationAvgPrice AS (
    SELECT 
        destination_id, 
        AVG(price_per_person) AS avg_price
    FROM vacationpackages
    GROUP BY destination_id
)
SELECT 
    vp.package_id,
    vp.package_name,
    d.city,
    vp.price_per_person AS package_price,
    dap.avg_price AS destination_avg_price,
    vp.start_date
FROM vacationpackages vp
JOIN destinations d ON vp.destination_id = d.destination_id
JOIN DestinationAvgPrice dap ON vp.destination_id = dap.destination_id
WHERE EXTRACT(YEAR FROM vp.start_date) = 2025
AND EXTRACT(MONTH FROM vp.start_date) IN (1, 2, 3)
AND vp.price_per_person > dap.avg_price
ORDER BY vp.price_per_person DESC;

SELECT 
    c.customer_id,
    c.first_name,
    c.last_name,
    SUM(p.total_amount) AS total_spent
FROM customers c
JOIN bookings b ON c.customer_id = b.customer_id
JOIN payments p ON b.payment_id = p.payment_id
WHERE EXTRACT(YEAR FROM p.payment_date) = 2025
AND p.payment_status = 'Completed'
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.total_amount) > (
    SELECT AVG(customer_total)
    FROM (
        SELECT SUM(p2.total_amount) AS customer_total
        FROM bookings b2
        JOIN payments p2 ON b2.payment_id = p2.payment_id
        WHERE EXTRACT(YEAR FROM p2.payment_date) = 2025
        AND p2.payment_status = 'Completed'
        GROUP BY b2.customer_id
    ) AS avg_query
)
ORDER BY total_spent DESC;

WITH CustomerTotals AS (
    SELECT 
        c.customer_id,
        c.first_name,
        c.last_name,
        SUM(p.total_amount) AS total_spent
    FROM customers c
    JOIN bookings b ON c.customer_id = b.customer_id
    JOIN payments p ON b.payment_id = p.payment_id
    WHERE EXTRACT(YEAR FROM p.payment_date) = 2025
    AND p.payment_status = 'Completed'
    GROUP BY c.customer_id, c.first_name, c.last_name
),
AverageSpend AS (
    SELECT AVG(total_spent) AS overall_avg
    FROM CustomerTotals
)
SELECT 
    ct.customer_id,
    ct.first_name,
    ct.last_name,
    ct.total_spent,
    ROUND(avg_s.overall_avg, 2) AS year_average
FROM CustomerTotals ct
CROSS JOIN AverageSpend avg_s
WHERE ct.total_spent > avg_s.overall_avg
ORDER BY ct.total_spent DESC;

SELECT 
    p.payment_id, 
    p.total_amount AS amount_before, 
    b.booking_date, 
    b.entry_date
FROM payments p
JOIN bookings b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending'
AND (b.entry_date - b.booking_date) >= 30;

UPDATE payments p
SET total_amount = p.total_amount * 0.95
FROM bookings b
WHERE p.payment_id = b.payment_id
AND p.payment_status = 'Pending'
AND (b.entry_date - b.booking_date) >= 30;

SELECT 
    p.payment_id, 
    p.total_amount, 
    b.customer_id
FROM payments p
JOIN bookings b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending';

UPDATE payments p
SET total_amount = p.total_amount * 0.90
FROM bookings b
WHERE p.payment_id = b.payment_id
AND p.payment_status = 'Pending'
AND b.customer_id IN (
    SELECT customer_id
    FROM bookings
    WHERE status = 'Confirmed'
    GROUP BY customer_id
    HAVING COUNT(booking_id) >= 2
);

SELECT 
    p.payment_id, 
    p.total_amount, 
    b.customer_id
FROM payments p
JOIN bookings b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending';

SELECT 
    h.hotel_id, 
    h.hotel_name, 
    h.description
FROM hotels h
WHERE h.hotel_id IN (
    SELECT ri.hotel_id
    FROM reserved_in ri
    GROUP BY ri.hotel_id
    HAVING COUNT(ri.booking_id) > 100
);

UPDATE hotels h
SET description = 'POPULAR CHOICE'
WHERE h.hotel_id IN (
    SELECT ri.hotel_id
    FROM reserved_in ri
    GROUP BY ri.hotel_id
    HAVING COUNT(ri.booking_id) > 100
);

SELECT 
    h.hotel_id, 
    h.hotel_name, 
    h.description
FROM hotels h
WHERE h.description = 'POPULAR CHOICE';

SELECT 
    booking_id, 
    customer_id, 
    status, 
    entry_date
FROM bookings
WHERE status != 'Confirmed'
AND EXTRACT(YEAR FROM entry_date) < 2026;

DELETE FROM reserved_in
WHERE booking_id IN (
    SELECT booking_id
    FROM bookings
    WHERE status != 'Confirmed'
    AND EXTRACT(YEAR FROM entry_date) < 2026
);

DELETE FROM bookings
WHERE status != 'Confirmed'
AND EXTRACT(YEAR FROM entry_date) < 2026;

SELECT *
FROM services
WHERE service_id NOT IN (
    SELECT DISTINCT service_id
    FROM service_hotel
);

DELETE FROM services
WHERE service_id NOT IN (
    SELECT DISTINCT service_id
    FROM service_hotel
);

SELECT 
    vp.package_id, 
    vp.package_name, 
    COUNT(b.booking_id) AS total_registrations
FROM vacationpackages vp
LEFT JOIN bookings b ON vp.package_id = b.package_id
JOIN reserved_in ri ON b.booking_id = ri.booking_id
JOIN hotels h ON ri.hotel_id = h.hotel_id
WHERE EXTRACT(YEAR FROM vp.start_date) = 2026
AND h.rating < 3
GROUP BY vp.package_id, vp.package_name
HAVING COUNT(b.booking_id) < 10;

DELETE FROM vacationpackages
WHERE package_id IN (
    SELECT vp.package_id
    FROM vacationpackages vp
    LEFT JOIN bookings b ON vp.package_id = b.package_id
    JOIN reserved_in ri ON b.booking_id = ri.booking_id
    JOIN hotels h ON ri.hotel_id = h.hotel_id
    WHERE EXTRACT(YEAR FROM vp.start_date) = 2026
    AND h.rating < 3
    GROUP BY vp.package_id
    HAVING COUNT(b.booking_id) < 10
);