CREATE TABLE grades (
    id           BIGSERIAL PRIMARY KEY,
    student_id   BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    course_id    BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    grade_value  VARCHAR(2) NOT NULL CHECK (grade_value IN ('A', 'B', 'C', 'D', 'E', 'FX')),
    academic_year VARCHAR(9) NOT NULL CHECK (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
    CONSTRAINT uq_grade_student_course_year UNIQUE (student_id, course_id, academic_year)
);

CREATE INDEX idx_grade_student_year ON grades(student_id, academic_year DESC);
