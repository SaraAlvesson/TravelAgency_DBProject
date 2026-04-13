COPY destinations(id, name, country)
FROM 'destinations.csv'
DELIMITER ','
CSV HEADER;