CREATE TABLE students (
    id BIGSERIAL PRIMARY KEY,
    personal_number VARCHAR(20) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL
);

CREATE TABLE courses (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    credits INTEGER NOT NULL,
    capacity INTEGER NOT NULL
);

CREATE TABLE course_prerequisites (
    course_id BIGINT NOT NULL REFERENCES courses(id),
    prerequisite_id BIGINT NOT NULL REFERENCES courses(id),
    PRIMARY KEY (course_id, prerequisite_id),
    CONSTRAINT ck_course_prerequisite_not_self CHECK (course_id <> prerequisite_id)
);

CREATE TABLE enrollments (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id),
    course_id BIGINT NOT NULL REFERENCES courses(id),
    status VARCHAR(20) NOT NULL,
    enrolled_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_enrollment_student_status ON enrollments(student_id, status);
CREATE INDEX idx_enrollment_course_status ON enrollments(course_id, status);
