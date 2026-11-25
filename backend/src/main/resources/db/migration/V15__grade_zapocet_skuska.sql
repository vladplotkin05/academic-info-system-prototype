-- Rozpis hodnotenia: body za zápočet (0 – 40 b.) a skúšku (0 – 60 b.) + povolenie stavu 'Z' (len zápočet)
ALTER TABLE grades ADD COLUMN IF NOT EXISTS zapocet_points INTEGER;
ALTER TABLE grades ADD COLUMN IF NOT EXISTS skuska_points INTEGER;
ALTER TABLE grades ADD COLUMN IF NOT EXISTS zapocet_only BOOLEAN DEFAULT FALSE;

ALTER TABLE grades DROP CONSTRAINT IF EXISTS grades_grade_value_check;
ALTER TABLE grades DROP CONSTRAINT IF EXISTS ck_grades_grade_value;
ALTER TABLE grades ALTER COLUMN grade_value TYPE VARCHAR(16);
ALTER TABLE grades ADD CONSTRAINT ck_grades_grade_value CHECK (grade_value IN ('A', 'B', 'C', 'D', 'E', 'FX', 'Z'));
