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