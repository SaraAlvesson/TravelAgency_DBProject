-- 4 שאילתות ה-SELECT הבודדות
--1 מחיר של הרגע האחרון
SELECT 
    d.deal_date, 
    h.hotel_name, 
    r.room_type, 
    r.price_per_night AS original_price,
    ROUND(r.price_per_night * 0.90, 2) AS last_minute_price 
FROM HOTEL h
JOIN ROOM r ON h.hotel_id = r.hotel_id
CROSS JOIN (
    SELECT CURRENT_DATE AS deal_date
    UNION ALL
    SELECT CURRENT_DATE + 1
    UNION ALL
    SELECT CURRENT_DATE + 2
) AS d
WHERE r.availability_status = 'Available'
AND NOT EXISTS (  -- What is not invited and meets the conditions
    SELECT 1 
    FROM RESERVED_IN ri
    JOIN BOOKING b ON ri.BookingID_ = b.BookingID_
    WHERE ri.room_id = r.room_id 
      AND ri.hotel_id = r.hotel_id
      AND d.deal_date BETWEEN b.EnteryDate AND b.EndDate
)
ORDER BY d.deal_date ASC, last_minute_price ASC;


--2 "ההזמנות שלי" - פירוט היסטוריית חופשות
SELECT 
    b.BookingID_, 
    h.hotel_name, 
    d.City, 
    b.EnteryDate, 
    b.EndDate,
    (b.EndDate - b.EnteryDate) AS stay_duration_nights, -- חישוב משך השהות
    p.total_amount,
    b.Status
FROM BOOKING b
JOIN CUSTOMER c ON b.CustomerID_ = c.CustomerID_
JOIN RESERVED_IN ri ON b.BookingID_ = ri.BookingID_
JOIN HOTEL h ON ri.hotel_id = h.hotel_id
JOIN DESTINATION d ON h.DestinationID_ = d.DestinationID_
JOIN PAYMENT p ON b.payment_id = p.payment_id
WHERE c.CustomerID_ = 1 -- one cautumer
ORDER BY b.EnteryDate DESC;


--3
דוח פופולריות במהלך חודש אפריל בכל המלונות לפי סדר
SELECT
h.hotel_name,
r.room_type,
COUNT(b.BookingID_) AS sales_volume
FROM HOTEL h
JOIN ROOM r ON h.hotel_id = r.hotel_id
JOIN RESERVED_IN ri ON r.room_id = ri.room_id AND r.hotel_id = ri.hotel_id
JOIN BOOKING b ON ri.BookingID_ = b.BookingID_
WHERE b.EnteryDate >= '2026-04-01' AND b.EnteryDate <= '2026-04-30' -- Filter for current month
GROUP BY h.hotel_name, r.room_type
ORDER BY sales_volume DESC -- Sort from highest to lowest
--LIMIT 1; -- Retrieve only the first result (best-selling)


--4
---חיפוש שירותים במלונות לפי יעד
--הלקוח מחפש מלונות ביעד מסוים ורוצה לראות את השירותים שהם מציעים (כמו WiFi, ספא וכו').
SELECT 
    h.hotel_name, 
    h.rating, 
    d.City, 
    s.service_name, 
    s.service_description
FROM HOTEL h
JOIN DESTINATION d ON h.DestinationID_ = d.DestinationID_
JOIN SERVICE_HOTEL sh ON h.hotel_id = sh.hotel_id
JOIN SERVICE s ON sh.service_id = s.service_id
WHERE d.City LIKE 'London%' -- Search by city starting with London
ORDER BY h.hotel_name;



--4 שאילתות ב2 אופנים
--שאילתא 1 דרך א
--המלונות שעמדו ביעד כספי לחודש בממוצע
--1a- JOIN + GROUP BY + HAVING
SELECT 
    h.hotel_name,
    SUM(p.total_amount) AS total_revenue
FROM HOTEL h
JOIN (SELECT DISTINCT BookingID_, hotel_id FROM RESERVED_IN) ri ON h.hotel_id = ri.hotel_id
JOIN BOOKING b ON ri.BookingID_ = b.BookingID_
JOIN PAYMENT p ON b.payment_id = p.payment_id
WHERE p.payment_status = 'Completed'
  AND EXTRACT(YEAR FROM p.payment_date) = 2026
  AND EXTRACT(MONTH FROM p.payment_date) = 4
GROUP BY 
    h.hotel_id, 
    h.hotel_name
HAVING SUM(p.total_amount) > 5000
ORDER BY total_revenue DESC;

--שאילתא 1 דרך ב
-- 1b: Common Table Expression (CTE)
WITH HotelMonthlyRevenue AS (
    SELECT 
        ri.hotel_id, 
        SUM(p.total_amount) AS revenue
    FROM (SELECT DISTINCT BookingID_, hotel_id FROM RESERVED_IN) ri
    JOIN BOOKING b ON ri.BookingID_ = b.BookingID_
    JOIN PAYMENT p ON b.payment_id = p.payment_id
    WHERE p.payment_status = 'Completed'
      AND EXTRACT(YEAR FROM p.payment_date) = 2026
      AND EXTRACT(MONTH FROM p.payment_date) = 4
    GROUP BY ri.hotel_id
)
SELECT 
    h.hotel_name, 
    hmr.revenue AS total_revenue
FROM HOTEL h
JOIN HotelMonthlyRevenue hmr ON h.hotel_id = hmr.hotel_id
WHERE hmr.revenue > 5000
ORDER BY total_revenue DESC;

--שאילתא 2 דרך א
--בן אדם הזמין חופש ביולי אוגוסט קודם ולא הזמין חופשה ביולי אוגוסט השנה
--בדרך של NOT EXIST 
-- 2.a - NOT EXISTS
SELECT DISTINCT
    c.CustomerID_,
    c.FirstName,
    c.LastName,
    c.Email,
    c.Phone
FROM CUSTOMER c
JOIN BOOKING b_2025 ON c.CustomerID_ = b_2025.CustomerID_
WHERE EXTRACT(YEAR FROM b_2025.BookingDate) = 2025
  AND EXTRACT(MONTH FROM b_2025.BookingDate) IN (7, 8) 
  AND NOT EXISTS (
      SELECT 1
      FROM BOOKING b_2026
      WHERE b_2026.CustomerID_ = c.CustomerID_
        AND EXTRACT(YEAR FROM b_2026.BookingDate) = 2026
        AND EXTRACT(MONTH FROM b_2026.BookingDate) IN (7, 8)
  )
ORDER BY c.CustomerID_;



--דרך ב
--2.b EXCEPT
SELECT 
    c.CustomerID_,
    c.FirstName,
    c.LastName,
    c.Email,
    c.Phone
FROM CUSTOMER c
JOIN BOOKING b_2025 ON c.CustomerID_ = b_2025.CustomerID_
WHERE EXTRACT(YEAR FROM b_2025.BookingDate) = 2025
  AND EXTRACT(MONTH FROM b_2025.BookingDate) IN (7, 8)

EXCEPT

SELECT 
    c.CustomerID_,
    c.FirstName,
    c.LastName,
    c.Email,
    c.Phone
FROM CUSTOMER c
JOIN BOOKING b_2026 ON c.CustomerID_ = b_2026.CustomerID_
WHERE EXTRACT(YEAR FROM b_2026.BookingDate) = 2026
  AND EXTRACT(MONTH FROM b_2026.BookingDate) IN (7, 8)

ORDER BY CustomerID_;

--שאילתא 3 דרך א
--בדיקה ברבעון הראשון של השנה מי החבילות נופש היוקרתיות ביותר ליעד שלהם
-- 3.Checking for each vacation package whether it is larger than average - ineffective
SELECT 
    tp.PackageID_,
    tp.PackageName,
    d.City,
    tp.Price AS Package_Price,
    -- Displaying the average of the specific target
    (
        SELECT (AVG(tp_inner.Price))
        FROM TRAVELPACKAGE tp_inner
        WHERE tp_inner.DestinationID_ = tp.DestinationID_
    ) AS Destination_Avg_Price,
    tp.StartDate
FROM TRAVELPACKAGE tp
JOIN DESTINATION d ON tp.DestinationID_ = d.DestinationID_
WHERE EXTRACT(YEAR FROM tp.StartDate) = 2025
  AND EXTRACT(MONTH FROM tp.StartDate) IN (1, 2, 3)
  AND tp.Price > (
      SELECT AVG(tp_inner.Price)
      FROM TRAVELPACKAGE tp_inner
      WHERE tp_inner.DestinationID_ = tp.DestinationID_
  )
ORDER BY tp.Price DESC;


--3 דרך ב
--3.b -Using CTE and JOIN, calculate the average in a temporary table and then compare it each time.
WITH DestinationAvgPrice AS (
    -- Calculate the average for each target only once
    SELECT 
        DestinationID_, 
        AVG(Price) AS AvgPrice
    FROM TRAVELPACKAGE
    GROUP BY DestinationID_
)
SELECT 
    tp.PackageID_,
    tp.PackageName,
    d.City,
    tp.Price AS Package_Price,
    dap.AvgPrice AS Destination_Avg_Price, -- from the table
    tp.StartDate
FROM TRAVELPACKAGE tp
JOIN DESTINATION d ON tp.DestinationID_ = d.DestinationID_
JOIN DestinationAvgPrice dap ON tp.DestinationID_ = dap.DestinationID_
WHERE EXTRACT(YEAR FROM tp.StartDate) = 2025
  AND EXTRACT(MONTH FROM tp.StartDate) IN (1, 2, 3)
  AND tp.Price > dap.AvgPrice
ORDER BY tp.Price DESC;


--שאילתא 4 דרך א
--מיהם הלקוחות VIP שבזבזו יותר מהממוצע ללקוח שנתי
-- 4.a - Check for each customer is greater than average
SELECT 
    c.CustomerID_,
    c.FirstName,
    c.LastName,
    SUM(p.total_amount) AS Total_Spent
FROM CUSTOMER c
JOIN BOOKING b ON c.CustomerID_ = b.CustomerID_
JOIN PAYMENT p ON b.payment_id = p.payment_id
WHERE EXTRACT(YEAR FROM p.payment_date) = 2025
  AND p.payment_status = 'Completed'
GROUP BY c.CustomerID_, c.FirstName, c.LastName
HAVING SUM(p.total_amount) > (
    -- average
    SELECT AVG(CustomerTotal)
    FROM (
        SELECT SUM(p2.total_amount) AS CustomerTotal
        FROM BOOKING b2
        JOIN PAYMENT p2 ON b2.payment_id = p2.payment_id
        WHERE EXTRACT(YEAR FROM p2.payment_date) = 2025
          AND p2.payment_status = 'Completed'
        GROUP BY b2.CustomerID_
    ) AS AvgQuery
)
ORDER BY Total_Spent DESC;


--4 דרך ב
--4.b Using CT and JOIN, calculate the average in a temporary table and then compare it each time.
WITH CustomerTotals AS (
    SELECT 
        c.CustomerID_,
        c.FirstName,
        c.LastName,
        SUM(p.total_amount) AS Total_Spent
    FROM CUSTOMER c
    JOIN BOOKING b ON c.CustomerID_ = b.CustomerID_
    JOIN PAYMENT p ON b.payment_id = p.payment_id
    WHERE EXTRACT(YEAR FROM p.payment_date) = 2025
      AND p.payment_status = 'Completed'
    GROUP BY c.CustomerID_, c.FirstName, c.LastName
),
AverageSpend AS (
-- avarge from temp table
    SELECT AVG(Total_Spent) AS Overall_Avg
    FROM CustomerTotals
)
SELECT 
    ct.CustomerID_,
    ct.FirstName,
    ct.LastName,
    ct.Total_Spent,
    ROUND(avg_s.Overall_Avg, 2) AS Year_Average 
FROM CustomerTotals ct
CROSS JOIN AverageSpend avg_s
WHERE ct.Total_Spent > avg_s.Overall_Avg
ORDER BY ct.Total_Spent DESC;



--שאילתות UPDATE
--1 
--עדכון מחיר, הנחה של 5 אחוז לתשלום מי שמזמין חודש או יותר מראש
--befor and after
SELECT p.payment_id, p.total_amount AS amount_before, b.BookingDate, b.EnteryDate
FROM PAYMENT p
JOIN BOOKING b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending' 
  AND (b.EnteryDate - b.BookingDate) >= 30;

-- 2.5% discount on total_amount, for all customers who booked their vacation more than month in advance, and Pending status
UPDATE PAYMENT p
SET total_amount = p.total_amount * 0.95
FROM BOOKING b
WHERE p.payment_id = b.payment_id 
  AND p.payment_status = 'Pending'
  AND (b.EnteryDate - b.BookingDate) >= 30; 
  
  
--עדכון 2
--נתינת 10 אחוז הנחה למי שלא סיים את ההזמנה והוא כבר הזמין 2 חופשות בעבר ושילם עליהם
-- before
SELECT p.payment_id, p.total_amount, b.CustomerID_
FROM PAYMENT p
JOIN BOOKING b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending';

UPDATE PAYMENT p
SET total_amount = p.total_amount * 0.90 
FROM BOOKING b
WHERE p.payment_id = b.payment_id
  AND p.payment_status = 'Pending'
  AND b.CustomerID_ IN (
      SELECT CustomerID_
      FROM BOOKING
      WHERE Status = 'Confirmed'
      GROUP BY CustomerID_
      HAVING COUNT(BookingID_) >= 2
  );

--after
SELECT p.payment_id, p.total_amount, b.CustomerID_
FROM PAYMENT p
JOIN BOOKING b ON p.payment_id = b.payment_id
WHERE p.payment_status = 'Pending';



--עדכון אחרון
--מלונות שהוזמנו יותר מ100 פעמים לעדכן להם את התיאור לתיאור שווה
--before
SELECT h.hotel_id, h.hotel_name, h.description
FROM HOTEL h
WHERE h.hotel_id IN (
    SELECT ri.hotel_id
    FROM RESERVED_IN ri
    GROUP BY ri.hotel_id
    HAVING COUNT(ri.BookingID_) > 100
);


UPDATE HOTEL h
SET description = 'POPULAR CHOICE'
WHERE h.hotel_id IN (
    SELECT ri.hotel_id
    FROM RESERVED_IN ri
    GROUP BY ri.hotel_id
    HAVING COUNT(ri.BookingID_) > 100
);

-- after
SELECT h.hotel_id, h.hotel_name, h.description
FROM HOTEL h
WHERE h.description = 'POPULAR CHOICE';


--3 מחיקות
--מחיקה 1
--מחיקת הזמנות ישנות שלא אושרו
--before and after
SELECT BookingID_, CustomerID_, Status, EnteryDate
FROM BOOKING
WHERE Status != 'Confirmed'
  AND EXTRACT(YEAR FROM EnteryDate) < 2026;
  
--first delete from RESERVED_IN
DELETE FROM RESERVED_IN
WHERE BookingID_ IN (
    SELECT BookingID_
    FROM BOOKING
    WHERE Status != 'Confirmed'
      AND EXTRACT(YEAR FROM EnteryDate) < 2026
);

DELETE FROM BOOKING
WHERE Status != 'Confirmed'
  AND EXTRACT(YEAR FROM EnteryDate) < 2026;
  
  
--מחיקה 2
--מחיקת שירותים שלא משוייכים לאף מלון
--befer and after
SELECT * FROM SERVICE
WHERE service_id NOT IN (
    SELECT DISTINCT service_id 
    FROM SERVICE_HOTEL
);

DELETE FROM SERVICE
WHERE service_id NOT IN (
    SELECT DISTINCT service_id 
    FROM SERVICE_HOTEL
);

--מחיקה 3
--מחיקת חבילות נופש לא רלוונטיות
--before and after
SELECT tp.PackageID_, tp.PackageName, COUNT(b.BookingID_) as total_registrations
FROM TRAVELPACKAGE tp
LEFT JOIN BOOKING b ON tp.PackageID_ = b.PackageID_ --Want all hotels that do not appear in reservations - 0 reservations
JOIN RESERVED_IN ri ON b.BookingID_ = ri.BookingID_
JOIN HOTEL h ON ri.hotel_id = h.hotel_id
WHERE EXTRACT(YEAR FROM tp.StartDate) = 2026
  AND h.rating < 3
GROUP BY tp.PackageID_, tp.PackageName
HAVING COUNT(b.BookingID_) < 10;

DELETE FROM TRAVELPACKAGE
WHERE PackageID_ IN (
    SELECT tp.PackageID_
    FROM TRAVELPACKAGE tp
    LEFT JOIN BOOKING b ON tp.PackageID_ = b.PackageID_
    JOIN RESERVED_IN ri ON b.BookingID_ = ri.BookingID_
    JOIN HOTEL h ON ri.hotel_id = h.hotel_id
    WHERE EXTRACT(YEAR FROM tp.StartDate) = 2026
      AND h.rating < 3
    GROUP BY tp.PackageID_
    HAVING COUNT(b.BookingID_) < 10
);

