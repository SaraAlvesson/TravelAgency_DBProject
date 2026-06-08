-- =====================================================
-- PROCEDURE 1: Update_Booking_Status
-- =====================================================
-- תיאור: פרוצדורה המעדכנת את סטטוס הזמנה בהתאם
-- לסטטוס התשלום. משדרגת הזמנות שנשלמו לסטטוס "Confirmed"
-- ומורידה הזמנות שלא שולמו ל-"Pending".
--
-- אלמנטים:
-- - Explicit Cursor (לעיבוד כל הזמנות)
-- - DML: SELECT, UPDATE
-- - Exception Handling עם ROLLBACK
-- - Loops (WHILE עם cursor)
-- - Branching (IF-THEN-ELSE עם מספר תנאים)
-- - Records (משתנה record)
-- =====================================================

CREATE OR REPLACE PROCEDURE Update_Booking_Status()
LANGUAGE plpgsql
AS $$
DECLARE
    v_updated_count INT := 0;
    v_failed_count INT := 0;
    v_total_bookings INT := 0;
    
    -- Explicit Cursor לכל הזמנות
    CURSOR bookings_cursor IS
        SELECT 
            b.booking_id,
            b.customer_id,
            b.package_id,
            b.status,
            COALESCE(SUM(p.amount), 0) AS total_paid,
            (SELECT price_per_person FROM VACATIONPACKAGES WHERE package_id = b.package_id) AS package_price,
            b.travelers_count
        FROM BOOKINGS b
        LEFT JOIN PAYMENTS p ON b.booking_id = p.booking_id AND p.payment_status = 'Paid'
        GROUP BY b.booking_id, b.customer_id, b.package_id, b.status, b.travelers_count;
    
    v_booking_record bookings_cursor%ROWTYPE;
    v_expected_payment NUMERIC(12,2);
    v_new_status VARCHAR(20);
    
BEGIN
    RAISE NOTICE '========== התחלת עדכון סטטוסי הזמנות ==========';
    
    OPEN bookings_cursor;
    
    LOOP
        FETCH bookings_cursor INTO v_booking_record;
        EXIT WHEN bookings_cursor%NOTFOUND;
        
        v_total_bookings := v_total_bookings + 1;
        v_expected_payment := COALESCE(v_booking_record.package_price * v_booking_record.travelers_count, 0);
        v_new_status := v_booking_record.status;
        
        BEGIN
            -- Branching: בדיקה אם קיבלנו את כל התשלום
            IF v_booking_record.total_paid >= v_expected_payment AND v_booking_record.total_paid > 0 THEN
                v_new_status := 'Confirmed';
                
            -- בדיקה אם קיבלנו תשלום חלקי
            ELSIF v_booking_record.total_paid > 0 AND v_booking_record.total_paid < v_expected_payment THEN
                v_new_status := 'Partially Paid';
                
            -- אין תשלום בכלל
            ELSE
                v_new_status := 'Pending';
            END IF;
            
            -- עדכון רק אם הסטטוס השתנה (DML: UPDATE)
            IF v_new_status <> v_booking_record.status THEN
                UPDATE BOOKINGS
                SET status = v_new_status
                WHERE booking_id = v_booking_record.booking_id;
                
                v_updated_count := v_updated_count + 1;
                
                RAISE NOTICE 'הזמנה ID: % - סטטוס משודרג מ-% ל-%',
                    v_booking_record.booking_id, v_booking_record.status, v_new_status;
            END IF;
            
        EXCEPTION
            WHEN OTHERS THEN
                v_failed_count := v_failed_count + 1;
                RAISE WARNING 'שגיאה בעדכון הזמנה ID %: %',
                    v_booking_record.booking_id, SQLERRM;
                -- המשך לולאה גם אחרי שגיאה
                CONTINUE;
        END;
    END LOOP;
    
    CLOSE bookings_cursor;
    
    RAISE NOTICE '========== סיכום עדכון ==========';
    RAISE NOTICE 'סה"כ הזמנות בדוק: %', v_total_bookings;
    RAISE NOTICE 'הזמנות שעודכנו: %', v_updated_count;
    RAISE NOTICE 'הזמנות שנכשלו: %', v_failed_count;
    RAISE NOTICE '==================================';

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'שגיאה קריטית בפרוצדורת Update_Booking_Status: %', SQLERRM;
END;
$$;

-- =====================================================
-- בדיקת Procedure 1
-- =====================================================
SELECT 'Procedure 1 - Update_Booking_Status' AS test;

-- הדפסת סטטוס הזמנות לפני העדכון
SELECT booking_id, status FROM BOOKINGS LIMIT 10;

-- הרצת הפרוצדורה
CALL Update_Booking_Status();

-- הדפסת סטטוס הזמנות אחרי העדכון
SELECT booking_id, status FROM BOOKINGS LIMIT 10;