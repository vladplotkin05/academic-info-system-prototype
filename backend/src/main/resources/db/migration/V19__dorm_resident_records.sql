-- Evidencia ubytovaného študenta v ŠD (vedie ubytovačka): funkcia v ŠD, disciplinárny záznam a pokuty.
-- Údaje patria ku konkrétnemu ubytovaniu (žiadosti o ubytovanie v danom akademickom roku).
ALTER TABLE dormitory_applications ADD COLUMN IF NOT EXISTS org_role VARCHAR(20) NOT NULL DEFAULT 'NONE';
ALTER TABLE dormitory_applications ADD COLUMN IF NOT EXISTS disciplinary_status VARCHAR(30) NOT NULL DEFAULT 'CLEAN';
ALTER TABLE dormitory_applications ADD COLUMN IF NOT EXISTS fine_eur NUMERIC(8, 2) NOT NULL DEFAULT 0;
ALTER TABLE dormitory_applications ADD COLUMN IF NOT EXISTS fine_reason VARCHAR(255);

ALTER TABLE dormitory_applications DROP CONSTRAINT IF EXISTS ck_dorm_org_role;
ALTER TABLE dormitory_applications ADD CONSTRAINT ck_dorm_org_role
    CHECK (org_role IN ('NONE', 'STUD_RADA', 'STUD_POLICIA', 'PC_KLUB', 'BEST_IAESTE'));
ALTER TABLE dormitory_applications DROP CONSTRAINT IF EXISTS ck_dorm_disciplinary_status;
ALTER TABLE dormitory_applications ADD CONSTRAINT ck_dorm_disciplinary_status
    CHECK (disciplinary_status IN ('CLEAN', 'PRIPOMENUTIE', 'NAPOMENUTIE_DOGANA', 'PODMIENECNE_VYLUCENIE'));
ALTER TABLE dormitory_applications DROP CONSTRAINT IF EXISTS ck_dorm_fine_non_negative;
ALTER TABLE dormitory_applications ADD CONSTRAINT ck_dorm_fine_non_negative CHECK (fine_eur >= 0);
