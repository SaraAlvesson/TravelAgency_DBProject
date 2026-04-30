import random

# יצירת קובץ SQL עם כל הנתונים הגדולים
with open('big_data_final.sql', 'w', encoding='utf-8') as f:
    f.write("-- שיטה 3: סקריפט פייתון לאכלוס נתונים\n\n")

    # 1. השלמת סוכנים (עד 500)
    f.write("-- השלמת 500 סוכנים\n")
    for i in range(1, 501):
        f.write(f"INSERT INTO AGENTS (agent_id, first_name, last_name, email, phone) "
                f"VALUES ({i}, 'Agent{i}', 'Smith', 'agent{i}@agency.com', '054-{i:07}');\n")

    # 2. יצירת 20,000 לקוחות
    f.write("\n-- יצירת 20,000 לקוחות\n")
    for i in range(1, 20001):
        f.write(
            f"INSERT INTO CUSTOMERS (customer_id, first_name, last_name, email, phone, birth_date, passport_number) "
            f"VALUES ({i}, 'User{i}', 'Last{i}', 'user{i}@mail.com', '050-{i:07}', TO_DATE('1990-01-01', 'YYYY-MM-DD'), 'P{i:08}');\n")

    # 3. יצירת 20,000 הזמנות
    f.write("\n-- יצירת 20,000 הזמנות\n")
    for i in range(1, 20001):
        cust_id = random.randint(1, 20000)
        pkg_id = random.randint(1, 500)
        agent_id = random.randint(1, 500)
        f.write(
            f"INSERT INTO BOOKINGS (booking_id, booking_date, travelers_count, status, customer_id, package_id, agent_id) "
            f"VALUES ({i}, TO_DATE('2026-03-18', 'YYYY-MM-DD'), {random.randint(1, 5)}, 'Confirmed', {cust_id}, {pkg_id}, {agent_id});\n")
    # 4. הוספת עוד 500 תשלומים (ממשיך מ-5000)
    f.write("\n-- הוספת עוד 500 תשלומים\n")
    payment_methods = ['Credit Card', 'Cash', 'PayPal', 'Bank Transfer']
    payment_statuses = ['Paid', 'Pending', 'Failed', 'Refunded']

    for i in range(5001, 5150):
        amount = round(random.uniform(100, 10000), 2)
        month = random.randint(1, 12)
        day = random.randint(1, 28)
        booking_id = random.randint(1, 20000)

        f.write(
            f"INSERT INTO PAYMENTS (payment_id, amount, payment_date, payment_method, payment_status, booking_id) "
            f"VALUES ({i}, {amount}, TO_DATE('2026-{month:02d}-{day:02d}', 'YYYY-MM-DD'), "
            f"'{random.choice(payment_methods)}', '{random.choice(payment_statuses)}', {booking_id});\n"
        )
print("Success! Created 'big_data_final.sql' in your folder.")