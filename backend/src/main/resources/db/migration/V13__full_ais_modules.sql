-- 1. Rozšírenie rolí v tabuľke students (STUDENT, TEACHER, REGISTRAR, ADMIN) + prepojenie na katedru a program
ALTER TABLE students DROP CONSTRAINT IF EXISTS ck_students_role;
ALTER TABLE students ADD CONSTRAINT ck_students_role CHECK (role IN ('STUDENT', 'TEACHER', 'REGISTRAR', 'ADMIN'));

ALTER TABLE students
    ADD COLUMN IF NOT EXISTS email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS titles VARCHAR(100),
    ADD COLUMN IF NOT EXISTS study_program_code VARCHAR(30) DEFAULT 'INFORMATIKA-BC',
    ADD COLUMN IF NOT EXISTS study_year INTEGER DEFAULT 2,
    ADD COLUMN IF NOT EXISTS faculty_code VARCHAR(20) DEFAULT 'FEI';

-- 2. Študijné programy (StudyProgram)
CREATE TABLE IF NOT EXISTS study_programs (
    id                  BIGSERIAL PRIMARY KEY,
    faculty_id          BIGINT NOT NULL REFERENCES faculty(id) ON DELETE CASCADE,
    code                VARCHAR(30) NOT NULL UNIQUE,
    name                VARCHAR(255) NOT NULL,
    degree              VARCHAR(20) NOT NULL CHECK (degree IN ('Bc.', 'Ing.', 'PhD.')),
    study_form          VARCHAR(20) NOT NULL DEFAULT 'DENNA' CHECK (study_form IN ('DENNA', 'EXTERNA')),
    standard_length_years INTEGER NOT NULL DEFAULT 3,
    total_credits       INTEGER NOT NULL DEFAULT 180
);

-- 3. Prepojenie predmetov na katedru a garanta/učiteľa
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS department_code VARCHAR(20) DEFAULT 'KPI',
    ADD COLUMN IF NOT EXISTS teacher_name VARCHAR(150) DEFAULT 'doc. Ing. Peter Skúšobný, PhD.',
    ADD COLUMN IF NOT EXISTS recommended_year INTEGER DEFAULT 2;

-- 4. Zápisový list (EnrollmentSheet: DRAFT -> ODOSLANY -> SCHVALENY / VRATENY / OTVORENY_REFERENTOM)
CREATE TABLE IF NOT EXISTS enrollment_sheets (
    id                  BIGSERIAL PRIMARY KEY,
    student_id          BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    academic_year       VARCHAR(9) NOT NULL CHECK (academic_year ~ '^[0-9]{4}/[0-9]{4}$'),
    study_year          INTEGER NOT NULL DEFAULT 2,
    status              VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
                            CHECK (status IN ('DRAFT', 'ODOSLANY', 'SCHVALENY', 'VRATENY', 'OTVORENY_REFERENTOM')),
    registrar_comment   VARCHAR(500),
    signed_by           VARCHAR(150),
    signed_at           TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_enrollment_sheet_student_year UNIQUE (student_id, academic_year)
);

-- 5. Záverečné práce: Témy (ThesisTopic)
CREATE TABLE IF NOT EXISTS thesis_topics (
    id                  BIGSERIAL PRIMARY KEY,
    title_sk            VARCHAR(255) NOT NULL,
    title_en            VARCHAR(255) NOT NULL,
    description         TEXT NOT NULL,
    thesis_type         VARCHAR(10) NOT NULL CHECK (thesis_type IN ('BP', 'DP', 'DizP')),
    program_code        VARCHAR(30) NOT NULL,
    department_code     VARCHAR(20) NOT NULL,
    supervisor_id       BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    academic_year       VARCHAR(9) NOT NULL DEFAULT '2026/2027',
    status              VARCHAR(30) NOT NULL DEFAULT 'ZVEREJNENA'
                            CHECK (status IN ('NAVRHNUTA', 'SCHVALENA_KATEDROU', 'ZVEREJNENA', 'PRIDELENA', 'VRATENA', 'UZAVRETA')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Záverečné práce: Pridelená práca, CRZP, posudky a obhajoba (Thesis)
CREATE TABLE IF NOT EXISTS theses (
    id                      BIGSERIAL PRIMARY KEY,
    topic_id                BIGINT NOT NULL UNIQUE REFERENCES thesis_topics(id) ON DELETE CASCADE,
    student_id              BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    supervisor_id           BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    opponent_name           VARCHAR(150),
    status                  VARCHAR(40) NOT NULL DEFAULT 'ZADANA'
                                CHECK (status IN ('PRIHLASENA', 'ZADANA', 'V_RIESENI', 'ODOVZDANA', 'V_KONTROLE_CRZP', 'PRIPRAVENA_NA_OBHAJOBU', 'OBHAJENA', 'NEOBHAJENA')),
    abstract_sk             TEXT,
    keywords                VARCHAR(255),
    file_name               VARCHAR(255),
    crzp_external_id        VARCHAR(60),
    plagiarism_score        NUMERIC(5, 2),
    supervisor_review       TEXT,
    supervisor_grade        VARCHAR(2),
    opponent_review         TEXT,
    opponent_grade          VARCHAR(2),
    defense_date            TIMESTAMP WITHOUT TIME ZONE,
    defense_room            VARCHAR(50),
    final_grade             VARCHAR(2),
    submitted_at            TIMESTAMPTZ,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Audit Log (AuditLog)
CREATE TABLE IF NOT EXISTS audit_logs (
    id                  BIGSERIAL PRIMARY KEY,
    actor_username      VARCHAR(100) NOT NULL,
    actor_role          VARCHAR(30) NOT NULL,
    action              VARCHAR(100) NOT NULL,
    entity_type         VARCHAR(60) NOT NULL,
    entity_id           VARCHAR(60),
    details             TEXT NOT NULL,
    reason              VARCHAR(500),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_thesis_topics_status ON thesis_topics(status);
CREATE INDEX IF NOT EXISTS idx_theses_student ON theses(student_id);
