-- 1. Rozšírenie tabuľky odovzdaných zadaní (submissions) o názov zadania, poznámku, hodnotenie vyučujúceho a čas
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS assignment_title VARCHAR(200);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS student_note VARCHAR(600);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS file_size_bytes BIGINT DEFAULT 0;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS awarded_points INTEGER;
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS teacher_feedback VARCHAR(600);
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ DEFAULT NOW();

-- 2. Elektronické žiadosti študentov na študijné oddelenie / dekanát fakulty
CREATE TABLE IF NOT EXISTS student_requests (
    id                  BIGSERIAL PRIMARY KEY,
    student_id          BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    request_type        VARCHAR(80) NOT NULL,
    subject             VARCHAR(220) NOT NULL,
    reason              TEXT NOT NULL,
    academic_year       VARCHAR(16) NOT NULL DEFAULT '2026/2027',
    status              VARCHAR(30) NOT NULL DEFAULT 'PODANA',
    registrar_comment   TEXT,
    decided_by          VARCHAR(140),
    decision_code       VARCHAR(60),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decided_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_student_requests_student ON student_requests(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_requests_status ON student_requests(status, created_at DESC);
