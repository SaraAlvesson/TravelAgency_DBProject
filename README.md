# Travel Agency Database Project

##  Stage 1

##  Students
- Esther Rivka Kravitz  (ID: 642666739)
- Sara Alvesson (ID: 328958186)

## Table of Contents

- Project Overview
- System Screens
- Database Design
- ERD
- DSD
- Database Structure
- Data Insertion Methods
- Backup

---

# Project Overview
This project is a database system for managing a travel agency.
It stores information about destinations, flights, hotels, vacation packages, and payments.

---

#  System Screens
Designed using Google AI Studio.

Includes:
- Destinations screen
  ![Destinations](DBProject_328958186_642666739/Stage_1/Screens/UI_Screens/Explore_Destinations.png)
- Deal details
  ![Deal Details](DBProject_328958186_642666739/Stage_1/Screens/UI_Screens/Deal_Details.png)
- Traveler information
  ![Traveler Information](DBProject_328958186_642666739/Stage_1/Screens/UI_Screens/Traveler_Information.png)
- Payments
  ![Payments](DBProject_328958186_642666739/Stage_1/Screens/UI_Screens/Payments.png)


📎 Link to project:


---

#  Database Design

## ERD
![ERD](DBProject_328958186_642666739/Stage_1/ERD/ERD.png)

## DSD
![DSD](DBProject_328958186_642666739/Stage_1/DSD/DSD.png)
---

# Database Structure
Main tables:
- Destinations
- Flights
- Hotels
- VacationPackages
- Payments

The system uses relationships between tables and includes DATE fields where needed.

---

#  Data Insertion Methods
We used 3 methods:

1. SQL INSERT scripts

2. Python data generation

3. External Tool (Mockaroo Website)
![Mockaroo](DBProject_328958186_642666739/Stage_1/Screens/Mockaroo.png)
---

#  Backup
A full database backup was created and tested successfully.
![Backup](DBProject_328958186_642666739/Stage_1/Screens/Restore&Backup.png)
![Backup](DBProject_328958186_642666739/Stage_1/Screens/Restore&Backup1.png)

File:
Backup_24032026.backup


---

# Stage 2 – Queries and Constraints

## Project Overview – Stage 2

In this stage, we performed querying operations on the database.
The goal was to extract meaningful information using advanced SQL queries, and to improve data integrity using constraints and indexes.

The queries were designed according to the system screens, so they can later be integrated into the application interface.

---

## SELECT Queries

### SELECT 1 – Version 1

**Description:**
This query finds customers who booked a vacation package to Paris.  
It joins Customers, Bookings, VacationPackages, Flights and Destinations, and displays useful customer details for the GUI.

**Query:**

```sql
SELECT DISTINCT c.first_name, c.last_name, c.email, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE d.city = 'Lyon';
```

**Execution:**
  ![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_1A.png)
**Result:**

![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_1A.png)


### SELECT 1 – Version 2

**Description:**
Same goal using a different SQL approach.

**Query:**
```sql
SELECT first_name, last_name, email FROM CUSTOMERS
WHERE customer_id IN (
    SELECT customer_id FROM BOOKINGS WHERE package_id IN (
        SELECT package_id FROM VACATIONPACKAGES WHERE flight_id IN (
            SELECT flight_id FROM FLIGHTS WHERE destination_id IN (
                SELECT destination_id FROM DESTINATIONS WHERE city = 'Lyon'
            )
        )
    )
);
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_1B.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_1B.png)

**Efficiency Comparison:**
Version 1 is more efficient because it uses (JOIN / index usage / פחות סריקות).
Version 2 uses (subquery / nested query) which may be slower.

---
### SELECT 2 – Version 1

**Description:**
Identifies customers who have made a high-value payment (>100) using the EXISTS operator for better performance.

**Query:**

```sql
SELECT c.customer_id, c.first_name, c.last_name
FROM customers c
WHERE EXISTS (
    SELECT 1 FROM bookings b 
    JOIN payments p ON b.booking_id = p.booking_id
    WHERE b.customer_id = c.customer_id AND p.amount > 100
)
ORDER BY c.customer_id;


```

**Execution:**
  ![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_2A.png)
**Result:**

![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_2A.png)

### SELECT 2 – Version 2

**Description:**
Same goal using a different SQL approach.

**Query:**
```sql
SELECT DISTINCT c.customer_id, c.first_name, c.last_name
FROM customers c
JOIN bookings b ON c.customer_id = b.customer_id
JOIN payments p ON b.booking_id = p.booking_id
WHERE p.amount > 100
ORDER BY c.customer_id;
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_2B.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_2B.png)

**Efficiency Comparison:**
Version 1 (EXISTS) is more efficient because it stops searching as soon as it finds the first match for a customer (short-circuiting), while Version 2 must process all records and then perform a sort/filter to remove duplicates.
---


### SELECT 3 – Version 1

**Description:**
Description: Retrieves hotels priced higher than the average price within their specific destination.

**Query:**

```sql

SQL
SELECT h.hotel_name, h.price_per_night, d.city
FROM hotels h
JOIN destinations d ON h.destination_id = d.destination_id
WHERE h.price_per_night > (
    SELECT AVG(price_per_night) FROM hotels h2 WHERE h2.destination_id = h.destination_id
)
ORDER BY h.price_per_night DESC, h.hotel_name ASC;
```

**Execution:**
  ![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_3A.png)
**Result:**

![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_3A.png)

### SELECT 3 – Version 2

**Description:**
Same goal using a different SQL approach.

**Query:**
```sql
SELECT h.hotel_name, h.price_per_night, d.city
FROM hotels h
JOIN destinations d ON h.destination_id = d.destination_id
JOIN (
    SELECT destination_id, AVG(price_per_night) as avg_price 
    FROM hotels 
    GROUP BY destination_id
) as avg_table ON h.destination_id = avg_table.destination_id
WHERE h.price_per_night > avg_table.avg_price
ORDER BY h.price_per_night DESC, h.hotel_name ASC;
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_3B.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_3B.png)

**Efficiency Comparison:**
Version 2 is more efficient as it calculates the average per destination once, whereas the correlated sub-query in Version 1 runs for every single row in the Hotels table.
### SELECT 4 – Version 1

**Description:**
Finds customers whose total spending exceeds the overall average transaction amount in the system.

**Query:**

```sql
SELECT c.first_name, c.last_name, SUM(p.amount) as total_spent
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN PAYMENTS p ON b.booking_id = p.booking_id
GROUP BY c.customer_id, c.first_name, c.last_name
HAVING SUM(p.amount) > (SELECT AVG(amount) FROM PAYMENTS);

```

**Execution:**
  ![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_4A.png)
**Result:**

![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_4A.png)

### SELECT 4 – Version 2

**Description:**
Same goal using a different SQL approach.

**Query:**
```sql
SELECT t.first_name, t.last_name, t.total_spent
FROM (
    SELECT c.first_name, c.last_name, SUM(p.amount) as total_spent
    FROM CUSTOMERS c
    JOIN BOOKINGS b ON c.customer_id = b.customer_id
    JOIN PAYMENTS p ON b.booking_id = p.booking_id
    GROUP BY c.customer_id, c.first_name, c.last_name
) as t
WHERE t.total_spent > (SELECT AVG(amount) FROM PAYMENTS);
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_4B.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_4B.png)

**Efficiency Comparison:**
Version 1 is typically faster as the HAVING clause filters data during the aggregation process, whereas Version 2 creates an intermediate result set before filtering.

### SELECT 5

**Description:**
Calculates the total number of transactions and monthly revenue by extracting Year and Month from the payment date.

**Query:**
```sql
SELECT EXTRACT(YEAR FROM payment_date) as Year, EXTRACT(MONTH FROM payment_date) as Month,
       COUNT(payment_id) as total_transactions, SUM(amount) as monthly_revenue
FROM PAYMENTS
GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
ORDER BY Year DESC, Month DESC;
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_5.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_5.png)
### SELECT 6

**Description:**

Lists popular vacation packages featuring hotels with 4+ stars and flights originating outside of Israel.
**Query:**
```sql
SELECT vp.package_name, h.hotel_name, h.rating, f.airline, d.country
FROM VACATIONPACKAGES vp
JOIN HOTELS h ON vp.hotel_id = h.hotel_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE h.rating >= 4 AND f.origin <> 'Israel'
ORDER BY h.rating DESC;
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_6.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_6.png)
### SELECT 7

**Description:**

Identifies agents who have managed more bookings than the average number of bookings per agent.

**Query:**
```sql
SELECT a.first_name, a.last_name, COUNT(b.booking_id) as total_bookings
FROM AGENTS a
JOIN BOOKINGS b ON a.agent_id = b.agent_id
GROUP BY a.agent_id, a.first_name, a.last_name
HAVING COUNT(b.booking_id) > (
    SELECT AVG(booking_count) FROM (SELECT COUNT(booking_id) as booking_count FROM BOOKINGS GROUP BY agent_id) as sub
);
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_7.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_7.png)
### SELECT 8

**Description:**

Identifies customers who are flying during their birthday month for marketing promotions.
**Query:**
```sql
SELECT c.first_name, c.last_name, c.birth_date, f.departure_date, d.city
FROM CUSTOMERS c
JOIN BOOKINGS b ON c.customer_id = b.customer_id
JOIN VACATIONPACKAGES vp ON b.package_id = vp.package_id
JOIN FLIGHTS f ON vp.flight_id = f.flight_id
JOIN DESTINATIONS d ON f.destination_id = d.destination_id
WHERE EXTRACT(MONTH FROM c.birth_date) = EXTRACT(MONTH FROM f.departure_date);
```
**Execution:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectCode_8.png)

**Result:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Select/SelectTable_8.png)

---

---

## UPDATE Queries

### UPDATE 1 – Increase flight prices to United States by 10%

**Description:**
השאילתה מעדכנת את מחיר כל הטיסות ליעדים בארצות הברית ומעלה את המחיר ב־10%.

**Query:**

```sql
UPDATE FLIGHTS
SET price = price * 1.10
WHERE destination_id IN (
    SELECT destination_id
    FROM DESTINATIONS
    WHERE country = 'United States'
);
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

### UPDATE 2 – Mark unpaid bookings as Payment Pending

**Description:**  
השאילתה מעדכנת סטטוס הזמנות שלא בוצע עבורן תשלום תקין ל־Payment Pending.  
המטרה היא לסמן הזמנות שדורשות טיפול נוסף לפני אישור סופי, למשל הזמנות עם תשלום Pending, Failed או Refunded.

**Query:**

```sql
UPDATE BOOKINGS
SET status = 'Payment Pending'
WHERE booking_id IN (
    SELECT booking_id
    FROM PAYMENTS
    WHERE payment_status <> 'Paid'
);
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

### UPDATE 3 – Apply discount to winter vacation packages

**Description:**
השאילתה נותנת הנחה של 10% לחבילות נופש שמתחילות בחודשי החורף.

**Query:**

```sql
UPDATE VACATIONPACKAGES
SET price_per_person = price_per_person * 0.9
WHERE EXTRACT(MONTH FROM start_date) IN (12, 1, 2);
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

## DELETE Queries

### DELETE 1 – Delete payments for bookings from the earliest year

**Description:**  
השאילתה מוחקת תשלומים ששייכים להזמנות מהשנה המוקדמת ביותר שקיימת במערכת.  
השאילתה משתמשת בתת־שאילתה כדי למצוא את השנה המינימלית בטבלת BOOKINGS, ובפונקציית EXTRACT כדי לפרק את תאריך ההזמנה לפי שנה.

**Query:**

```sql
DELETE FROM PAYMENTS
WHERE booking_id IN (
    SELECT b.booking_id
    FROM BOOKINGS b
    WHERE EXTRACT(YEAR FROM b.booking_date) = (
        SELECT MIN(EXTRACT(YEAR FROM booking_date))
        FROM BOOKINGS
    )
);
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

### DELETE 2 – Delete bookings without payments

**Description:**  
השאילתה מוחקת הזמנות שלא שויך אליהן אף תשלום.  
השאילתה משתמשת ב־NOT EXISTS ובתת־שאילתה כדי לבדוק אילו הזמנות אינן מופיעות בטבלת PAYMENTS.

**Query:**

```sql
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
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

### DELETE 3 – Delete vacation packages without bookings

**Description:**  
השאילתה מוחקת חבילות נופש שלא שויכה אליהן אף הזמנה.  
השאילתה משתמשת ב־NOT EXISTS ובתת־שאילתה כדי לבדוק אילו חבילות אינן מופיעות בטבלת BOOKINGS.

**Query:**

```sql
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
```

**Before:**
צילום

**Execution:**
צילום

**After:**
צילום

---

## Constraints

### Constraint 1 – Payment Method

**Description:**
האילוץ מגביל את שיטת התשלום לערכים תקינים בלבד: כרטיס אשראי, מזומן, PayPal או העברה בנקאית.

**Query:**

```sql
ALTER TABLE Payments
ADD CONSTRAINT chk_payment_method
CHECK (payment_method IN ('Credit Card', 'Cash', 'PayPal', 'Bank Transfer'));
```

**Test – Expected Error:**
צילום

---

### Constraint 2 – Hotel Rating

**Description:**
האילוץ מוודא שדירוג מלון יהיה בין 1 ל־5 בלבד.

**Query:**

```sql
ALTER TABLE Hotels
ADD CONSTRAINT chk_hotel_rating
CHECK (rating >= 1 AND rating <= 5);
```

**Test – Expected Error:**
צילום

---

### Constraint 3 – Flight Dates

**Description:**
 אילוץ שמוודא שתאריך החזרה אינו מוקדם מתאריך היציאה.

**Query:**

```sql
ALTER TABLE Flights
ADD CONSTRAINT chk_flight_dates
CHECK (return_date >= departure_date);
```

**Test – Expected Error:**
צילום

---

## ROLLBACK and COMMIT

### ROLLBACK Example

**Description:**
בדוגמה זו מתבצע עדכון זמני למחירי המלונות. לאחר מכן מופעלת פקודת ROLLBACK כדי לבטל את השינוי ולהחזיר את הנתונים למצב הקודם.

**Query:**

```sql
BEGIN;

UPDATE Hotels
SET price_per_night = price_per_night + 5000;

SELECT * FROM Hotels LIMIT 3;

ROLLBACK;

SELECT * FROM Hotels LIMIT 3;
```

**Before:**
צילום

**After UPDATE:**
צילום

**ROLLBACK:**
צילום

**After ROLLBACK:**
צילום

---

### COMMIT Example

**Description:**
בדוגמה זו מתבצע עדכון לדירוג של שלושת המלונות הראשונים. לאחר מכן מופעלת פקודת COMMIT כדי לשמור את השינוי בבסיס הנתונים.

**Query:**

```sql
BEGIN;

UPDATE Hotels
SET rating = 5
WHERE hotel_id <= 3;

SELECT * FROM Hotels WHERE hotel_id <= 3;

COMMIT;

SELECT * FROM Hotels WHERE hotel_id <= 3;
```

**Before:**
צילום

**After UPDATE:**
צילום

**COMMIT:**
צילום

**After COMMIT:**
צילום
---

## Indexes

### Index 1 – Customer Phone

**Description:**
האינדקס נועד לשפר חיפוש לקוחות לפי מספר טלפון. לפני הוספת האינדקס נדרשה סריקה מלאה של הטבלה, ולאחר הוספתו ניתן לבצע חיפוש יעיל יותר לפי phone.

**Query:**
```sql
CREATE INDEX idx_customer_phone ON CUSTOMERS(phone);
```

**Before – Execution Time:**
צילום (Seq Scan)

**After – Execution Time:**
צילום (Index Scan)

**Explanation:**
לפני יצירת האינדקס בוצעה סריקה מלאה של הטבלה (Seq Scan), כלומר מעבר על כל הרשומות.  
לאחר יצירת האינדקס בוצע Index Scan, שמאפשר גישה מהירה לרשומות לפי מספר טלפון, ולכן זמן הריצה השתפר משמעותית.

---

### Index 2 – Payment by Booking

**Description:**
האינדקס נועד לשפר חיפוש תשלומים לפי מזהה הזמנה (booking_id), למשל לצורך הצגת כל התשלומים של הזמנה מסוימת במערכת.

**Query:**
```sql
CREATE INDEX idx_payment_booking ON PAYMENTS(booking_id);
```

**Before – Execution Time:**
צילום (Seq Scan)

**After – Execution Time:**
צילום (Index Scan)

**Explanation:**
לפני יצירת האינדקס בוצעה סריקה מלאה של הטבלה (Seq Scan).
לאחר יצירת האינדקס המערכת משתמשת ב־Index Scan כדי למצוא תשלומים לפי booking_id בצורה מהירה ויעילה יותר, תוך בדיקה של פחות שורות ושיפור זמן הריצה.

---

### Index 3 – Vacation Package Price

**Description:**
האינדקס נועד לשפר סינון חבילות נופש לפי מחיר לאדם.

**Query:**
```sql
CREATE INDEX idx_package_price ON VacationPackages(price_per_person);
```

**Before – Execution Time:**
צילום (Seq Scan)

**After – Execution Time:**
צילום (Index Scan)

**Explanation:**
לפני יצירת האינדקס בוצעה סריקה מלאה של הטבלה (Seq Scan).  
לאחר יצירת האינדקס ניתן לבצע חיפוש וסינון לפי מחיר בצורה יעילה יותר באמצעות Index Scan, מה שמקצר את זמן הריצה של השאילתות.

---

## Summary – Stage 2

In this stage, we implemented complex SQL queries, update queries, delete queries, constraints, indexes, and transaction control using ROLLBACK and COMMIT.

The constraints improve data integrity and prevent invalid values from being inserted into the database.

The indexes improve query performance for common search fields such as customer email, flight date, and vacation package price.

The ROLLBACK and COMMIT examples demonstrate control over database transactions and show how changes can either be cancelled or saved permanently.
