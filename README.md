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

### UPDATE 1

**Description:**


**Query:**

```sql
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/First/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/First/B.png)
**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/First/C.png)

---

### UPDATE 2

**Description:**


**Query:**

```sql
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Second/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Second/B.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Second/B.png)

### UPDATE 3

**Description:**


**Query:**

```sql
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Third/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Third/B.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Update/Third/C.png)
---

## DELETE Queries

### DELETE 1

**Description:**

Deletes all payments associated with bookings from the earliest year موجود in the system.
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
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/First/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/First/B.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/First/C.png)

---


### DELETE 2

**Description:**
Deletes all bookings that do not have any associated payment.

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
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Second/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Second/B.png)


**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Second/C.png)

---

### DELETE 3 

**Description:**  
Deletes all vacation packages that are not linked to any bookings.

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
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Third/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Third/B.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Delete/Third/C.png)

---

## Constraints

### Constraint 1 – Payment Method

**Description:**
Restricts payment method to valid values only.

**Query:**

```sql
ALTER TABLE Payments
ADD CONSTRAINT chk_payment_method
CHECK (payment_method IN ('Credit Card', 'Cash', 'PayPal', 'Bank Transfer'));
```

**Test:**

```sql
-- should fail
INSERT INTO Payments (payment_method) VALUES ('Bitcoin');
```
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/First/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/First/B.png)
---

### Constraint 2 – Hotel Rating

**Description:**
Ensures hotel rating is between 1 and 5.

**Query:**

```sql
ALTER TABLE Hotels
ADD CONSTRAINT chk_hotel_rating
CHECK (rating >= 1 AND rating <= 5);
```

**Test:**

```sql
-- should fail
INSERT INTO Hotels (rating) VALUES (6);
```
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/Second/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/Second/B.png)
---

### Constraint 3 – Flight Dates

**Description:**
Ensures return date is not before departure date.

**Query:**

```sql
ALTER TABLE Flights
ADD CONSTRAINT chk_flight_dates
CHECK (return_date >= departure_date);
```

**Test:**

```sql
-- should fail
UPDATE Flights
SET return_date = departure_date - INTERVAL '1 day';
```
!
[Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/Third/A.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Constraint/Third/B.png)
---

## ROLLBACK and COMMIT

### ROLLBACK Example

1. Perform UPDATE
2. Check changed data
3. Execute:


```sql
-- הדגמת Rollback (ביטול שינוי)
BEGIN;

UPDATE Hotels
SET price_per_night = price_per_night + 5000;

SELECT * FROM Hotels LIMIT 3; -- המחיר עלה

ROLLBACK;

SELECT * FROM Hotels LIMIT 3; -- המחיר חזר לקדמותו

```
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Rollback/Original.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Rollback/Update.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Rollback/Updated.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Rollback/Rollback.png)

---

### COMMIT Example

1. Perform UPDATE
2. Execute:

```sql
BEGIN;

UPDATE Hotels
SET rating = 5
WHERE hotel_id <= 3;

SELECT * FROM Hotels WHERE hotel_id <= 3; -- לראות שינוי לפני commit

COMMIT;

SELECT * FROM Hotels WHERE hotel_id <= 3; -- לראות שהשינוי נשמר
```

3. Changes remain saved

![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Commit/Original.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Commit/Update.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Commit/Updated.png)
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Commit/Commit.png)

---

## Indexes

### Index 1 – Customers Email

**Query:**

```sql
CREATE INDEX idx_customer_email ON CUSTOMERS(email);
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/First/A.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/First/B.png)

**Explanation:**
 The index is intended to improve searching for customers by email.

---

### Index 2

**Query:**

```sql
CREATE INDEX idx_payment_booking ON PAYMENTS(booking_id);
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/Second/A.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/Second/B.png)

**Explanation:**
The index is intended to improve searching for payments by booking ID.



### Index 3

**Query:**

```sql
CREATE INDEX idx_package_price ON VacationPackages(price_per_person);
```

**Before:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/Third/A.png)

**After:**
![Destinations](DBProject_328958186_642666739/Stage_2/Screens/Index/Third/B.png)

**Explanation:**
Index on vacation package price (for filtering by budget).



---

## Summary – Stage 2

In this stage, we implemented complex SQL queries, added constraints to ensure data validity, and created indexes to improve performance.

We also demonstrated transaction control using ROLLBACK and COMMIT.

This stage improved both the functionality and reliability of the database system.

---
# Stage 3 – Integration and Views

## Reverse Engineering

### Reverse Engineering Algorithm

---

## שלב 1 – זיהוי ישויות

לעבור על כל פקודות `CREATE TABLE` במסד הנתונים.

עבור כל טבלה:

- אם לטבלה יש `PK` שמורכב משדות רגילים בלבד (שאינם FK) → זו ישות רגילה.
- אם לטבלה יש `PK` שמכיל גם מפתח זר (`FK`) → זו ישות חלשה.
- אם כל ה־`PK` מורכב ממפתחות זרים בלבד → זו טבלת קשר / ישות קישור.

---

## שלב 2 – זיהוי קשרים וריבוי

לעבור שוב על כל פקודות `CREATE TABLE`.

עבור כל עמודה שמוגדרת כ־`FK`:

### מקרה א – המפתח הזר אינו חלק מהמפתח הראשי (PK)

- אם על עמודת ה־FK יש גם אילוץ `UNIQUE`
  → מדובר בקשר `1:1`.

- אם אין `UNIQUE`
  → מדובר בקשר `1:N`.

---

### מקרה ב – המפתח הזר הוא חלק מהמפתח הראשי

- הטבלה עלולה לייצג קשר `N:M`.

- נבדוק האם כל המפתחות הזרים בטבלה יחד מרכיבים את ה־PK.

אם כן:
- זו טבלת קישור המייצגת קשר `N:M`.

---

## שלב 3 – מיפוי תכונות

עבור כל עמודה בטבלה שאינה מפתח זר (`FK`):

- אם העמודה היא גם `PK`
  → נסמן אותה כתכונת מפתח.

- אם העמודה היא `UNIQUE` אבל לא `PK`
  → נסמן אותה כמפתח משני / מועמד.

- אחרת
  → זו תכונה רגילה של הישות.

## New Department DSD
![New Department DSD](DBProject_328958186_642666739/Stage_3/Screens/New_Department_DSD.png)

---

## New Department ERD
![New Department ERD](DBProject_328958186_642666739/Stage_3/Screens/New_Department_ERD.png)

---

# Integration Decisions

## Decision 1
We kept the original HOTELS table as the main hotel entity to avoid duplicated hotel information.

## Decision 2
We connected the new Rooms table to the existing HOTELS table using foreign keys.

## Decision 3
We created a many-to-many relationship between hotels and services using the Service_Hotel table.

---

# Combined ERD
![Combined ERD](DBProject_328958186_642666739/Stage_3/Screens/Combined_ERD.png)

---

# Combined DSD
![Combined DSD](DBProject_328958186_642666739/Stage_3/Screens/Combined_DSD.png)

---

# Integrate.sql

## Description
The file contains SQL commands for:
- Creating new tables
- Adding foreign keys
- Integrating the databases

---

## Integrate.sql Execution
![Integrate Execution](DBProject_328958186_642666739/Stage_3/Screens/Integrate_Execution.png)

---

## Data Validation
![Data Validation](DBProject_328958186_642666739/Stage_3/Screens/Data_Validation.png)

---

# Views and Queries

# View 1 – Travel Agency View

## Description
This view shows customers, bookings, hotels and destinations.

```sql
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
```

## Select *
```sql
SELECT *
FROM Travel_Agency_View
LIMIT 10;
```

![View1 Select](DBProject_328958186_642666739/Stage_3/Screens/View1_Select.png)

---

## Query 1

### Description
Shows customers traveling to Yangzhong.

```sql
SELECT first_name, last_name, city
FROM Travel_Agency_View
WHERE city = 'Yangzhong';
```

![View1 Query1](DBProject_328958186_642666739/Stage_3/Screens/View1_Query1.png)

---

## Query 2

### Description
Counts bookings per hotel.

```sql
SELECT hotel_name, COUNT(booking_id) AS total_bookings
FROM Travel_Agency_View
GROUP BY hotel_name;
```

![View1 Query2](DBProject_328958186_642666739/Stage_3/Screens/View1_Query2.png)

---

# View 2 – Hotel Department View

## Description
This view shows hotel rooms information.

```sql
CREATE OR REPLACE VIEW Hotel_Department_View AS
SELECT
    h.hotel_name,
    r.room_id,
    r.room_type,
    r.price_per_night,
    r.availability_status
FROM HOTELS h
JOIN Rooms r ON h.hotel_id = r.hotel_id;
```

## Select *
```sql
SELECT *
FROM Hotel_Department_View
LIMIT 10;
```

![View2 Select](DBProject_328958186_642666739/Stage_3/Screens/View2_Select.png)

---

## Query 1

### Description
Shows available rooms.

```sql
SELECT hotel_name, room_type
FROM Hotel_Department_View
WHERE availability_status = 'Available';
```

![View2 Query1](DBProject_328958186_642666739/Stage_3/Screens/View2_Query1.png)

---

## Query 2

### Description
Shows average room price per hotel.

```sql
SELECT hotel_name, AVG(price_per_night) AS avg_price
FROM Hotel_Department_View
GROUP BY hotel_name;
```

![View2 Query2](DBProject_328958186_642666739/Stage_3/Screens/View2_Query2.png)

---

# View 3 – Hotel Services View

## Description
This view shows hotel services.

```sql
CREATE OR REPLACE VIEW Hotel_Services_View AS
SELECT
    h.hotel_name,
    s.service_name,
    s.service_description
FROM HOTELS h
JOIN Service_Hotel sh ON h.hotel_id = sh.hotel_id
JOIN Services s ON sh.service_id = s.service_id;
```

## Select *
```sql
SELECT *
FROM Hotel_Services_View
LIMIT 10;
```

![View3 Select](DBProject_328958186_642666739/Stage_3/Screens/View3_Select.png)

---

## Query 1

### Description
Shows hotels with Spa Package 371 service.

```sql
SELECT hotel_name, service_name
FROM Hotel_Services_View
WHERE service_name = 'Spa Package 371';
```

![View3 Query1](DBProject_328958186_642666739/Stage_3/Screens/View3_Query1.png)

---

## Query 2

### Description
Counts services per hotel.

```sql
SELECT hotel_name, COUNT(service_name) AS total_services
FROM Hotel_Services_View
GROUP BY hotel_name;
```

![View3 Query2](DBProject_328958186_642666739/Stage_3/Screens/View3_Query2.png)

---

# Backup

Backup file:
`backup3.backup`

![Backup](DBProject_328958186_642666739/Stage_3/backup3/backup3.backup)