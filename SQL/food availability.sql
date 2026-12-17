USE canteenx;

CREATE TABLE food_availability (
    item_id INT PRIMARY KEY,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO food_availability (item_id, available)
VALUES
(1, TRUE),
(2, TRUE),
(3, TRUE),
(4, TRUE),
(5, TRUE),
(6, TRUE),
(7, TRUE),
(8, TRUE);

SELECT * FROM food_availability;