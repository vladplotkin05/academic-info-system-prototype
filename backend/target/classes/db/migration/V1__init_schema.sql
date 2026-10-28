CREATE TABLE university (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    ico         VARCHAR(20)
);

CREATE TABLE faculty (
    id              BIGSERIAL PRIMARY KEY,
    university_id   BIGINT NOT NULL REFERENCES university(id),
    code            VARCHAR(20) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    CONSTRAINT uq_faculty_code UNIQUE (university_id, code)
);

CREATE TABLE department (
    id              BIGSERIAL PRIMARY KEY,
    faculty_id      BIGINT NOT NULL REFERENCES faculty(id),
    code            VARCHAR(20) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    type            VARCHAR(20) NOT NULL CHECK (type IN ('KATEDRA', 'USTAV')),
    CONSTRAINT uq_department_code UNIQUE (faculty_id, code)
);

CREATE TABLE person (
    id              BIGSERIAL PRIMARY KEY,
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    titles          VARCHAR(100),
    email           VARCHAR(255) NOT NULL UNIQUE,
    is_external     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_account (
    id              BIGSERIAL PRIMARY KEY,
    person_id       BIGINT NOT NULL UNIQUE REFERENCES person(id),
    username        VARCHAR(100) NOT NULL UNIQUE,
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'DISABLED')),
    last_login      TIMESTAMPTZ
);

CREATE TABLE role (
    id      BIGSERIAL PRIMARY KEY,
    code    VARCHAR(30) NOT NULL UNIQUE,
    name    VARCHAR(100) NOT NULL
);

CREATE TABLE user_role (
    account_id      BIGINT NOT NULL REFERENCES user_account(id),
    role_id         BIGINT NOT NULL REFERENCES role(id),
    faculty_id      BIGINT REFERENCES faculty(id),
    valid_from      DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_to        DATE,
    PRIMARY KEY (account_id, role_id, faculty_id)
);

-- Indexy na najčastejšie dotazované cudzie kľúče
CREATE INDEX idx_faculty_university ON faculty(university_id);
CREATE INDEX idx_department_faculty ON department(faculty_id);
CREATE INDEX idx_user_role_account ON user_role(account_id);
