-- Samostatná rola pre referát ubytovania ŠDaJ (predtým bola ubytovačka vedená ako REGISTRAR)
ALTER TABLE students DROP CONSTRAINT IF EXISTS ck_students_role;
ALTER TABLE students ADD CONSTRAINT ck_students_role CHECK (role IN ('STUDENT', 'TEACHER', 'REGISTRAR', 'UBYTOVACKA', 'ADMIN'));
UPDATE students SET role = 'UBYTOVACKA' WHERE personal_number = 'UBYTOVACKA';
