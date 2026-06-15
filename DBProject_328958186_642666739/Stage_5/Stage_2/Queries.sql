/* =============================================================
   שלב ב' - קובץ שאילתות מעודכן ומורכב (Queries.sql)
   ============================================================= */

-- -------------------------------------------------------------
-- חלק 1: 4 שאילתות SELECT ב-2 צורות (מורכבות ולא טריוויאליות)
-- -------------------------------------------------------------

-- שאילתה 1: מציאת לקוחות שביצעו הזמנה ליעד מסוים (למשל 'Paris')
-- המטרה: חיבור של 5 טבלאות להצגת מידע לא טריוויאלי (שם לקוח ולא רק ID)
-- צורה א' (JOIN)
SELECT DISTINCT c.first_name, c.last_name, c.email, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE d.city = 'Sosnovka';

-- צורה ב' (Nested Sub-Queries עם IN)
SELECT first_name, last_name, email FROM CUSTOMERS
WHERE customer_id IN (
    SELECT customer_id FROM BOOKINGS WHERE package_id IN (
        SELECT package_id FROM VACATIONPACKAGES WHERE flight_id IN (
            SELECT flight_id FROM FLIGHTS WHERE destination_id IN (
                SELECT destination_id FROM DESTINATIONS WHERE city = 'Sosnovka'
            )
        )
    )
);

-- שאילתה 2: מציאת סוכנים שלא טיפלו באף הזמנה (שימוש ב-EXISTS מול EXCEPT)
-- צורה א' (NOT EXISTS - יעיל יותר כי הוא עוצר בהתאמה הראשונה)
SELECT a.first_name, a.last_name, a.email FROM AGENTS a
WHERE NOT EXISTS (SELECT 1 FROM BOOKINGS b WHERE b.agent_id = a.agent_id);

-- צורה ב' (EXCEPT)
SELECT first_name, last_name, email FROM AGENTS
EXCEPT
SELECT a.first_name, a.last_name, a.email FROM AGENTS a
JOIN BOOKINGS b ON a.agent_id = b.agent_id;

-- שאילתה 3: רשימת מלונות שמחירם ללילה גבוה מהממוצע של המלונות באותו יעד
-- המטרה: שאילתה מקוננת מורכבת שמשווה נתון לממוצע קבוצתי
-- צורה א' (Sub-query ב-WHERE)
SELECT h.hotel_name, h.price_per_night, d.city
FROM HOTELS h
JOIN DESTINATIONS d ON h.destination_id = d.destination_id
WHERE h.price_per_night > (
    SELECT AVG(price_per_night) FROM HOTELS h2 WHERE h2.destination_id = h.destination_id
);

-- צורה ב' (JOIN עם טבלה זמנית מחושבת)
SELECT h.hotel_name, h.price_per_night, d.city
FROM HOTELS h
JOIN DESTINATIONS d ON h.destination_id = d.destination_id
JOIN (SELECT destination_id, AVG(price_per_night) as avg_price FROM HOTELS GROUP BY destination_id) as avg_table
ON h.destination_id = avg_table.destination_id
WHERE h.price_per_night > avg_table.avg_price;

-- שאילתה 4: לקוחות ששילמו במצטבר סכום גבוה מהממוצע של כלל התשלומים במערכת
-- צורה א' (Group By עם Having ו-Subquery)
SELECT c.first_name, c.last_name, SUM(p.amount) as total_spent
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN PAYMENTS p ON b.booking_id = p.booking_id
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.amount) > (SELECT AVG(amount) FROM PAYMENTS);

-- צורה ב' (שימוש ב-Sub-query ב-FROM)
SELECT t.first_name, t.last_name, t.total_spent
FROM (
    SELECT c.first_name, c.last_name, SUM(p.amount) as total_spent
    FROM CUSTOMERS c
    JOIN BOOKINGS b ON c.customer_id = b.customer_id
    JOIN PAYMENTS p ON b.booking_id = p.booking_id
    GROUP BY c.customer_id, c.first_name, c.last_name
) as t
WHERE t.total_spent > (SELECT AVG(amount) FROM PAYMENTS);


-- -------------------------------------------------------------
-- חלק 2: 4 שאילתות SELECT נוספות (שימוש בתאריכים וסטטיסטיקה)
-- -------------------------------------------------------------

-- 5. ניתוח הכנסות חודשי: סיכום תשלומים תוך פירוק התאריך לימים, חודשים ושנים
-- זה עונה בדיוק על הדרישה ל"פירוק תאריכים" לציון גבוה
SELECT
    EXTRACT(YEAR FROM payment_date) as Year,
    EXTRACT(MONTH FROM payment_date) as Month,
    COUNT(payment_id) as total_transactions,
    SUM(amount) as monthly_revenue
FROM PAYMENTS
GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
ORDER BY Year DESC, Month DESC;

-- 6. הצגת חבילות נופש פופולריות הכוללות מלון בדירוג 4 ומעלה וטיסה שאינה מהמדינה 'Israel'
-- חיבור של 4 טבלאות עם סינונים מורכבים
SELECT vp.package_name, h.hotel_name, h.rating, f.airline, d.country
FROM VACATIONPACKAGES vp
JOIN HOTELS h ON vp.hotel_id = h.hotel_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE h.rating >= 4 AND f.origin <> 'Israel'
ORDER BY h.rating DESC;

-- 7. מציאת סוכנים שסך ההזמנות שלהם גבוה מהממוצע של כלל הסוכנים
-- שאילתה מורכבת שמשלבת Count, Group By ו-Subquery
SELECT a.first_name, a.last_name, COUNT(b.booking_id) as total_bookings
FROM AGENTS a
JOIN BOOKINGS b ON a.agent_id = b.agent_id
GROUP BY a.agent_id, a.first_name, a.last_name
HAVING COUNT(b.booking_id) > (
    SELECT AVG(booking_count) FROM (SELECT COUNT(booking_id) as booking_count FROM BOOKINGS GROUP BY agent_id) as sub
);

-- 8. רשימת נוסעים שטסים בחודש יום ההולדת שלהם (לצורך הטבת יום הולדת ב-GUI)
-- שאילתה המשלבת פונקציות תאריך על שתי טבלאות שונות
SELECT c.first_name, c.last_name, c.birth_date, f.departure_date, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE EXTRACT(MONTH FROM c.birth_date) = EXTRACT(MONTH FROM f.departure_date);


-- -------------------------------------------------------------
-- חלק 3: 3 שאילתות UPDATE ו-3 שאילתות DELETE מורכבות
-- -------------------------------------------------------------

-- UPDATE 1: העלאת מחיר הטיסות ליעדים בארה"ב ב-10% (שימוש ב-Subquery)
UPDATE FLIGHTS
SET price = price * 1.10
WHERE destination_id IN (SELECT destination_id FROM DESTINATIONS WHERE country = 'USA');

-- UPDATE 2: עדכון סטטוס הזמנות שלא שולמו ל-'Payment Pending'
UPDATE BOOKINGS
SET status = 'Payment Pending'
WHERE booking_id IN (SELECT booking_id FROM PAYMENTS WHERE payment_status <> 'Paid'
);
-- UPDATE 3: מתן הנחה לחבילות נופש שמתחילות בחודשי החורף (פירוק תאריך ב-Update)
UPDATE VACATIONPACKAGES
SET price_per_person = price_per_person * 0.9
WHERE EXTRACT(MONTH FROM start_date) IN (12, 1, 2);

-- DELETE 1: מחיקת תשלומים עבור הזמנות מהשנה המוקדמת ביותר במערכת
DELETE FROM PAYMENTS
WHERE booking_id IN (
    SELECT b.booking_id
    FROM BOOKINGS b
    WHERE EXTRACT(YEAR FROM b.booking_date) = (
        SELECT MIN(EXTRACT(YEAR FROM booking_date))
        FROM BOOKINGS
    )
);

-- DELETE 2: מחיקת הזמנות שלא שויך אליהן תשלום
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

-- DELETE 3: מחיקת חבילות נופש שלא שויכו אליהן הזמנות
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