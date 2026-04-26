-- הדגמת Rollback (ביטול שינוי)
BEGIN;
UPDATE Hotels SET price_per_night = price_per_night + 5000;
SELECT * FROM Hotels LIMIT 3; -- תראי שהמחיר עלה
ROLLBACK;
SELECT * FROM Hotels LIMIT 3; -- תראי שהמחיר חזר לקדמותו

-- הדגמת Commit (שמירת שינוי)
BEGIN;
UPDATE Payments SET payment_status = 'Refunded' WHERE payment_id = 1;
COMMIT;
SELECT * FROM Payments WHERE payment_id = 1; -- השינוי נשמר סופית