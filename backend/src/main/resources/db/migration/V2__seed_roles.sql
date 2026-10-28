-- Číselník rolí je nutný vo všetkých prostrediach vrátane produkcie,
-- preto je súčasťou db/migration (nie db/seed).

INSERT INTO role (id, code, name) VALUES
    (1, 'STUDENT', 'Študent'),
    (2, 'TEACHER', 'Pedagóg'),
    (3, 'REGISTRAR', 'Študijný referent'),
    (4, 'ADMIN', 'Administrátor');

SELECT setval('role_id_seq', (SELECT MAX(id) FROM role));
