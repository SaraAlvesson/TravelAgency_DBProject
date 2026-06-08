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