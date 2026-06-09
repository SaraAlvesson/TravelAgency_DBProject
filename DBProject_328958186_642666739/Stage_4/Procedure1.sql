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