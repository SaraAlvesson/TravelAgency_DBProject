CREATE OR REPLACE FUNCTION Calculate_Agent_Revenue(p_agent_id INT)
RETURNS NUMERIC(12,2)
LANGUAGE plpgsql
AS $$
DECLARE
    v_total_revenue NUMERIC(12,2) := 0;
    v_booking_count INT := 0;
    v_avg_payment NUMERIC(12,2);

    agent_payments_cursor CURSOR FOR
        SELECT p.amount
        FROM PAYMENTS p
        JOIN BOOKINGS b ON p.booking_id = b.booking_id
        WHERE b.agent_id = p_agent_id;

    v_payment_record RECORD;

BEGIN

    OPEN agent_payments_cursor;

    LOOP
        FETCH agent_payments_cursor INTO v_payment_record;
        EXIT WHEN NOT FOUND;

        v_total_revenue := v_total_revenue + COALESCE(v_payment_record.amount,0);
        v_booking_count := v_booking_count + 1;
    END LOOP;

    CLOSE agent_payments_cursor;

    RETURN v_total_revenue;

END;
$$;