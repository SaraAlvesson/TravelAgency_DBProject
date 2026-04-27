-- הדגמת Rollback (ביטול שינוי)
BEGIN;

UPDATE Hotels
SET price_per_night = price_per_night + 5000;

SELECT * FROM Hotels LIMIT 3; -- המחיר עלה

ROLLBACK;

SELECT * FROM Hotels LIMIT 3; -- המחיר חזר לקדמותו



-- הדגמת Commit (שמירת שינוי)
BEGIN;

UPDATE Hotels
SET rating = 5
WHERE hotel_id <= 3;

SELECT * FROM Hotels WHERE hotel_id <= 3; -- לראות שינוי לפני commit

COMMIT;

SELECT * FROM Hotels WHERE hotel_id <= 3; -- לראות שהשינוי נשמר