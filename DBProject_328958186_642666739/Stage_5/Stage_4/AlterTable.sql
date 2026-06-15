-- =====================================================
-- AlterTable.sql - Stage 4
-- =====================================================
-- תיאור: קובץ המכיל את כל פקודות ALTER TABLE
-- שדרושות ל-Stage 4 לתיכנות

-- =====================================================
-- BOOKINGS - הוספת עמודות לתיכנות
-- =====================================================

-- בדוק אם העמודות כבר קיימות לפני הוספה
ALTER TABLE BOOKINGS
ADD COLUMN IF NOT EXISTS last_modified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE BOOKINGS
ADD COLUMN IF NOT EXISTS notes TEXT;

-- =====================================================
-- ROOMS - עדכון הערות לעמודה booking_id
-- =====================================================
ALTER TABLE ROOMS
ADD COLUMN IF NOT EXISTS booking_id INT;
-- וודא שה-booking_id יכול להיות NULL (בחדרים שאינם מוזמים)
ALTER TABLE ROOMS
ALTER COLUMN booking_id DROP NOT NULL;

-- =====================================================
-- PAYMENTS - הוספת עמודות עבור מעקב
-- =====================================================

ALTER TABLE PAYMENTS
ADD COLUMN IF NOT EXISTS payment_reference_code VARCHAR(50);

ALTER TABLE PAYMENTS
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- =====================================================
-- VACATIONPACKAGES - הוספת עמודה לתיאור
-- =====================================================

ALTER TABLE VACATIONPACKAGES
ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE VACATIONPACKAGES
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- =====================================================
-- CUSTOMERS - הוספת שדות אפציוניים
-- =====================================================

ALTER TABLE CUSTOMERS
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;

ALTER TABLE CUSTOMERS
ADD COLUMN IF NOT EXISTS preferred_destination VARCHAR(100);

-- =====================================================
-- AGENTS - הוספת שדות למעקב ביצועים
-- =====================================================

ALTER TABLE AGENTS
ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(5,2) DEFAULT 5.00;

ALTER TABLE AGENTS
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- =====================================================
-- HOTELS - הוספת עמודות לדירוג
-- =====================================================

ALTER TABLE HOTELS
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(3,2);

ALTER TABLE HOTELS
ADD COLUMN IF NOT EXISTS review_count INT DEFAULT 0;

-- =====================================================
-- DESTINATIONS - הוספת עמודה לפופולריות
-- =====================================================

ALTER TABLE DESTINATIONS
ADD COLUMN IF NOT EXISTS popularity_score INT DEFAULT 0;

ALTER TABLE DESTINATIONS
ADD COLUMN IF NOT EXISTS best_season VARCHAR(50);

-- =====================================================
-- SERVICES - הוספת עמודות למחיר ודירוג
-- =====================================================

ALTER TABLE SERVICES
ADD COLUMN IF NOT EXISTS service_price NUMERIC(10,2);

ALTER TABLE SERVICES
ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT FALSE;

-- =====================================================
-- FLIGHTS - הוספת עמודות למעקב
-- =====================================================

ALTER TABLE FLIGHTS
ADD COLUMN IF NOT EXISTS seats_available INT DEFAULT 0;

ALTER TABLE FLIGHTS
ADD COLUMN IF NOT EXISTS is_cancelled BOOLEAN DEFAULT FALSE;