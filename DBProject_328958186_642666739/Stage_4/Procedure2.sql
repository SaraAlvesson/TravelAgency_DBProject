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