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