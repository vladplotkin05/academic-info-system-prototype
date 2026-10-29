ALTER TABLE students ADD COLUMN password VARCHAR(255);

UPDATE students
SET password = 'heslo123'
WHERE password IS NULL;

ALTER TABLE students ALTER COLUMN password SET NOT NULL;
