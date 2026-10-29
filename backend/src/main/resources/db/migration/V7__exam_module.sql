CREATE TABLE exams (
    id              BIGSERIAL PRIMARY KEY,
    course_id       BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    date_time       TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    room            VARCHAR(50) NOT NULL,
    capacity        INTEGER NOT NULL CHECK (capacity > 0),
    occupied_places INTEGER NOT NULL DEFAULT 0,
    version         BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT ck_exam_occupied_places CHECK (occupied_places >= 0 AND occupied_places <= capacity),
    CONSTRAINT uq_exam_course_datetime_room UNIQUE (course_id, date_time, room)
);

CREATE TABLE exam_enrollments (
    id          BIGSERIAL PRIMARY KEY,
    student_id  BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    exam_id     BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_exam_enrollment_student_exam UNIQUE (student_id, exam_id)
);

CREATE INDEX idx_exam_course_datetime ON exams(course_id, date_time);
CREATE INDEX idx_exam_enrollment_student ON exam_enrollments(student_id);
