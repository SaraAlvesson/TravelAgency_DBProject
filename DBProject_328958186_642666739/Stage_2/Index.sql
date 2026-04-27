-- 1.האינדקס נועד לשפר חיפוש לקוחות לפי מספר טלפון.
CREATE INDEX idx_customer_phone ON CUSTOMERS(phone);

-- 2. האינדקס נועד לשפר חיפוש תשלומים לפי מזהה הזמנה
CREATE INDEX idx_payment_booking ON PAYMENTS(booking_id);

-- 3. אינדקס על מחיר חבילת נופש (לסינון לפי תקציב)
CREATE INDEX idx_package_price ON VacationPackages(price_per_person);