CREATE TABLE IF NOT EXISTS Rooms (
    room_id INT PRIMARY KEY,
    hotel_id INT NOT NULL,
    room_type VARCHAR(50),
    capacity INT,
    beds INT,
    price_per_night NUMERIC(10,2),
    availability_status VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS Services (
    service_id INT PRIMARY KEY,
    service_name VARCHAR(50),
    service_description VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS Service_Hotel (
    service_id INT,
    hotel_id INT,
    PRIMARY KEY (service_id, hotel_id)
);

CREATE TABLE IF NOT EXISTS Reserved_In (
    booking_id INT,
    room_id INT,
    hotel_id INT,
    PRIMARY KEY (booking_id, room_id, hotel_id)
);

ALTER TABLE Rooms
ADD CONSTRAINT fk_rooms_hotels
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;

ALTER TABLE Service_Hotel
ADD CONSTRAINT fk_servicehotel_service
FOREIGN KEY (service_id) REFERENCES Services(service_id)
ON DELETE CASCADE;

ALTER TABLE Service_Hotel
ADD CONSTRAINT fk_servicehotel_hotel
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_booking
FOREIGN KEY (booking_id) REFERENCES BOOKINGS(booking_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_room
FOREIGN KEY (room_id) REFERENCES Rooms(room_id)
ON DELETE CASCADE;

ALTER TABLE Reserved_In
ADD CONSTRAINT fk_reservedin_hotel
FOREIGN KEY (hotel_id) REFERENCES HOTELS(hotel_id)
ON DELETE CASCADE;