-- 1. אילוץ המגביל את שיטת התשלום לערכים מסוימים בלבד
ALTER TABLE Payments
ADD CONSTRAINT chk_payment_method
CHECK (payment_method IN ('Credit Card', 'Cash', 'PayPal', 'Bank Transfer'));

-- 2. אילוץ המוודא שדירוג מלון הוא בין 1 ל-5 בלבד
ALTER TABLE Hotels
ADD CONSTRAINT chk_hotel_rating
CHECK (rating >= 1 AND rating <= 5);

UPDATE FLIGHTS
SET return_date = departure_date + INTERVAL '7 days'
WHERE return_date < departure_date;

-- 3. אילוץ המוודא שתאריך חזרה הוא אחרי (או שווה) לתאריך יציאה בטיסות
ALTER TABLE Flights
ADD CONSTRAINT chk_flight_dates
CHECK (return_date >= departure_date);