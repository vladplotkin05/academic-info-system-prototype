-- 1. Rozšírenie predmetov o atribúty z MAIS TUKE (completionType PS/PZP/KZ/Z, profileCourse PP, facultyCode)
ALTER TABLE courses
    ADD COLUMN IF NOT EXISTS completion_type VARCHAR(15) NOT NULL DEFAULT 'PS',
    ADD COLUMN IF NOT EXISTS is_profile_course BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS faculty_code VARCHAR(20) NOT NULL DEFAULT 'FEI';

-- 2. Ubytovanie a internáty (Jedlíkova 5, 9, 13, Boženy Nemcovej, Němcovej 1)
CREATE TABLE IF NOT EXISTS dormitory_applications (
    id                  BIGSERIAL PRIMARY KEY,
    student_id          BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    academic_year       VARCHAR(9) NOT NULL DEFAULT '2026/2027',
    dormitory_name      VARCHAR(120) NOT NULL,
    room_type           VARCHAR(80) NOT NULL DEFAULT '2-lôžková izba (bunkový systém)',
    distance_km         INTEGER NOT NULL DEFAULT 120,
    points_calculated   INTEGER NOT NULL DEFAULT 340,
    monthly_price_eur   NUMERIC(6, 2) NOT NULL DEFAULT 88.50,
    deposit_paid        BOOLEAN NOT NULL DEFAULT TRUE,
    status              VARCHAR(30) NOT NULL DEFAULT 'PRIDELENE'
                            CHECK (status IN ('PODANA', 'SPRACOVANA', 'PRIDELENE', 'ZAMIETNUTE', 'UBYTOVANY')),
    assigned_room       VARCHAR(40),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Študentská anketa (hodnotenie kvality výučby predmetov a pedagógov)
CREATE TABLE IF NOT EXISTS course_surveys (
    id                  BIGSERIAL PRIMARY KEY,
    student_id          BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    course_id           BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    academic_year       VARCHAR(9) NOT NULL DEFAULT '2026/2027',
    teaching_quality    INTEGER NOT NULL CHECK (teaching_quality BETWEEN 1 AND 5),
    materials_quality   INTEGER NOT NULL CHECK (materials_quality BETWEEN 1 AND 5),
    difficulty_level    INTEGER NOT NULL CHECK (difficulty_level BETWEEN 1 AND 5),
    comment             TEXT,
    anonymous           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_survey_student_course_year UNIQUE (student_id, course_id, academic_year)
);

-- 4. E-schránka, poplatky za štúdium a štipendiá (Financie / Rozhodnutia)
CREATE TABLE IF NOT EXISTS finance_records (
    id                  BIGSERIAL PRIMARY KEY,
    student_id          BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    type                VARCHAR(30) NOT NULL CHECK (type IN ('POPLATOK', 'STIPENDIUM', 'ROZHODNUTIE')),
    title               VARCHAR(200) NOT NULL,
    description         VARCHAR(500) NOT NULL,
    amount_eur          NUMERIC(8, 2) NOT NULL,
    variable_symbol     VARCHAR(30) NOT NULL,
    iban                VARCHAR(40) NOT NULL DEFAULT 'SK45 8180 0000 0070 0012 3456',
    due_date            DATE NOT NULL,
    status              VARCHAR(30) NOT NULL DEFAULT 'NEUHRADENE'
                            CHECK (status IN ('NEUHRADENE', 'UHRADENE', 'VYPLATENE', 'DORUCENE')),
    document_code       VARCHAR(60),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Oznamy univerzity a fakúlt (Správy a aktuality na Úvode MAIS)
CREATE TABLE IF NOT EXISTS announcements (
    id                  BIGSERIAL PRIMARY KEY,
    faculty_code        VARCHAR(20) NOT NULL DEFAULT 'TUKE',
    category            VARCHAR(40) NOT NULL DEFAULT 'OZNAM',
    title               VARCHAR(255) NOT NULL,
    body                TEXT NOT NULL,
    author_name         VARCHAR(120) NOT NULL,
    important           BOOLEAN NOT NULL DEFAULT FALSE,
    published_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
