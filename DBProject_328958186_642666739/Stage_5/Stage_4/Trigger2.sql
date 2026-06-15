-- =====================================================
-- TRIGGER 2: Room_Availability_Status_Update
-- =====================================================
-- תיאור: טריגר המעדכן אוטומטית את סטטוס זמינות
-- החדרים בהתאם להזמנות. כאשר חדר מוזמן, הוא הופך
-- ל-"Reserved", וכאשר ההזמנה מבוטלת הוא חוזר ל-"Available".
--
-- סוג Trigger: AFTER INSERT/DELETE ב-RESERVED_IN
-- אלמנטים:
-- - Trigger action (AFTER INSERT/DELETE)
-- - Branching (TG_OP)
-- - DML: UPDATE
-- - Exception Handling
-- =====================================================

CREATE OR REPLACE FUNCTION room_reservation_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
    v_room_status VARCHAR(20);
    v_reserved_count INT;
    v_action_type VARCHAR(10);
    
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_action_type := 'הזמנה';
        
        -- בדוק אם החדר כבר מוזמן
        SELECT COUNT(*) INTO v_reserved_count
        FROM RESERVED_IN
        WHERE room_id = NEW.room_id
          AND hotel_id = NEW.hotel_id
          AND booking_id <> NEW.booking_id;
        
        IF v_reserved_count > 0 THEN
            RAISE WARNING 'חדר ID: % כבר מוזמן! הזמנה ID: %',
                NEW.room_id, NEW.booking_id;
        END IF;
        
        -- עדכן את סטטוס החדר ל-"Reserved"
        UPDATE ROOMS
        SET availability_status = 'Reserved',
            booking_id = NEW.booking_id
        WHERE room_id = NEW.room_id
          AND hotel_id = NEW.hotel_id;
        
        RAISE NOTICE 'חדר ID: % בהמלון ID: % עדכן לסטטוס "Reserved" (הזמנה: %)',
            NEW.room_id, NEW.hotel_id, NEW.booking_id;
            
    ELSIF TG_OP = 'DELETE' THEN
        v_action_type := 'ביטול';
        
        -- בדוק אם יש הזמנות אחרות לחדר זה
        SELECT COUNT(*) INTO v_reserved_count
        FROM RESERVED_IN
        WHERE room_id = OLD.room_id
          AND hotel_id = OLD.hotel_id;
        
        IF v_reserved_count = 0 THEN
            -- אם אין הזמנות אחרות, החדר חוזר להיות זמין
            UPDATE ROOMS
            SET availability_status = 'Available',
                booking_id = NULL
            WHERE room_id = OLD.room_id
              AND hotel_id = OLD.hotel_id;
            
            RAISE NOTICE 'חדר ID: % בהמלון ID: % חוזר לסטטוס "Available" (ביטול הזמנה: %)',
                OLD.room_id, OLD.hotel_id, OLD.booking_id;
        ELSE
            RAISE NOTICE 'חדר ID: % עדיין מוזמן עבור הזמנות אחרות',
                OLD.room_id;
        END IF;
    END IF;
    
    -- החזר את ערך שורה תלוי בסוג הטריגר
    IF TG_OP = 'INSERT' THEN
        RETURN NEW;
    ELSE
        RETURN OLD;
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'שגיאה בטריגר Room_Availability_Status_Update: %', SQLERRM;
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

-- =====================================================
-- בדיקת Trigger 2
-- =====================================================
SELECT 'Trigger 2 - Room_Availability_Status_Update' AS test;

-- הדפס חדרים זמינים לפני
SELECT room_id, availability_status, booking_id FROM ROOMS LIMIT 5;

-- בדוק אם יש הזמנות וחדרים להוסיף
DO $$
DECLARE
    v_booking_id INT;
    v_room_id INT;
    v_hotel_id INT;
BEGIN
    -- קבל הזמנה חדשה וחדר לדוגמה
    SELECT booking_id INTO v_booking_id 
    FROM BOOKINGS LIMIT 1;
    
    SELECT room_id, hotel_id INTO v_room_id, v_hotel_id 
    FROM ROOMS 
    WHERE availability_status = 'Available'
    LIMIT 1;
    
    IF v_booking_id IS NOT NULL AND v_room_id IS NOT NULL THEN
        -- הוסף הזמנה של חדר
        INSERT INTO RESERVED_IN (booking_id, room_id, hotel_id)
        VALUES (v_booking_id, v_room_id, v_hotel_id);
        
        RAISE NOTICE 'הזמנת חדר: booking_id = %, room_id = %', v_booking_id, v_room_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- הדפס חדרים זמינים אחרי
SELECT room_id, availability_status, booking_id FROM ROOMS LIMIT 5;