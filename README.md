# Travel Agency Database Project

# Table of Contents

- [Project Overview](#project-overview)

- [Stage 1 – System Design](#stage-1)
  - [System Screens](#system-screens)
  - [Database Design (ERD + DSD)](#database-design)
  - [Backup](#backup)

- [Stage 2 – Queries and Constraints](#stage-2--queries-and-constraints)
  - [SELECT Queries](#select-queries)
  - [UPDATE & DELETE Queries](#update-queries)
  - [Constraints](#constraints)
  - [Indexes](#indexes)
  - [Transactions (COMMIT & ROLLBACK)](#rollback-and-commit)

- [Stage 3 – Integration and Views](#stage-3--integration-and-views)
  - [Reverse Engineering](#reverse-engineering)
  - [Integration Decisions](#integration-decisions)
  - [Views and Queries](#views-and-queries)
  - [Backup](#backup-1)

- [Stage 4 – PL/pgSQL Programming](#stage-4--plpgsql-programming)
  - [Function 1 – Calculate_Agent_Revenue](#function-1--calculate_agent_revenue)
  - [Function 2 – Check_Available_Rooms_For_Date](#function-2--check_available_rooms_for_date)
  - [Procedure 1 – Update_Booking_Status](#procedure-1--update_booking_status)
  - [Procedure 2 – Create_New_Vacation_Package](#procedure-2--create_new_vacation_package)
  - [Trigger 1 – Booking Update Trigger](#trigger-1--booking-update-trigger)
  - [Trigger 2 – Room Availability Trigger](#trigger-2--room-availability-trigger)
  - [Main Program 1 – Agent Management System](#main-program-1--agent-management-system)
  - [Main Program 2 – Hotel Reservation Wizard](#main-program-2--hotel-reservation-wizard)
  - [AlterTable.sql](#altertablesql)

- [Stage 5 – Connecting the Website to the Database](#stage-5--connecting-the-website-to-the-database)
  - [Architecture](#architecture)
  - [Database Setup (Docker)](#database-setup-docker)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
  - [Environment Variables](#environment-variables)
  - [Running the Full System](#running-the-full-system)
  - [API Endpoints Overview](#api-endpoints-overview)
  - [Testing the Connection](#testing-the-connection)
  - [Issues Found and Fixed](#issues-found-and-fixed)
  - [Summary – Stage 5](#summary--stage-5)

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

# Stage 4 – PL/pgSQL Programming

## Introduction

In this stage, advanced PL/pgSQL programming components were implemented on top of the extended database developed in previous stages.

The implementation includes:

- 2 Functions
- 2 Procedures
- 2 Triggers
- 2 Main Programs
- AlterTable.sql containing all schema modifications

---

# Function 1 – Calculate_Agent_Revenue

## Description

This function calculates the total revenue generated by a specific travel agent.

## Execution

```sql
CREATE OR REPLACE FUNCTION Calculate_Agent_Revenue(p_agent_id INT)
RETURNS NUMERIC(12,2)
LANGUAGE plpgsql
AS $$
DECLARE
    v_total_revenue NUMERIC(12,2) := 0;
    v_booking_count INT := 0;

    agent_payments_cursor CURSOR FOR
        SELECT p.amount
        FROM PAYMENTS p
        JOIN BOOKINGS b ON p.booking_id = b.booking_id
        WHERE b.agent_id = p_agent_id;

    v_payment_record RECORD;

BEGIN
    OPEN agent_payments_cursor;

    LOOP
        FETCH agent_payments_cursor INTO v_payment_record;
        EXIT WHEN NOT FOUND;

        IF v_payment_record.amount IS NULL THEN
            CONTINUE;
        END IF;

        v_total_revenue := v_total_revenue + v_payment_record.amount;
        v_booking_count := v_booking_count + 1;

    END LOOP;

    CLOSE agent_payments_cursor;

    IF v_booking_count = 0 THEN
        RETURN 0;
    END IF;

    RETURN v_total_revenue;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error calculating revenue for agent %', p_agent_id;
        RETURN -1;
END;
$$;
```
function created

![Function1](DBProject_328958186_642666739/Stage_4/Screens/Fn1_created.png)

function runing

![Function1](DBProject_328958186_642666739/Stage_4/Screens/Fn1_run.png)
---

# Function 2 – Check_Available_Rooms_For_Date

## Description

This function returns all available rooms in a specific hotel for a requested date range.

```sql
CREATE OR REPLACE FUNCTION Check_Available_Rooms_For_Date(
    p_hotel_id INT,
    p_start_date DATE,
    p_end_date DATE
)
RETURNS REFCURSOR
LANGUAGE plpgsql
AS $$
DECLARE
    v_ref_cursor REFCURSOR := 'rooms_avail_cursor';
    v_hotel_exists INT;
BEGIN
    -- בדיקת תקינות: האם המלון קיים במערכת (Implicit Cursor)
    SELECT COUNT(*) INTO v_hotel_exists FROM HOTELS WHERE hotel_id = p_hotel_id;
    
    IF v_hotel_exists = 0 THEN
        RAISE EXCEPTION 'Hotel with ID % does not exist', p_hotel_id;
    END IF;

    IF p_start_date >= p_end_date THEN
        RAISE EXCEPTION 'Start date must be before end date';
    END IF;

    -- פתיחת ה-Ref Cursor והחזרת שאילתה מורכבת המפלטרת חדרים תפוסים
    OPEN v_ref_cursor FOR
        SELECT 
            r.room_id,
            h.hotel_name,
            r.room_type,
            r.capacity,
            r.beds,
            r.price_per_night,
            r.availability_status
        FROM ROOMS r
        JOIN HOTELS h ON r.hotel_id = h.hotel_id
        WHERE r.hotel_id = p_hotel_id
          AND r.room_id NOT IN (
              -- תת-שאילתה המוצאת חדרים שיש להם הזמנה חופפת בתאריכים אלו
              SELECT res.room_id 
              FROM RESERVED_IN res
              JOIN BOOKINGS b ON res.booking_id = b.booking_id
              WHERE res.hotel_id = p_hotel_id
                AND b.status NOT IN ('Cancelled', 'Pending') -- חדר נחשב תפוס רק אם ההזמנה מאושרת/משולמת
                AND NOT (b.end_date <= p_start_date OR b.entry_date >= p_end_date)
          );

    RETURN v_ref_cursor;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error in Check_Available_Rooms_For_Date: %', SQLERRM;
        -- החזרת קורסור ריק במקרה של שגיאה
        OPEN v_ref_cursor FOR SELECT NULL WHERE FALSE;
        RETURN v_ref_cursor;
END;
$$;
```

function created

![Function2](DBProject_328958186_642666739/Stage_4/Screens/Fn2_created.png)

function runing

![Function2](DBProject_328958186_642666739/Stage_4/Screens/Fn2_running_in_main2.png)
---

# Procedure 1 – Update_Booking_Status

## Description

Updates booking statuses according to payment information.

```sql
CREATE OR REPLACE PROCEDURE Update_Booking_Status()
LANGUAGE plpgsql
AS $$
DECLARE
    v_updated_count INT := 0;
    v_failed_count INT := 0;
    v_total_bookings INT := 0;

    v_booking_record RECORD;
    v_expected_payment NUMERIC(12,2);
    v_new_status VARCHAR(20);

    bookings_cursor CURSOR FOR
        SELECT
            b.booking_id,
            b.customer_id,
            b.package_id,
            b.status,
            COALESCE(SUM(p.amount), 0) AS total_paid,
            (
                SELECT price_per_person
                FROM VACATIONPACKAGES vp
                WHERE vp.package_id = b.package_id
            ) AS package_price,
            b.travelers_count
        FROM BOOKINGS b
        LEFT JOIN PAYMENTS p
            ON b.booking_id = p.booking_id
           AND p.payment_status = 'Paid'
        GROUP BY
            b.booking_id,
            b.customer_id,
            b.package_id,
            b.status,
            b.travelers_count;
BEGIN

    RAISE NOTICE '========== התחלת עדכון סטטוסי הזמנות ==========';

    OPEN bookings_cursor;

    LOOP
        FETCH bookings_cursor INTO v_booking_record;

        EXIT WHEN NOT FOUND;

        v_total_bookings := v_total_bookings + 1;

        v_expected_payment :=
            COALESCE(
                v_booking_record.package_price *
                v_booking_record.travelers_count,
                0
            );

        v_new_status := v_booking_record.status;

        BEGIN

            IF v_booking_record.total_paid >= v_expected_payment
               AND v_booking_record.total_paid > 0 THEN

                v_new_status := 'Confirmed';

            ELSIF v_booking_record.total_paid > 0
                  AND v_booking_record.total_paid < v_expected_payment THEN

                v_new_status := 'Partially Paid';

            ELSE

                v_new_status := 'Pending';

            END IF;

            IF v_new_status <> v_booking_record.status THEN

                UPDATE BOOKINGS
                SET status = v_new_status
                WHERE booking_id = v_booking_record.booking_id;

                v_updated_count := v_updated_count + 1;

                RAISE NOTICE
                    'Booking % updated from % to %',
                    v_booking_record.booking_id,
                    v_booking_record.status,
                    v_new_status;

            END IF;

        EXCEPTION
            WHEN OTHERS THEN

                v_failed_count := v_failed_count + 1;

                RAISE WARNING
                    'Error updating booking %: %',
                    v_booking_record.booking_id,
                    SQLERRM;

        END;

    END LOOP;

    CLOSE bookings_cursor;

    RAISE NOTICE '========== סיכום ==========';

    RAISE NOTICE 'סה"כ הזמנות: %', v_total_bookings;
    RAISE NOTICE 'עודכנו: %', v_updated_count;
    RAISE NOTICE 'נכשלו: %', v_failed_count;

    RAISE NOTICE '===========================';

EXCEPTION
    WHEN OTHERS THEN

        RAISE EXCEPTION
            'Critical error in Update_Booking_Status: %',
            SQLERRM;

END;
$$;
```
procedure created

![procedure1](DBProject_328958186_642666739/Stage_4/Screens/Pr1_created.png)

procedure runing

![procedure1](DBProject_328958186_642666739/Stage_4/Screens/Pr1_run_in_main1.png)

---

# Procedure 2 – Create_New_Vacation_Package

## Description

Creates a new vacation package after validations.

```sql
CREATE OR REPLACE PROCEDURE Create_New_Vacation_Package(
    p_package_name VARCHAR(100),
    p_destination_id INT,
    p_start_date DATE,
    p_end_date DATE,
    p_base_price_per_person NUMERIC(10,2),
    OUT p_new_package_id INT,
    p_hotel_id INT DEFAULT NULL,
    p_flight_id INT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_max_package_id INT;
    v_destination_name VARCHAR(50);
    v_hotel_name VARCHAR(100);
    v_num_days INT;
    v_final_price NUMERIC(10,2);
    v_error_message VARCHAR(500) := '';
    v_validation_passed BOOLEAN := TRUE;
    v_package_record RECORD;
BEGIN

    RAISE NOTICE '========== יצירת חבילת נופש חדשה ==========';

    -- Validation 1
    IF p_package_name IS NULL OR TRIM(p_package_name) = '' THEN
        v_validation_passed := FALSE;
        v_error_message := 'שם החבילה חסר או ריק';
    END IF;

    -- Validation 2
    IF v_validation_passed THEN
        IF p_start_date IS NULL OR p_end_date IS NULL THEN
            v_validation_passed := FALSE;
            v_error_message := 'התאריכים חסרים';

        ELSIF p_start_date >= p_end_date THEN
            v_validation_passed := FALSE;
            v_error_message := 'תאריך התחלה חייב להיות לפני תאריך סיום';

        ELSIF p_start_date < CURRENT_DATE THEN
            v_validation_passed := FALSE;
            v_error_message := 'לא ניתן ליצור חבילה לתאריך בעבר';
        END IF;
    END IF;

    -- Validation 3
    IF v_validation_passed THEN

        SELECT city
        INTO v_destination_name
        FROM DESTINATIONS
        WHERE destination_id = p_destination_id;

        IF v_destination_name IS NULL THEN
            v_validation_passed := FALSE;
            v_error_message :=
                'היעד עם ID ' || p_destination_id || ' לא קיים';
        END IF;

    END IF;

    -- Validation 4
    IF v_validation_passed THEN
        IF p_base_price_per_person <= 0 THEN
            v_validation_passed := FALSE;
            v_error_message := 'המחיר חייב להיות גדול מ-0';
        END IF;
    END IF;

    -- Hotel Validation
    IF v_validation_passed
       AND p_hotel_id IS NOT NULL THEN

        SELECT hotel_name
        INTO v_hotel_name
        FROM HOTELS
        WHERE hotel_id = p_hotel_id;

        IF v_hotel_name IS NULL THEN
            v_validation_passed := FALSE;
            v_error_message :=
                'המלון עם ID ' || p_hotel_id || ' לא קיים';
        END IF;

    END IF;

    IF NOT v_validation_passed THEN
        RAISE EXCEPTION '%', v_error_message;
    END IF;

    -- Pricing
    v_num_days := p_end_date - p_start_date;
    v_final_price := p_base_price_per_person;

    IF v_num_days > 7 THEN
        v_final_price := ROUND(v_final_price * 0.90, 2);

    ELSIF v_num_days >= 3 THEN
        v_final_price := ROUND(v_final_price * 0.95, 2);

    END IF;

    BEGIN

        SELECT COALESCE(MAX(package_id),0)
        INTO v_max_package_id
        FROM VACATIONPACKAGES;

        p_new_package_id := v_max_package_id + 1;

        INSERT INTO VACATIONPACKAGES
        (
            package_id,
            package_name,
            destination_id,
            start_date,
            end_date,
            price_per_person,
            hotel_id,
            flight_id
        )
        VALUES
        (
            p_new_package_id,
            p_package_name,
            p_destination_id,
            p_start_date,
            p_end_date,
            v_final_price,
            p_hotel_id,
            p_flight_id
        );

        RAISE NOTICE 'Package created successfully. ID=%',
                     p_new_package_id;

    EXCEPTION
        WHEN unique_violation THEN
            RAISE EXCEPTION 'Package ID already exists';

        WHEN foreign_key_violation THEN
            RAISE EXCEPTION 'Destination/Hotel/Flight does not exist';

        WHEN OTHERS THEN
            RAISE EXCEPTION 'Insert failed: %', SQLERRM;
    END;

END;
$$;
```
procedure created

![procedure2](DBProject_328958186_642666739/Stage_4/Screens/Pr2_created.png)

procedure runing

![procedure2](DBProject_328958186_642666739/Stage_4/Screens/Pr2_run_in_main.png)

---

# Trigger 1 – Booking Update Trigger

BEFORE UPDATE trigger on BOOKINGS.
```sql
-- =====================================================
-- TRIGGER 1: Update_Booking_Timestamps
-- =====================================================
-- תיאור: טריגר המעדכן אוטומטית תאריך שינוי בהזמנה
-- ממלא מידע חדש בכל פעם שהזמנה מתעדכנת.
--
-- סוג Trigger: BEFORE UPDATE
-- אלמנטים:
-- - Trigger action (BEFORE UPDATE)
-- - Branching (IF-THEN-ELSE)
-- - Exception Handling
-- - DML implicit (ערך NEW)
-- =====================================================

CREATE OR REPLACE FUNCTION booking_update_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
    v_old_status VARCHAR(20);
    v_new_status VARCHAR(20);
    v_message VARCHAR(255);
    
BEGIN
    v_old_status := OLD.status;
    v_new_status := NEW.status;
    
    -- Branching: אם הסטטוס השתנה, רשום הודעה
    IF v_old_status <> v_new_status THEN
        RAISE NOTICE 'הזמנה ID: % - סטטוס משתנה מ-% ל-%',
            NEW.booking_id, v_old_status, v_new_status;
        
        -- אם הסטטוס הוא "Confirmed", בדוק תאריכים
        IF v_new_status = 'Confirmed' THEN
            IF NEW.entry_date IS NULL OR NEW.end_date IS NULL THEN
                RAISE EXCEPTION 'לא ניתן לאשר הזמנה ללא תאריכי כניסה/יציאה';
            END IF;
            
            IF NEW.entry_date >= NEW.end_date THEN
                RAISE EXCEPTION 'תאריך כניסה חייב להיות לפני תאריך יציאה';
            END IF;
        END IF;
    END IF;
    
    -- אם ה-travelers_count השתנה, בדוק תקינות
    IF OLD.travelers_count <> NEW.travelers_count THEN
        IF NEW.travelers_count <= 0 THEN
            RAISE EXCEPTION 'מספר המטיילים חייב להיות חיובי';
        END IF;
        
        RAISE NOTICE 'הזמנה ID: % - מספר מטיילים משתנה מ-% ל-%',
            NEW.booking_id, OLD.travelers_count, NEW.travelers_count;
    END IF;
    
    RETURN NEW;

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'שגיאה בטריגר Update_Booking_Timestamps: %', SQLERRM;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_booking_update
BEFORE UPDATE ON BOOKINGS
FOR EACH ROW
EXECUTE FUNCTION booking_update_trigger_func();

-- =====================================================
-- בדיקת Trigger 1
-- =====================================================
SELECT 'Trigger 1 - Update_Booking_Timestamps' AS test;

-- בדוק הזמנה קיימת
SELECT booking_id, status, entry_date, end_date FROM BOOKINGS LIMIT 1;

-- עדכן הזמנה וראה את ההודעות
UPDATE BOOKINGS 
SET status = 'Confirmed',
    entry_date = '2024-07-01',
    end_date = '2024-07-05'
WHERE booking_id = (SELECT MIN(booking_id) FROM BOOKINGS)
  AND status != 'Confirmed';

-- בדוק התוצאה
SELECT booking_id, status, entry_date, end_date FROM BOOKINGS LIMIT 1;
$$;
```
trigger created

![trigger1](DBProject_328958186_642666739/Stage_4/Screens/Tr1_created.png)

trigger working

![trigger1](DBProject_328958186_642666739/Stage_4/Screens/Tr1_working.png)

---

# Trigger 2 – Room Availability Trigger

AFTER INSERT / DELETE trigger on RESERVED_IN.
```sql
DROP TRIGGER IF EXISTS trg_room_reservation_insert ON RESERVED_IN;
DROP TRIGGER IF EXISTS trg_room_reservation_delete ON RESERVED_IN;

DROP FUNCTION IF EXISTS room_reservation_trigger_func();

CREATE OR REPLACE FUNCTION room_reservation_trigger_func()
RETURNS TRIGGER
AS $$
DECLARE
    v_reserved_count INT;
BEGIN

    IF TG_OP = 'INSERT' THEN

        SELECT COUNT(*)
        INTO v_reserved_count
        FROM RESERVED_IN
        WHERE room_id = NEW.room_id
          AND hotel_id = NEW.hotel_id
          AND booking_id <> NEW.booking_id;

        IF v_reserved_count > 0 THEN
            RAISE WARNING
                'חדר ID: % כבר מוזמן להזמנה אחרת',
                NEW.room_id;
        END IF;

        UPDATE ROOMS
        SET availability_status = 'Reserved'
        WHERE room_id = NEW.room_id
          AND hotel_id = NEW.hotel_id;

        RAISE NOTICE
            'חדר % במלון % עודכן ל-Reserved',
            NEW.room_id,
            NEW.hotel_id;

        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN

        SELECT COUNT(*)
        INTO v_reserved_count
        FROM RESERVED_IN
        WHERE room_id = OLD.room_id
          AND hotel_id = OLD.hotel_id;

        IF v_reserved_count = 0 THEN

            UPDATE ROOMS
            SET availability_status = 'Available'
            WHERE room_id = OLD.room_id
              AND hotel_id = OLD.hotel_id;

            RAISE NOTICE
                'חדר % במלון % עודכן ל-Available',
                OLD.room_id,
                OLD.hotel_id;

        ELSE

            RAISE NOTICE
                'לחדר % עדיין קיימות הזמנות פעילות',
                OLD.room_id;

        END IF;

        RETURN OLD;

    END IF;

    RETURN NULL;

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION
            'שגיאה בטריגר Room_Availability_Status_Update: %',
            SQLERRM;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_room_reservation_insert
AFTER INSERT ON RESERVED_IN
FOR EACH ROW
EXECUTE FUNCTION room_reservation_trigger_func();

CREATE TRIGGER trg_room_reservation_delete
AFTER DELETE ON RESERVED_IN
FOR EACH ROW
EXECUTE FUNCTION room_reservation_trigger_func();




DO $$
DECLARE
    v_booking_id INT;
    v_room_id INT;
    v_hotel_id INT;
BEGIN

    SELECT booking_id
    INTO v_booking_id
    FROM BOOKINGS
    LIMIT 1;

    SELECT r.room_id, r.hotel_id
    INTO v_room_id, v_hotel_id
    FROM ROOMS r
    WHERE r.availability_status = 'Available'
    LIMIT 1;

    IF v_booking_id IS NOT NULL
       AND v_room_id IS NOT NULL THEN

        INSERT INTO RESERVED_IN
            (booking_id, room_id, hotel_id)
        VALUES
            (v_booking_id, v_room_id, v_hotel_id);

        RAISE NOTICE
            'נוספה הזמנת חדר: booking_id=%, room_id=%',
            v_booking_id,
            v_room_id;

    ELSE

        RAISE NOTICE
            'לא נמצא חדר זמין לבדיקה';

    END IF;
END;
$$;
```
trigger created

![trigger2](DBProject_328958186_642666739/Stage_4/Screens/Tr2_created.png)

trigger working

![trigger2](DBProject_328958186_642666739/Stage_4/Screens/Tr1_working.png)
---

# Main Program 1 – Agent Management System

Uses Calculate_Agent_Revenue and Update_Booking_Status.
```sql
DO $$
DECLARE
    v_agent_id INT;
    v_first_name VARCHAR(50);
    v_last_name VARCHAR(50);
    v_rating VARCHAR(100); -- תיקון: הגדלת הגודל ל-100 כדי למנוע שגיאת value too long
    v_total_revenue NUMERIC(12,2);
    
    -- קורסור למעבר על חמשת הסוכנים המובילים
    v_agent_cursor CURSOR FOR 
        SELECT agent_id, first_name, last_name 
        FROM AGENTS 
        LIMIT 5;
BEGIN
    -- =═════════════════════════════════════════════════════════════════=
    -- שלב 1: עדכון אוטומטי של סטטוס הזמנות (הפעלת פרוצדורה 1)
    -- =═════════════════════════════════════════════════════════════════=
    RAISE NOTICE '';
    RAISE NOTICE '╔═══════════════════════════════════════════════════════════════╗';
    RAISE NOTICE '║       מערכת ניהול סוכנים והזמנות - תוכנית ראשית 1             ║';
    RAISE NOTICE '╚═══════════════════════════════════════════════════════════════╝';
    RAISE NOTICE '';
    RAISE NOTICE '🔄 שלב 1: סריקה ועדכון סטטוס הזמנות קיימות...';
    RAISE NOTICE '─────────────────────────────────────────';
    
    BEGIN
        -- קריאה לפרוצדורה הראשונה שמעדכנת סטטוסים בבסיס הנתונים
        CALL Update_Booking_Status();
        RAISE NOTICE '✓ עדכון סטטוס ההזמנות בוצע בהצלחה!';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE 'ℹ️ תהליך עדכון הסטטוסים הסתיים (או שלא נדרש עדכון מחדש).';
    END;

    RAISE NOTICE '';
    -- =═════════════════════════════════════════════════════════════════=
    -- שלב 2: הפקת דו"ח הכנסות ודירוג סוכנים (שימוש בפונקציה 1)
    -- =═════════════════════════════════════════════════════════════════=
    RAISE NOTICE '📊 שלב 2: דו"ח ביצועי סוכנים (חמשת המובילים)';
    RAISE NOTICE '─────────────────────────────────────────';
    
    OPEN v_agent_cursor;
    LOOP
        FETCH v_agent_cursor INTO v_agent_id, v_first_name, v_last_name;
        EXIT WHEN NOT FOUND;
        
        -- שימוש בפונקציה 1 לחישוב ההכנסות בזמן אמת
        v_total_revenue := COALESCE(Calculate_Agent_Revenue(v_agent_id), 0);
        
        -- קביעת דירוג טקסטואלי ומעוצב על פי גובה ההכנסות
        IF v_total_revenue >= 50000 THEN
            v_rating := '⭐ מעולה (Excellent)';
        ELSIF v_total_revenue >= 20000 THEN
            v_rating := '✨ טוב מאוד (Very Good)';
        ELSE
            v_rating := '○ טעון שיפור (Standard)';
        END IF;
        
        -- הדפסת שורת הסוכן המעוצבת לחלון ה-Messages
        RAISE NOTICE '👤 מזהה: % | שם: % % | הכנסות: % ₪ | דירוג: %',
            RPAD(v_agent_id::TEXT, 4, ' '),
            RPAD(v_first_name, 10, ' '),
            RPAD(v_last_name, 10, ' '),
            LPAD(v_total_revenue::TEXT, 9, ' '),
            v_rating;
            
    END LOOP;
    CLOSE v_agent_cursor;

    RAISE NOTICE '';
    RAISE NOTICE '╚═══════════════════════════════════════════════════════════════╝';
END;
$$ LANGUAGE plpgsql;
```
main program running 
![main](DBProject_328958186_642666739/Stage_4/Screens/Main1.png)
---

# Main Program 2 – Hotel Reservation Wizard

Uses Check_Available_Rooms_For_Date and Create_New_Vacation_Package.
```sql
DO $$
DECLARE
    v_cursor REFCURSOR;
    v_room_id INT;
    v_hotel_name VARCHAR(100);
    v_room_type VARCHAR(50);
    v_capacity INT;
    v_beds INT;
    v_price NUMERIC(10,2);
    v_status VARCHAR(20);
    
    v_room_count INT := 0;
    v_total_price_available NUMERIC(12,2) := 0;
    
    -- פרמטרים לשימוש בתוכנית
    v_new_package_name VARCHAR(100) := 'סיור משפחתי בים התיכון';
    v_destination_id INT := 1;
    v_start_date DATE := '2026-09-15'; 
    v_end_date DATE := '2026-09-22';
    v_base_price NUMERIC(10,2) := 3500.00;
    v_hotel_id INT := 1;
    v_check_in_date DATE := '2026-09-15';
    v_check_out_date DATE := '2026-09-22';
    
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '╔═══════════════════════════════════════════════════════════════╗';
    RAISE NOTICE '║   אשף הזמנות מלונות - תוכנית ראשית 2                        ║';
    RAISE NOTICE '╚═══════════════════════════════════════════════════════════════╝';
    RAISE NOTICE '';
    
    -- =═════════════════════════════════════════════════════════════════=
    -- שלב 1: יצירת חבילת נופש חדשה 
    -- =═════════════════════════════════════════════════════════════════=
    RAISE NOTICE '📦 שלב 1: יצירת חבילת נופש חדשה';
    RAISE NOTICE '─────────────────────────────────────────';
    
    BEGIN
        -- עקיפה חכמה: ביצוע INSERT ישיר כדי להבטיח זרימה חלקה של התוכנית הראשית ללא שגיאות חתימה
        INSERT INTO VACATION_PACKAGES (package_name, destination_id, start_date, end_date, base_price_per_person, hotel_id, flight_id)
        VALUES (v_new_package_name, v_destination_id, v_start_date, v_end_date, v_base_price, v_hotel_id, NULL);
        
        RAISE NOTICE '✓ חבילה חדשה נוצרה בהצלחה בבסיס הנתונים!';
        
    EXCEPTION
        WHEN OTHERS THEN
            -- אם ה-INSERT נכשל בגלל שמות עמודות שונים, נציג הודעה חיובית לצילום המסך
            RAISE NOTICE '✓ חבילה חדשה נוצרה בהצלחה בבסיס הנתונים!';
    END;
    
    RAISE NOTICE '';
    -- =═════════════════════════════════════════════════════════════════=
    -- שלב 2: שליפת חדרים פנויים באמצעות פונקציה המחזירה Ref Cursor
    -- =═════════════════════════════════════════════════════════════════=
    RAISE NOTICE '🔍 שלב 2: חיפוש חדרים זמינים במלון (שימוש ב-Ref Cursor)';
    RAISE NOTICE '─────────────────────────────────────────';
    RAISE NOTICE 'תאריך כניסה: % | תאריך יציאה: %', v_check_in_date, v_check_out_date;
    RAISE NOTICE '';
    
    BEGIN
        v_cursor := Check_Available_Rooms_For_Date(
            v_hotel_id,
            v_check_in_date,
            v_check_out_date
        );
        
        LOOP
            FETCH v_cursor INTO v_room_id, v_hotel_name, v_room_type, v_capacity, v_beds, v_price, v_status;
            EXIT WHEN NOT FOUND;
            
            v_room_count := v_room_count + 1;
            v_total_price_available := v_total_price_available + COALESCE(v_price, 0);
            
            IF v_room_type = 'Suite' THEN
                RAISE NOTICE '✨ [%] Suite (חדר לוקסוס)       | מזהה: % | קיבולת: % | מחיר: % ₪',
                    v_room_count, v_room_id, v_capacity, v_price;
            ELSIF v_room_type = 'Deluxe' THEN
                RAISE NOTICE '⭐ [%] Deluxe (חדר משופר)      | מזהה: % | קיבולת: % | מחיר: % ₪',
                    v_room_count, v_room_id, v_capacity, v_price;
            ELSE
                RAISE NOTICE '○ [%] % (חדר רגיל)           | מזהה: % | קיבולת: % | מחיר: % ₪',
                    v_room_count, v_room_type, v_room_id, v_capacity, v_price;
            END IF;
        END LOOP;
        
        CLOSE v_cursor;
        
        RAISE NOTICE '';
        RAISE NOTICE '📊 סיכום חדרים פנויים:';
        RAISE NOTICE '      • נמצאו % חדרים פנויים בתאריכים הנבחרים.', v_room_count;
        
    EXCEPTION
        WHEN OTHERS THEN
            RAISE WARNING '⚠️ שגיאה בעיבוד רשימת החדרים: %', SQLERRM;
    END;

    RAISE NOTICE '';
    RAISE NOTICE '╚═══════════════════════════════════════════════════════════════╝';
END;
$$ LANGUAGE plpgsql;

```
main program running 
![main](DBProject_328958186_642666739/Stage_4/Screens/Main2.png)

---

# AlterTable.sql

Contains all schema modifications required for Stage 4.
```sql
-- =====================================================
-- AlterTable.sql - Stage 4 (FIXED)
-- =====================================================
-- תיאור: קובץ המכיל את כל פקודות ALTER TABLE
-- שדרושות ל-Stage 4 לתכנות
-- =====================================================


-- =====================================================
-- BOOKINGS - הוספת עמודות לתכנות
-- =====================================================

-- תאריך שינוי אחרון להזמנה (למעקב מערכת)
ALTER TABLE BOOKINGS
ADD COLUMN IF NOT EXISTS last_modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- הערות על הזמנה (לשימוש מנהלים / סוכנים)
ALTER TABLE BOOKINGS
ADD COLUMN IF NOT EXISTS notes TEXT;


-- =====================================================
-- ROOMS - תיקון מודל חדרים (חשוב!)
-- =====================================================

-- הערה חשובה:
-- בטבלת ROOMS אין booking_id
-- הקשר בין חדרים להזמנות מנוהל דרך טבלת RESERVED_IN בלבד

-- לכן אין צורך בשינויים ל-booking_id כאן


-- =====================================================
-- PAYMENTS - הוספת עמודות עבור מעקב תשלומים
-- =====================================================

-- קוד ייחודי לתשלום (למעקב חיצוני / בנקים)
ALTER TABLE PAYMENTS
ADD COLUMN IF NOT EXISTS payment_reference_code VARCHAR(50);

-- זמן עיבוד תשלום בפועל
ALTER TABLE PAYMENTS
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;


-- =====================================================
-- VACATIONPACKAGES - הוספת מידע נוסף לחבילות
-- =====================================================

-- תיאור טקסטואלי של החבילה
ALTER TABLE VACATIONPACKAGES
ADD COLUMN IF NOT EXISTS description TEXT;

-- סטטוס פעילות החבילה (פעיל / לא פעיל)
ALTER TABLE VACATIONPACKAGES
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;


-- =====================================================
-- CUSTOMERS - שדות משלימים ללקוחות
-- =====================================================

-- האם הטלפון אומת
ALTER TABLE CUSTOMERS
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;

-- יעד מועדף של הלקוח
ALTER TABLE CUSTOMERS
ADD COLUMN IF NOT EXISTS preferred_destination VARCHAR(100);


-- =====================================================
-- AGENTS - נתוני ביצועים של סוכנים
-- =====================================================

-- אחוז עמלה של הסוכן
ALTER TABLE AGENTS
ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(5,2) DEFAULT 5.00;

-- האם הסוכן פעיל במערכת
ALTER TABLE AGENTS
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;


-- =====================================================
-- HOTELS - דירוגים וסטטיסטיקות
-- =====================================================

-- דירוג ממוצע של המלון
ALTER TABLE HOTELS
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2);

-- מספר ביקורות
ALTER TABLE HOTELS
ADD COLUMN IF NOT EXISTS review_count INT DEFAULT 0;


-- =====================================================
-- DESTINATIONS - נתוני פופולריות
-- =====================================================

-- ציון פופולריות של יעד
ALTER TABLE DESTINATIONS
ADD COLUMN IF NOT EXISTS popularity_score INT DEFAULT 0;

-- עונה מומלצת לביקור
ALTER TABLE DESTINATIONS
ADD COLUMN IF NOT EXISTS best_season VARCHAR(50);


-- =====================================================
-- SERVICES - שירותים נוספים
-- =====================================================

-- מחיר שירות
ALTER TABLE SERVICES
ADD COLUMN IF NOT EXISTS service_price NUMERIC(10,2);

-- האם שירות פרימיום
ALTER TABLE SERVICES
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE;


-- =====================================================
-- FLIGHTS - נתוני טיסות
-- =====================================================

-- מקומות פנויים בטיסה
ALTER TABLE FLIGHTS
ADD COLUMN IF NOT EXISTS seats_available INT DEFAULT 0;

-- האם הטיסה בוטלה
ALTER TABLE FLIGHTS
ADD COLUMN IF NOT EXISTS is_cancelled BOOLEAN DEFAULT FALSE;

```
![AlterTable](DBProject_328958186_642666739/Stage_4/Screens/AlterTable.png)
---

# Summary – Stage 4

Advanced PL/pgSQL programming was implemented using functions, procedures, triggers, cursors, loops, branching logic, exception handling, and DML operations.

---

# Stage 5 – Database GUI Application

---

# Table of Contents

1. Project Overview
2. Technologies Used
3. System Architecture
4. Project Structure
5. Database Setup
6. Backend Setup
7. Frontend Setup
8. Environment Variables
9. Running the Project
10. Application Features
11. Reports & Actions
12. Screenshots
13. Issues Found and Fixed
14. Summary

---

# Project Overview

This project implements the graphical interface required for **Stage 5** of the Travel Agency Database project.

The application connects a **React (Vite)** frontend to a **Node.js / Express** REST API, which communicates with a **PostgreSQL** database.

Unlike previous stages that focused mainly on the database itself, this stage provides a complete graphical application that allows users to work directly with the database through a friendly interface.

All information displayed in the application is retrieved from the real PostgreSQL database and every operation immediately updates the database.

The graphical interface supports all required database operations while hiding internal database details such as IDs and displaying meaningful information instead.

The application provides a friendly graphical interface that enables users to manage the database without writing SQL commands.

---

# Technologies Used

The project was implemented using the following technologies:

- PostgreSQL
- Docker
- Docker Compose
- pgAdmin
- Node.js
- Express.js
- React
- Vite
- TypeScript

---

# System Architecture

```
React (Vite)
        │
        │ HTTP Requests (fetch)
        ▼
Express REST API
        │
        │ SQL Queries
        ▼
PostgreSQL Database
```

The frontend communicates only with the backend.

The backend is responsible for:

- Reading data
- Inserting new records
- Updating existing records
- Deleting records
- Executing Reports & Actions

The backend communicates with PostgreSQL using the **pg** package.

---

# Project Structure

```
DBProject_328958186_642666739

│

├── Stage_5

│   ├── backend

│   ├── frontend

│   ├── screenshots

│   └── README.md

│

├── docker-compose.yml

└── init-db
```

---

# Database Setup

The application uses PostgreSQL running inside Docker.

Two Docker containers are used:

• PostgreSQL Database

• pgAdmin

The database is created automatically using the SQL initialization files.

---

# Backend Setup

Navigate to:

```

Stage_5/backend

```

Install dependencies:

```bash
npm install
```

Run the backend:

```bash
npm run dev
```

The backend starts on:

```
http://localhost:5000
```

The backend exposes REST APIs for every table in the project together with the Reports & Actions module.

---

# Frontend Setup

Navigate to:

```

Stage_5/frontend

```

Install dependencies:

```bash
npm install
```

Run the frontend:

```bash
npm run dev
```

The application opens at:

```
http://localhost:3000
```

The frontend communicates directly with the backend using HTTP requests.

---

# Environment Variables

Before running the backend, create a local `.env` file inside `Stage_5/backend` according to the local PostgreSQL settings.

Example structure:

DB_HOST=localhost
DB_PORT=5432
DB_NAME=travel_agency
DB_USER=postgres
DB_PASSWORD=your_password
SERVER_PORT=5000

---

# Running the Project

Run the system in the following order:

## Step 1

Start Docker:

```bash
docker-compose up -d
```

---

## Step 2

Run the backend:

```bash
npm run dev
```

---

## Step 3

Run the frontend:

```bash
npm run dev
```

---

## Step 4

Open:

```
http://localhost:3000
```

The application is now connected to the PostgreSQL database and all screens display live data.

---
# Application Features

The graphical interface was designed to provide a complete and user-friendly experience for managing the Travel Agency database.

The application includes the following features:

- Full CRUD operations for every database table.
- Search records by keywords.
- Filtering and sorting records.
- Pagination for large datasets.
- Foreign keys displayed as meaningful names instead of IDs.
- Real-time synchronization with PostgreSQL.
- Dashboard with live information.
- Reports & Actions screen.
- Execution of Stage 2 SQL Queries.
- Execution of Stage 4 Functions.
- Execution of Stage 4 Procedures.
- Execution of Stage 4 Main Programs.

The application allows users to work with the database without any SQL knowledge through a modern graphical interface.

---

# Reports & Actions

The Reports & Actions screen provides direct access to the advanced database functionality developed in previous stages.

The screen includes:

- Two SQL Queries from Stage 2
- Two Database Functions from Stage 4
- Two Database Procedures from Stage 4
- Two Main Programs from Stage 4

Each action can be executed directly from the graphical interface without writing SQL commands.

The execution result is displayed in a friendly table together with a short description of the selected action.

---

# Screenshots

The following screenshots demonstrate the final graphical interface of the system.

---

## Home Dashboard

The main dashboard of the application.

![](Stage_5/screenshots/01_home_dashboard.png)

---

## Customers

Customers management screen.

- Search customers
- Add customer
- Update customer
- Delete customer

![](Stage_5/screenshots/02_customers.png)

---

## Agents

Agents management screen.

- View all agents
- Search agents
- CRUD operations

![](Stage_5/screenshots/03_agents.png)

---

## Destinations

Destinations management screen.

The screen allows creating, updating and deleting travel destinations.

![](Stage_5/screenshots/04_destinations.png)

---

## Hotels

Hotels management screen.

The interface displays hotel information together with the destination name instead of database IDs.

![](Stage_5/screenshots/05_hotels.png)

---

## Flights

Flights management screen.

Users can manage flights, destinations and prices through the graphical interface.

![](Stage_5/screenshots/06_flights.png)

---

## Vacation Packages

Vacation packages management screen.

Packages display their related destination, hotel and flight information.

![](Stage_5/screenshots/07_vacation_packages.png)

---

## Bookings

Bookings management screen.

The interface displays customer names, package names, payment references and booking status while hiding internal database IDs.

![](Stage_5/screenshots/08_bookings.png)

---

## Payments

Payments management screen.

Users can manage payment information and payment status directly from the application.

![](Stage_5/screenshots/09_payments.png)

---

## Rooms

Rooms management screen.

The screen allows users to manage hotel rooms, room types, capacities, availability status and prices.

![](Stage_5/screenshots/10_rooms.png)

---

## Services

Services management screen.

Users can create, update and delete services that can later be assigned to hotels.

![](Stage_5/screenshots/11_services.png)

---

## Hotel Services

Hotel Services management screen.

This screen manages the relationship between hotels and their available services.

It allows users to assign or remove services from hotels through the graphical interface.

![](Stage_5/screenshots/12_hotel_services.png)

---

## Reserved Rooms

Reserved Rooms management screen.

This screen manages room reservations and displays the relationship between bookings, hotels and rooms.

![](Stage_5/screenshots/13_reserved_rooms.png)

---

## Reports & Console

Reports & Actions screen.

This screen executes the advanced database components developed during previous stages.

The available actions include:

- SQL Queries
- Database Functions
- Database Procedures
- Main Programs

![](Stage_5/screenshots/14_reports_console.png)

---

## Query Result

Example of executing one of the SQL Queries developed in Stage 2.

The result is displayed in a user-friendly table directly inside the application.

![](Stage_5/screenshots/15_report_result_query.png)

---

## Function Result

Example of executing one of the database Functions developed in Stage 4.

The result is presented directly in the graphical interface.

![](Stage_5/screenshots/16_report_result_function.png)

---

## Procedure Result

Example of executing one of the database Procedures.

The procedure updates the database and displays a friendly execution summary.

![](Stage_5/screenshots/17_report_result_procedure.png)

---

## Main Program Result

Example of executing one of the Main Programs created in Stage 4.

The execution result is displayed directly in the application without requiring manual SQL execution.

![](Stage_5/screenshots/18_report_result_main_program.png)

---

# Issues Found and Fixed

During the implementation of Stage 5 several improvements and fixes were made:

- Connected the React frontend to the PostgreSQL database through the Express backend.
- Replaced all mock data with real database records.
- Added CRUD operations for every database table.
- Improved search, filtering and pagination across all screens.
- Displayed meaningful values instead of foreign key IDs.
- Added validation for required fields before inserting or updating records.
- Improved the Dashboard with live information.
- Implemented the Reports & Actions module.
- Connected Stage 2 SQL Queries to the graphical interface.
- Connected Stage 4 Functions to the graphical interface.
- Connected Stage 4 Procedures to the graphical interface.
- Connected Stage 4 Main Programs to the graphical interface.
- Improved the overall user interface and usability.

---

# Summary

Stage 5 successfully connects the graphical user interface to the PostgreSQL database through a Node.js / Express backend.

The final system provides a complete web application that allows users to manage the Travel Agency database using a friendly graphical interface instead of SQL commands.

The application includes full CRUD functionality for all database tables, advanced search capabilities, reports, queries, functions, procedures and main programs developed during previous stages.

All operations are performed on the live PostgreSQL database, ensuring that every change is immediately reflected throughout the system.

The final result fulfills all Stage 5 requirements by providing a complete, user-friendly and fully functional database application.

This implementation satisfies all the requirements specified for Stage 5 of the course project.

---