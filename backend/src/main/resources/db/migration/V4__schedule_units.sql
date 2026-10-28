CREATE TABLE schedule_units (
    id          BIGSERIAL PRIMARY KEY,
    course_id   BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    day_of_week VARCHAR(10) NOT NULL CHECK (day_of_week IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY')),
    start_time  TIME NOT NULL,
    end_time    TIME NOT NULL,
    room        VARCHAR(50) NOT NULL,
    CONSTRAINT ck_schedule_unit_time CHECK (end_time > start_time)
);

CREATE INDEX idx_schedule_unit_course_day ON schedule_units(course_id, day_of_week, start_time);
