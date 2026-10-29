ALTER TABLE courses
    ADD COLUMN type VARCHAR(40) NOT NULL DEFAULT 'Povinné',
    ADD COLUMN semester VARCHAR(40) NOT NULL DEFAULT 'Zimný semester';

UPDATE courses SET type = 'Povinne voliteľné' WHERE code IN ('SIE1', 'OPS1', 'FYZ1');
UPDATE courses SET type = 'Výberové' WHERE code IN ('MAT1', 'WEB1', 'ALG1');
UPDATE courses SET semester = 'Letný semester' WHERE code IN ('PRO2', 'SIE1', 'WEB1');
