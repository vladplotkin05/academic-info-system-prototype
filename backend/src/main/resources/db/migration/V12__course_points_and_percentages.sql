ALTER TABLE courses
    ADD COLUMN midterm_max_points INTEGER NOT NULL DEFAULT 40
        CHECK (midterm_max_points BETWEEN 0 AND 100),
    ADD COLUMN final_exam_max_points INTEGER NOT NULL DEFAULT 60
        CHECK (final_exam_max_points BETWEEN 0 AND 100),
    ADD CONSTRAINT ck_course_points_total
        CHECK (midterm_max_points + final_exam_max_points = 100);

ALTER TABLE grades
    ADD COLUMN percentage INTEGER NOT NULL DEFAULT 0
        CHECK (percentage BETWEEN 0 AND 100);

UPDATE grades
SET percentage = CASE grade_value
    WHEN 'A' THEN 95
    WHEN 'B' THEN 85
    WHEN 'C' THEN 75
    WHEN 'D' THEN 65
    WHEN 'E' THEN 55
    ELSE 50
END;
