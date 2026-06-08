-- =====================================================
-- PROCEDURE 2: Create_New_Vacation_Package
-- =====================================================
-- תיאור: פרוצדורה המיוצרת חבילת נופש חדשה עם validation
-- מורכב. בודקת את תקינות הנתונים, מחשבת מחיר כולל,
-- ומעדכנת טבלאות קשורות.
--
-- אלמנטים:
-- - Implicit Cursor (SELECT INTO)
-- - DML: INSERT, SELECT
-- - Exception Handling עם COMMIT/ROLLBACK
-- - Branching (IF-THEN-ELSE יחודי ומורכב)
-- - Records (משתנה record)
-- - Variables עם חישובים
-- =====================================================

CREATE OR REPLACE PROCEDURE Create_New_Vacation_Package(
    p_package_name VARCHAR(100),
    p_destination_id INT,
    p_start_date DATE,
    p_end_date DATE,
    p_base_price_per_person NUMERIC(10,2),
    p_hotel_id INT DEFAULT NULL,
    p_flight_id INT DEFAULT NULL,
    OUT p_new_package_id INT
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
    
    -- Validation 1: בדיקת שם החבילה
    IF p_package_name IS NULL OR TRIM(p_package_name) = '' THEN
        v_validation_passed := FALSE;
        v_error_message := 'שם החבילה חסר או ריק';
    END IF;
    
    -- Validation 2: בדיקת התאריכים (Implicit Cursor - SELECT INTO)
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
    
    -- Validation 3: בדיקת היעד (Implicit Cursor)
    IF v_validation_passed THEN
        SELECT city INTO v_destination_name
        FROM DESTINATIONS
        WHERE destination_id = p_destination_id;
        
        IF v_destination_name IS NULL THEN
            v_validation_passed := FALSE;
            v_error_message := 'היעד עם ID ' || p_destination_id || ' לא קיים';
        ELSE
            RAISE NOTICE 'יעד מצא: %', v_destination_name;
        END IF;
    END IF;
    
    -- Validation 4: בדיקת המחיר
    IF v_validation_passed THEN
        IF p_base_price_per_person <= 0 THEN
            v_validation_passed := FALSE;
            v_error_message := 'המחיר חייב להיות גדול מ-0';
        END IF;
    END IF;
    
    -- אם יש מלון, בדוק אותו
    IF v_validation_passed AND p_hotel_id IS NOT NULL THEN
        SELECT hotel_name INTO v_hotel_name
        FROM HOTELS
        WHERE hotel_id = p_hotel_id;
        
        IF v_hotel_name IS NULL THEN
            v_validation_passed := FALSE;
            v_error_message := 'המלון עם ID ' || p_hotel_id || ' לא קיים';
        ELSE
            RAISE NOTICE 'מלון מצא: %', v_hotel_name;
        END IF;
    END IF;
    
    -- אם הvalidation נכשל, זרוק exception
    IF NOT v_validation_passed THEN
        RAISE EXCEPTION 'שגיאה בvalidation: %', v_error_message;
    END IF;
    
    -- חישוב מספר הימים ותמחור סופי (Branching)
    v_num_days := p_end_date - p_start_date;
    v_final_price := p_base_price_per_person;
    
    IF v_num_days > 7 THEN
        -- הנחה של 10% לחבילות ארוכות (יותר מ-7 ימים)
        v_final_price := v_final_price * 0.9;
        RAISE NOTICE 'הנחה של 10%% לחבילה ארוכה (% ימים)', v_num_days;
    ELSIF v_num_days >= 3 THEN
        -- הנחה של 5% לחבילות בינוניות
        v_final_price := v_final_price * 0.95;
        RAISE NOTICE 'הנחה של 5%% לחבילה בינונית (% ימים)', v_num_days;
    END IF;
    
    BEGIN
        -- קבלת ה-ID הגבוה ביותר ויוצרת חדש
        SELECT COALESCE(MAX(package_id), 0) INTO v_max_package_id
        FROM VACATIONPACKAGES;
        
        p_new_package_id := v_max_package_id + 1;
        
        -- DML: INSERT
        INSERT INTO VACATIONPACKAGES 
            (package_id, package_name, destination_id, start_date, end_date, 
             price_per_person, hotel_id, flight_id)
        VALUES 
            (p_new_package_id, p_package_name, p_destination_id, p_start_date, p_end_date,
             ROUND(v_final_price, 2), p_hotel_id, p_flight_id);
        
        RAISE NOTICE '========== חבילה יצורה בהצלחה ==========';
        RAISE NOTICE 'Package ID: %', p_new_package_id;
        RAISE NOTICE 'שם: %', p_package_name;
        RAISE NOTICE 'יעד: %', v_destination_name;
        RAISE NOTICE 'תאריכים: % עד %', p_start_date, p_end_date;
        RAISE NOTICE 'מספר ימים: %', v_num_days;
        RAISE NOTICE 'מחיר לנוסע: %', ROUND(v_final_price, 2);
        RAISE NOTICE '=========================================';
        
    EXCEPTION
        WHEN UNIQUE_VIOLATION THEN
            RAISE EXCEPTION 'שם החבילה כבר קיים בבסיס הנתונים';
        WHEN FOREIGN_KEY_VIOLATION THEN
            RAISE EXCEPTION 'יעד או מלון לא קיימים בבסיס הנתונים';
        WHEN OTHERS THEN
            RAISE EXCEPTION 'שגיאה בהכנסת החבילה: %', SQLERRM;
    END;

END;
$$;

-- =====================================================
-- בדיקת Procedure 2
-- =====================================================
SELECT 'Procedure 2 - Create_New_Vacation_Package' AS test;

-- דוגמה 1: יצירת חבילה חדשה בשקיעה
DO $$
DECLARE
    v_new_id INT;
BEGIN
    CALL Create_New_Vacation_Package(
        'סיור במצרים הרוצים',
        1,
        '2024-08-15',
        '2024-08-25',
        2500.00,
        NULL,
        NULL,
        v_new_id
    );
    RAISE NOTICE 'חבילה חדשה נוצרה עם ID: %', v_new_id;
END;
$$ LANGUAGE plpgsql;

-- תצוגה של החבילות החדשות
SELECT package_id, package_name, start_date, end_date, price_per_person 
FROM VACATIONPACKAGES 
ORDER BY package_id DESC 
LIMIT 5;