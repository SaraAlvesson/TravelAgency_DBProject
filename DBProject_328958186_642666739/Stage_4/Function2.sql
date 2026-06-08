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