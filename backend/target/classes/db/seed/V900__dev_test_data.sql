-- POZOR: tento súbor sa aplikuje len cez profil "local"/"test"
-- (pozri application-local.yml: spring.flyway.locations).
-- Obsahuje fiktívne testovacie dáta a nesmie sa použiť v produkcii.

INSERT INTO university (id, name, ico) VALUES
    (1, 'Technická univerzita v Košiciach', '00397610');

INSERT INTO faculty (id, university_id, code, name) VALUES
    (1, 1, 'FEI', 'Fakulta elektrotechniky a informatiky'),
    (2, 1, 'SjF', 'Strojnícka fakulta');

INSERT INTO department (id, faculty_id, code, name, type) VALUES
    (1, 1, 'KPI', 'Katedra počítačov a informatiky', 'KATEDRA'),
    (2, 1, 'KEMT', 'Katedra elektroniky a multimediálnych telekomunikácií', 'KATEDRA');

INSERT INTO person (id, first_name, last_name, titles, email, is_external) VALUES
    (1, 'Jana', 'Testovacia', 'Ing.', 'jana.testovacia@tuke.sk', FALSE),
    (2, 'Peter', 'Skusobny', 'doc. Ing. PhD.', 'peter.skusobny@tuke.sk', FALSE);

INSERT INTO user_account (id, person_id, username, status) VALUES
    (1, 1, 'xtestovacia', 'ACTIVE'),
    (2, 2, 'skusobny', 'ACTIVE');

INSERT INTO user_role (account_id, role_id, faculty_id) VALUES
    (1, 1, 1),  -- Jana je študentka na FEI
    (2, 2, 1);  -- Peter je pedagóg na FEI

-- Synchronizácia sekvencií po explicitnom vložení ID
SELECT setval('university_id_seq', (SELECT MAX(id) FROM university));
SELECT setval('faculty_id_seq', (SELECT MAX(id) FROM faculty));
SELECT setval('department_id_seq', (SELECT MAX(id) FROM department));
SELECT setval('person_id_seq', (SELECT MAX(id) FROM person));
SELECT setval('user_account_id_seq', (SELECT MAX(id) FROM user_account));
