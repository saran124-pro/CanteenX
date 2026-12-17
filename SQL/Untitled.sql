
USE canteenx;

CREATE TABLE students (
    student_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
DESCRIBE students;


USE canteenx;

ALTER TABLE orders
ADD COLUMN student_id INT NULL AFTER token;

ALTER TABLE orders
ADD CONSTRAINT fk_orders_students
FOREIGN KEY (student_id)
REFERENCES students(student_id)
ON DELETE SET NULL;
DESCRIBE orders;

SELECT student_id, name, email, password FROM students;