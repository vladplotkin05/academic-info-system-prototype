# AIS TUKE: doménová analýza a dátový model (v1.0)

## 0. Návrhové princípy

| # | Princíp | Dôvod |
|---|---------|-------|
| 1 | **Person ≠ rola.** Jedna osoba môže byť naraz študentom PhD, pedagógom a členom komisie. | Predchádza duplicitným záznamom osôb. |
| 2 | **Katalóg vs. inštancia.** `Course` (predmet v akreditácii) je oddelený od `CourseOffering` (predmet otvorený v konkrétnom semestri). | Rozvrh, termíny a zápisy sa vzťahujú na inštanciu, nie na katalóg. |
| 3 | **Verzionovanie študijného programu.** `StudyProgram` má viac `StudyProgramVersion` (akreditácia, študijný plán platný od akad. roka). | Študent končí podľa plánu, podľa ktorého nastúpil. |
| 4 | **Štúdium ≠ študent.** `Study` je jedno štúdium osoby v programe (Bc. → Ing. → PhD sú tri štúdiá jednej osoby). | Osobné číslo, stav štúdia a ročník patria štúdiu. |
| 5 | **Históriu neprepisujeme.** Známky, pokusy a hodnotiace správy sa len pridávajú a platnosť sa riadi príznakom `is_final`. | Audit, opravné termíny, opakovanie predmetu. |
| 6 | **Číselníky ako entity.** `Grade`, `Role`, `Room` a podobne. | Zmena pravidiel bez zmeny kódu. |

Identifikátory v modeli sú anglické (kvôli kódu a DB), pojmy domény zostávajú slovenské.

---

## 1. Kľúčové entity

### 1.1 Organizačná štruktúra

| Entita | Popis | Kľúčové atribúty |
|--------|-------|------------------|
| **University** (Univerzita) | Koreňová entita, v praxi jeden záznam (TUKE). | `id`, `name`, `ico`, `rector_person_id` |
| **Faculty** (Fakulta) | Fakulty univerzity. | `id`, `university_id`, `code` (FEI, SjF…), `name`, `dean_person_id` |
| **Department** (Katedra/Ústav) | Pracovisko fakulty (alebo celouniverzitný ústav). | `id`, `faculty_id`, `code`, `name`, `head_teacher_id`, `type` (KATEDRA/ÚSTAV) |
| **StudyProgram** (Študijný program) | Trvalá identita programu. | `id`, `faculty_id`, `code`, `name`, `degree` (Bc./Ing./PhD.), `field_of_study` |
| **StudyProgramVersion** | Akreditovaná verzia a študijný plán. | `id`, `program_id`, `valid_from`, `valid_to`, `study_form` (denná/externá), `standard_length_years`, `total_credits`, `language` |
| **ProgramGuarantor** (Garant) | Garant alebo spolugarant programu v čase. | `program_version_id`, `teacher_id`, `guarantor_type`, `valid_from`, `valid_to` |

### 1.2 Používatelia a roly

| Entita | Popis | Kľúčové atribúty |
|--------|-------|------------------|
| **Person** | Základná entita fyzickej osoby (aj externá). | `id`, `first_name`, `last_name`, `titles`, `birth_date`, `email`, `is_external` |
| **UserAccount** | Prihlasovacie konto (SSO/LDAP identita). | `id`, `person_id`, `username`, `status`, `last_login` |
| **Role** | Číselník rolí: `STUDENT`, `TEACHER`, `REGISTRAR` (študijný referent), `ADMIN`. | `id`, `code`, `name` |
| **UserRole** | Priradenie roly kontu s rozsahom platnosti. | `account_id`, `role_id`, `faculty_id` (NULL = celá univerzita), `valid_from`, `valid_to` |
| **Student** | Špecializácia osoby (1:1). | `person_id`, `first_enrollment_date` |
| **Study** (Štúdium) | Konkrétne štúdium študenta v programe. | `id`, `student_id`, `program_version_id`, `personal_number`, `start_date`, `end_date`, `status` (aktívne/prerušené/ukončené/vylúčené), `current_year` |
| **Teacher** (Pedagóg/Skúšajúci) | Špecializácia osoby (1:1). | `person_id`, `academic_rank` (doc., prof.), `orcid` |
| **TeacherPosition** | Zaradenie pedagóga na pracovisko. | `teacher_id`, `department_id`, `position`, `workload_fte`, `valid_from`, `valid_to` |

Študijný referent a administrátor sú **roly** (`UserRole`) s rozsahom na fakultu, resp. univerzitu. Pre študijného referenta je rozsah `faculty_id` povinný. Samostatné tabuľky nemajú, pretože nemajú vlastné doménové atribúty. Keby ich získali (napr. pracovná zmluva), pridá sa `Staff` ako ďalšia špecializácia osoby.

### 1.3 Študijná agenda

| Entita | Popis | Kľúčové atribúty |
|--------|-------|------------------|
| **Course** (Predmet) | Katalógový predmet. | `id`, `code`, `name_sk`, `name_en`, `department_id`, `guarantor_teacher_id`, `ects_credits`, `default_term_type` (ZS/LS), `completion_type` (skúška/klasifikovaný zápočet/zápočet) |
| **ProgramCourse** (Študijný plán) | Zaradenie predmetu do verzie programu. | `program_version_id`, `course_id`, **`course_category`** (P/PV/V), `recommended_year`, `recommended_term`, `elective_group_id` |
| **ElectiveGroup** | Skupina povinne voliteľných predmetov s limitom. | `id`, `program_version_id`, `name`, `min_credits`, `min_courses` |
| **Prerequisite** (Prerekvizita) | Samo-väzba `Course` na `Course`. | `course_id`, `required_course_id`, `type` (PREREKVIZITA/KOREKVIZITA/ODPORÚČANÁ), `min_grade_id` |
| **AcademicYear** | Akademický rok. | `id`, `label` (2026/2027), `start_date`, `end_date` |
| **Term** (Semester) | Semester akademického roka. | `id`, `academic_year_id`, `type` (ZS/LS), `start_date`, `end_date` |
| **EnrollmentSheet** (Zápisový list) | Zápis štúdia na akademický rok a ročník. | `id`, `study_id`, `academic_year_id`, `study_year`, `status`, `signed_at`, `credits_planned` |
| **CourseOffering** | Predmet otvorený v semestri. | `id`, `course_id`, `term_id`, `capacity`, `language`, `status` |
| **CourseRegistration** (Zapísaný predmet) | Riadok zápisového listu. | `id`, `sheet_id`, `offering_id`, `attempt_no`, `status`, `credits_awarded` |

**Kredity ECTS** sú atribút `Course.ects_credits` (CHECK > 0), nie samostatná entita. Pravidlá (60 kreditov za rok, minimum za skupinu PV) sú vo `ElectiveGroup` a v konfigurácii verzie programu.

### 1.4 Výučba a hodnotenie

| Entita | Popis | Kľúčové atribúty |
|--------|-------|------------------|
| **ScheduleUnit** (Rozvrhová jednotka) | Prednáška, cvičenie alebo laboratórium. | `id`, `offering_id`, `type` (P/C/L), `room_id`, `day_of_week`, `start_time`, `end_time`, `week_pattern`, `capacity` |
| **ScheduleUnitTeacher** | Vyučujúci rozvrhovej jednotky. | `schedule_unit_id`, `teacher_id`, `role` (vedie/zastupuje), `hours` |
| **ScheduleEnrollment** | Zaradenie študenta do cvičenia/skupiny. | `schedule_unit_id`, `course_registration_id`, `enrolled_at` |
| **Room** | Miestnosť. | `id`, `building`, `number`, `capacity`, `equipment` |
| **ExamTerm** (Skúšobný termín) | Vypísaný termín. | `id`, `offering_id`, `examiner_teacher_id`, `room_id`, `datetime`, `type` (riadny/opravný/komisionálny), `capacity`, `registration_deadline`, `cancellation_deadline` |
| **ExamRegistration** | Prihlásenie študenta na termín. | `id`, `exam_term_id`, `course_registration_id`, `registered_at`, `attendance` (prišiel/neprišiel/ospravedlnený) |
| **AssessmentReport** (Hodnotiaca správa) | Záznam o hodnotení. | `id`, `course_registration_id`, `exam_registration_id` (NULL), `assessor_teacher_id`, `points_continuous`, `points_exam`, `points_total`, `grade_id`, `assessed_at`, `is_final` |
| **Grade** (Známka) | Číselník A–FX. | `code`, `name`, `numeric_value`, `min_points`, `is_passing` |

Klasifikačná škála: A (1,0; 91–100 %), B (1,5), C (2,0), D (2,5), E (3,0), FX (4,0; nevyhovel). Presné prahy sú konfigurovateľné vo vnútornom predpise TUKE.

### 1.5 Záverečné práce

| Entita | Popis | Kľúčové atribúty |
|--------|-------|------------------|
| **ThesisTopic** (Téma práce) | Vypísaná téma. | `id`, `title_sk`, `title_en`, `description`, `thesis_type` (BP/DP/DizP), `program_id`, `department_id`, `supervisor_teacher_id`, `academic_year_id`, `status` |
| **Thesis** (Záverečná práca) | Zadaná a riešená práca študenta. | `id`, `topic_id`, `study_id`, `supervisor_teacher_id` (školiteľ), `assigned_at`, `submitted_at`, `file_ref`, `plagiarism_score`, `status` |
| **ThesisOpponent** (Oponent) | Priradenie oponenta (aj externého). | `thesis_id`, `person_id`, `assigned_at`, `deadline` |
| **ThesisReview** (Posudok) | Posudok školiteľa alebo oponenta. | `id`, `thesis_id`, `reviewer_person_id`, `review_type` (ŠKOLITEĽ/OPONENT), `text_ref`, `proposed_grade_id`, `submitted_at` |
| **ExamCommittee** (Komisia) | Skúšobná komisia pre obhajoby. | `id`, `program_id`, `academic_year_id`, `name` |
| **CommitteeMember** | Člen komisie. | `committee_id`, `person_id`, `role` (predseda/člen/tajomník) |
| **Defense** (Obhajoba) | Obhajoba práce, prípadne opakovaná. | `id`, `thesis_id`, `committee_id`, `attempt_no`, `datetime`, `room_id`, `grade_id`, `result`, `protocol_ref` |

---

## 2. Vzťahy a kardinality

### 2.1 Organizačná štruktúra a používatelia

| Vzťah | Kard. | Väzobné atribúty / poznámka |
|-------|-------|------------------------------|
| University → Faculty | 1:N | – |
| Faculty → Department | 1:N | `Department.faculty_id` NOT NULL. Celouniverzitné ústavy sa modelujú cez systémovú „pseudofakultu“. |
| Faculty → StudyProgram | 1:N | – |
| StudyProgram → StudyProgramVersion | 1:N | Prekrývanie `valid_from/valid_to` v rámci programu a formy je zakázané. |
| StudyProgramVersion ↔ Teacher (garant) | **M:N** cez `ProgramGuarantor` | `guarantor_type`, `valid_from`, `valid_to` |
| Person → Student, Person → Teacher | 1:0..1 | Špecializácia so zdieľaným PK. |
| Person → UserAccount | 1:0..1 | Externý oponent nemusí mať konto. |
| UserAccount ↔ Role | **M:N** cez `UserRole` | `faculty_id` (rozsah), `valid_from`, `valid_to` |
| Teacher ↔ Department | **M:N** cez `TeacherPosition` | `position`, `workload_fte`, `valid_from`, `valid_to` |
| Student → Study | 1:N | – |
| StudyProgramVersion → Study | 1:N | – |

### 2.2 Študijná agenda

| Vzťah | Kard. | Väzobné atribúty / poznámka |
|-------|-------|------------------------------|
| Department → Course | 1:N | Zabezpečujúca katedra. |
| Teacher → Course (garant predmetu) | 1:N | – |
| StudyProgramVersion ↔ Course | **M:N** cez `ProgramCourse` | `course_category` (P/PV/V), `recommended_year`, `recommended_term`, `elective_group_id`. Kategória je vlastnosťou väzby, lebo ten istý predmet môže byť v jednom programe P a v inom V. |
| StudyProgramVersion → ElectiveGroup | 1:N | `min_credits`, `min_courses` |
| ElectiveGroup → ProgramCourse | 1:N | Len pre kategóriu PV. |
| Course ↔ Course (prerekvizita) | **M:N** (samo-väzba) cez `Prerequisite` | `type`, `min_grade_id`. Musí byť acyklická. |
| AcademicYear → Term | 1:N | Presne 2 semestre. |
| Study → EnrollmentSheet | 1:N | UNIQUE (`study_id`, `academic_year_id`) |
| Course → CourseOffering | 1:N | UNIQUE (`course_id`, `term_id`) |
| Term → CourseOffering | 1:N | – |
| EnrollmentSheet ↔ CourseOffering | **M:N** cez `CourseRegistration` | `attempt_no`, `status`, `credits_awarded`. UNIQUE (`sheet_id`, `offering_id`). |

### 2.3 Výučba a hodnotenie

| Vzťah | Kard. | Väzobné atribúty / poznámka |
|-------|-------|------------------------------|
| CourseOffering → ScheduleUnit | 1:N | – |
| Room → ScheduleUnit, Room → ExamTerm | 1:N | Kontrola kolízií miestnosti v čase. |
| ScheduleUnit ↔ Teacher | **M:N** cez `ScheduleUnitTeacher` | `role`, `hours` |
| ScheduleUnit ↔ CourseRegistration | **M:N** cez `ScheduleEnrollment` | `enrolled_at`. Kapacita sa kontroluje cez `ScheduleUnit.capacity`. |
| CourseOffering → ExamTerm | 1:N | – |
| Teacher → ExamTerm (skúšajúci) | 1:N | – |
| ExamTerm ↔ CourseRegistration | **M:N** cez `ExamRegistration` | `registered_at`, `attendance`. Jeden študent môže byť na termíne len raz. |
| CourseRegistration → AssessmentReport | 1:N | História pokusov. Práve jedna správa má `is_final = true`. |
| ExamRegistration → AssessmentReport | 1:0..1 | Klasifikovaný zápočet nemá skúšobný termín, preto je väzba voliteľná. |
| Grade → AssessmentReport | 1:N | – |
| Teacher → AssessmentReport (hodnotiteľ) | 1:N | – |

### 2.4 Záverečné práce

| Vzťah | Kard. | Väzobné atribúty / poznámka |
|-------|-------|------------------------------|
| Teacher → ThesisTopic (školiteľ témy) | 1:N | – |
| Department, StudyProgram → ThesisTopic | 1:N | – |
| ThesisTopic → Thesis | 1:0..1 | Téma je pridelená najviac jednému študentovi. Pri tímových prácach sa zmení na 1:N. |
| Study → Thesis | 1:N | Typ práce (BP/DP/DizP) je jedinečný pre štúdium. |
| Teacher → Thesis (školiteľ) | 1:N | – |
| Thesis ↔ Person (oponent) | **M:N** cez `ThesisOpponent` | `assigned_at`, `deadline` |
| Thesis → ThesisReview | 1:N | Typicky 2 posudky (školiteľ, oponent). |
| Person → ThesisReview | 1:N | – |
| ExamCommittee ↔ Person | **M:N** cez `CommitteeMember` | `role` |
| Thesis → Defense | 1:N | `attempt_no` pre opravnú obhajobu. |
| ExamCommittee → Defense | 1:N | – |
| Grade → Defense | 1:N | – |

---

## 3. Mermaid diagram

```mermaid
erDiagram
    UNIVERSITY ||--o{ FACULTY : "má"
    FACULTY ||--o{ DEPARTMENT : "združuje"
    FACULTY ||--o{ STUDY_PROGRAM : "uskutočňuje"
    STUDY_PROGRAM ||--o{ STUDY_PROGRAM_VERSION : "má verzie"
    STUDY_PROGRAM_VERSION ||--o{ PROGRAM_GUARANTOR : "garantuje"
    TEACHER ||--o{ PROGRAM_GUARANTOR : "je garantom"

    PERSON ||--o| STUDENT : "je"
    PERSON ||--o| TEACHER : "je"
    PERSON ||--o| USER_ACCOUNT : "vlastní"
    USER_ACCOUNT ||--o{ USER_ROLE : "má"
    ROLE ||--o{ USER_ROLE : "priradená"
    FACULTY |o--o{ USER_ROLE : "rozsah"
    TEACHER ||--o{ TEACHER_POSITION : "pôsobí"
    DEPARTMENT ||--o{ TEACHER_POSITION : "zamestnáva"
    STUDENT ||--o{ STUDY : "študuje"
    STUDY_PROGRAM_VERSION ||--o{ STUDY : "podľa plánu"

    DEPARTMENT ||--o{ COURSE : "zabezpečuje"
    TEACHER ||--o{ COURSE : "garantuje predmet"
    STUDY_PROGRAM_VERSION ||--o{ PROGRAM_COURSE : "obsahuje"
    COURSE ||--o{ PROGRAM_COURSE : "zaradený"
    STUDY_PROGRAM_VERSION ||--o{ ELECTIVE_GROUP : "definuje"
    ELECTIVE_GROUP |o--o{ PROGRAM_COURSE : "združuje PV"
    COURSE ||--o{ PREREQUISITE : "vyžaduje"
    COURSE ||--o{ PREREQUISITE : "je požadovaný"
    ACADEMIC_YEAR ||--o{ TERM : "člení sa"
    STUDY ||--o{ ENROLLMENT_SHEET : "zapisuje"
    ACADEMIC_YEAR ||--o{ ENROLLMENT_SHEET : "na rok"
    COURSE ||--o{ COURSE_OFFERING : "otvára sa"
    TERM ||--o{ COURSE_OFFERING : "v semestri"
    ENROLLMENT_SHEET ||--o{ COURSE_REGISTRATION : "obsahuje"
    COURSE_OFFERING ||--o{ COURSE_REGISTRATION : "zapísaný"

    COURSE_OFFERING ||--o{ SCHEDULE_UNIT : "rozvrhnutý"
    ROOM ||--o{ SCHEDULE_UNIT : "miesto"
    SCHEDULE_UNIT ||--o{ SCHEDULE_UNIT_TEACHER : "vedie"
    TEACHER ||--o{ SCHEDULE_UNIT_TEACHER : "vyučuje"
    SCHEDULE_UNIT ||--o{ SCHEDULE_ENROLLMENT : "zaradenie"
    COURSE_REGISTRATION ||--o{ SCHEDULE_ENROLLMENT : "zaradený do"
    COURSE_OFFERING ||--o{ EXAM_TERM : "vypisuje"
    TEACHER ||--o{ EXAM_TERM : "skúša"
    ROOM ||--o{ EXAM_TERM : "miesto"
    EXAM_TERM ||--o{ EXAM_REGISTRATION : "prihlásenie"
    COURSE_REGISTRATION ||--o{ EXAM_REGISTRATION : "prihlasuje sa"
    COURSE_REGISTRATION ||--o{ ASSESSMENT_REPORT : "hodnotený"
    EXAM_REGISTRATION |o--o| ASSESSMENT_REPORT : "výsledok"
    TEACHER ||--o{ ASSESSMENT_REPORT : "hodnotí"
    GRADE ||--o{ ASSESSMENT_REPORT : "známka"

    DEPARTMENT ||--o{ THESIS_TOPIC : "vypisuje"
    TEACHER ||--o{ THESIS_TOPIC : "navrhuje"
    STUDY_PROGRAM ||--o{ THESIS_TOPIC : "pre program"
    THESIS_TOPIC ||--o| THESIS : "rieši sa ako"
    STUDY ||--o{ THESIS : "vypracúva"
    TEACHER ||--o{ THESIS : "školiteľ"
    THESIS ||--o{ THESIS_OPPONENT : "posudzuje"
    PERSON ||--o{ THESIS_OPPONENT : "oponent"
    THESIS ||--o{ THESIS_REVIEW : "má posudok"
    PERSON ||--o{ THESIS_REVIEW : "píše"
    GRADE ||--o{ THESIS_REVIEW : "navrhovaná"
    EXAM_COMMITTEE ||--o{ COMMITTEE_MEMBER : "tvoria"
    PERSON ||--o{ COMMITTEE_MEMBER : "člen"
    THESIS ||--o{ DEFENSE : "obhajuje sa"
    EXAM_COMMITTEE ||--o{ DEFENSE : "hodnotí"
    GRADE ||--o{ DEFENSE : "výsledok"

    UNIVERSITY { int id PK
        string name }
    FACULTY { int id PK
        int university_id FK
        string code
        string name }
    DEPARTMENT { int id PK
        int faculty_id FK
        string code
        string type }
    STUDY_PROGRAM { int id PK
        int faculty_id FK
        string code
        string degree }
    STUDY_PROGRAM_VERSION { int id PK
        int program_id FK
        date valid_from
        date valid_to
        string study_form
        int total_credits }
    PROGRAM_GUARANTOR { int program_version_id PK, FK
        int teacher_id PK, FK
        string guarantor_type
        date valid_from
        date valid_to }
    PERSON { int id PK
        string last_name
        string email
        boolean is_external }
    USER_ACCOUNT { int id PK
        int person_id FK
        string username
        string status }
    ROLE { int id PK
        string code }
    USER_ROLE { int account_id PK, FK
        int role_id PK, FK
        int faculty_id FK
        date valid_from
        date valid_to }
    STUDENT { int person_id PK, FK }
    TEACHER { int person_id PK, FK
        string academic_rank }
    TEACHER_POSITION { int teacher_id PK, FK
        int department_id PK, FK
        string position
        decimal workload_fte }
    STUDY { int id PK
        int student_id FK
        int program_version_id FK
        string personal_number
        string status
        date start_date }
    COURSE { int id PK
        int department_id FK
        int guarantor_teacher_id FK
        string code
        int ects_credits
        string completion_type }
    PROGRAM_COURSE { int program_version_id PK, FK
        int course_id PK, FK
        string course_category
        int recommended_year
        int recommended_term
        int elective_group_id FK }
    ELECTIVE_GROUP { int id PK
        int program_version_id FK
        int min_credits }
    PREREQUISITE { int course_id PK, FK
        int required_course_id PK, FK
        string type
        string min_grade_id }
    ACADEMIC_YEAR { int id PK
        string label }
    TERM { int id PK
        int academic_year_id FK
        string type }
    ENROLLMENT_SHEET { int id PK
        int study_id FK
        int academic_year_id FK
        int study_year
        string status }
    COURSE_OFFERING { int id PK
        int course_id FK
        int term_id FK
        int capacity }
    COURSE_REGISTRATION { int id PK
        int sheet_id FK
        int offering_id FK
        int attempt_no
        string status }
    ROOM { int id PK
        string building
        string number
        int capacity }
    SCHEDULE_UNIT { int id PK
        int offering_id FK
        int room_id FK
        string type
        int day_of_week
        time start_time
        time end_time }
    SCHEDULE_UNIT_TEACHER { int schedule_unit_id PK, FK
        int teacher_id PK, FK
        string role
        int hours }
    SCHEDULE_ENROLLMENT { int schedule_unit_id PK, FK
        int course_registration_id PK, FK
        datetime enrolled_at }
    EXAM_TERM { int id PK
        int offering_id FK
        int examiner_teacher_id FK
        int room_id FK
        datetime start_at
        string type
        int capacity }
    EXAM_REGISTRATION { int id PK
        int exam_term_id FK
        int course_registration_id FK
        string attendance }
    GRADE { string code PK
        decimal numeric_value
        boolean is_passing }
    ASSESSMENT_REPORT { int id PK
        int course_registration_id FK
        int exam_registration_id FK
        int assessor_teacher_id FK
        string grade_code FK
        decimal points_total
        boolean is_final }
    THESIS_TOPIC { int id PK
        int supervisor_teacher_id FK
        int department_id FK
        int program_id FK
        string title_sk
        string thesis_type }
    THESIS { int id PK
        int topic_id FK
        int study_id FK
        int supervisor_teacher_id FK
        string status
        decimal plagiarism_score }
    THESIS_OPPONENT { int thesis_id PK, FK
        int person_id PK, FK
        date deadline }
    THESIS_REVIEW { int id PK
        int thesis_id FK
        int reviewer_person_id FK
        string review_type
        string proposed_grade_code FK }
    EXAM_COMMITTEE { int id PK
        string name }
    COMMITTEE_MEMBER { int committee_id PK, FK
        int person_id PK, FK
        string role }
    DEFENSE { int id PK
        int thesis_id FK
        int committee_id FK
        int attempt_no
        string grade_code FK
        datetime held_at }
```

---

## 4. Integritné pravidlá a odporúčania

**Doménové obmedzenia (implementovať v DB alebo servisnej vrstve):**
1. `CourseRegistration` sa nedá vytvoriť, ak študent nemá splnené `Prerequisite` typu PREREKVIZITA (kontrola voči `AssessmentReport.is_final` s `Grade.is_passing`).
2. Súčet `ects_credits` zapísaných predmetov v `EnrollmentSheet` sa kontroluje voči limitu (štandardne 60 ECTS za rok).
3. Pre `Study` platí, že `Thesis` sa dá zadať len po splnení podmienok programu (napr. minimálny počet získaných kreditov).
4. Najviac jedna `AssessmentReport` s `is_final = true` na `CourseRegistration` (čiastočný unikátny index).
5. `ExamRegistration` je možná len do `registration_deadline`. Odhlásenie je možné do `cancellation_deadline`.
6. `ProgramCourse.course_category = 'PV'` vyžaduje `elective_group_id`.
7. `Thesis.supervisor_teacher_id` nesmie byť oponentom tej istej práce. Oponent a školiteľ nesmú byť tou istou osobou.
8. `Defense` je prípustná až po odovzdaní práce a doručení všetkých posudkov.

**Ďalšie odporúčania:**
- **Audit:** tabuľka `AuditLog` (kto, kedy, čo) pre známky, zápisy a zmeny stavu štúdia. Je to zákonná a bezpečnostná nutnosť.
- **Kontrola prístupu:** RBAC cez `UserRole` doplniť o kontrolu na úrovni riadkov (pedagóg vidí len svoje `ExamTerm`, referent len svoju fakultu).
- **Identifikátory:** neprenášať rodné číslo do bežných tabuliek. Ak je potrebné, uložiť šifrovane a oddelene.
- **Integrácie:** väzba na CRZP/register záverečných prác a antiplagiátorský systém (`Thesis.plagiarism_score`, `file_ref`), SSO/LDAP univerzity, výstupy pre MŠVVaŠ SR (výkazy).
- **DB prostredie:** PostgreSQL (rozsahové typy `daterange` a exclusion constraints sú vhodné na prekrývanie platností a kolízie rozvrhu).

## 5. Otvorené otázky na doplnenie

1. Má TUKE hodnotiť priebežné zložky (semestrálne body, zápočtové testy) ako samostatné entity, alebo stačí súčet v `AssessmentReport`?
2. Ako riešiť **uznávanie predmetov** (mobility Erasmus+, prestup z inej školy)? Odporúčam entitu `CourseRecognition`.
3. Potrebujete **štátne skúšky** ako samostatnú entitu (predmety štátnej skúšky, komisie), alebo ich má pokrývať `Defense` a `ExamTerm`?
4. Má systém zahŕňať aj **doktorandské štúdium** (individuálny študijný plán, dizertačná skúška, ročné hodnotenie)? Doména sa tým výrazne rozširuje.
5. Riešite **poplatky a štipendiá** (platby za externé štúdium, sociálne štipendiá)? Odporúčam samostatný modul.




# AIS TUKE: kľúčové procesy a Use Cases (v1.0)

Dokument nadväzuje na doménový model v1.0. Názvy entít a atribútov sú rovnaké ako v modeli. Entity a atribúty, ktoré v modeli chýbajú, sú označené **(NOVÉ)** a sú zhrnuté v kapitole 5.

**Upozornenie k pravidlám:** konkrétne hodnoty (limity kreditov, počet opravných termínov, lehoty, prahy známok, zahrnutie FX do VŠP) sú tu uvedené ako **východiskové konfigurovateľné hodnoty**. Pred implementáciou ich treba overiť voči aktuálnemu Študijnému poriadku TUKE, vnútorným predpisom fakúlt a vysokoškolskému zákonu.

---

## 0. Spoločné predpoklady a konvencie

| Oblasť | Konvencia |
|--------|-----------|
| Identifikácia use case | `UC-<proces>.<poradie>`, chybové vetvy `A<n>` (alternatívy), `E<n>` (chyby) |
| Časové okná | Ukladajú sa ako údaje (`EnrollmentPeriod`, `registration_deadline`, `cancellation_deadline`), nie ako kód |
| Konzistencia | Kapacity a limity sa overujú v transakcii s uzamknutím riadku (`SELECT … FOR UPDATE`) alebo podmieneným `UPDATE` |
| Audit | Každá zmena zápisu, termínu, hodnotenia a stavu práce sa zapisuje do `AuditLog` (kto, kedy, pôvodná a nová hodnota, dôvod) |
| Notifikácie | E-mail a notifikácia v UI cez spoločnú službu `Notification` (NOVÉ) |
| Autorizácia | RBAC cez `UserRole` a kontrola na úrovni riadkov (pedagóg vidí len svoje termíny, referent len svoju fakultu) |

---

## 1. Proces: zápis na predmety a tvorba rozvrhu

### 1.1 Zoznam use cases

| ID | Use case | Primárny aktér |
|----|----------|----------------|
| UC-1.1 | Zápis predmetov do zápisového listu | Študent |
| UC-1.2 | Výber rozvrhových jednotiek (cvičení) a tvorba rozvrhu | Študent |
| UC-1.3 | Odoslanie, schválenie a uzamknutie zápisového listu | Študent, Študijný referent |

### 1.2 Aktéri

| Aktér | Rola v procese |
|-------|----------------|
| Študent | Vytvára a odosiela zápisový list, vyberá cvičenia |
| Študijný referent | Kontroluje, schvaľuje, vracia a uzamyká zápisový list, povoľuje výnimky |
| Pedagóg (garant predmetu) | Vydáva súhlas s výnimkou z kapacity alebo prerekvizity (ak to predpis pripúšťa) |
| Administrátor | Nastavuje okná zápisu, limity a pravidlá programu |
| Systém | Validuje pravidlá, drží kapacity, počíta kredity, odosiela notifikácie |

### 1.3 Vstupné podmienky (preconditions)

1. Študent má `Study` v stave *aktívne* a je priradený k `StudyProgramVersion`.
2. Pre daný akademický rok existuje `EnrollmentSheet` v stave `DRAFT` (generuje ho systém alebo referent pri začiatku roka).
3. Je otvorené zápisové okno `EnrollmentPeriod` (NOVÉ) pre fakultu, ročník a formu štúdia.
4. Pre semestre roka existujú `CourseOffering` v stave `OPEN` a publikované `ScheduleUnit`.
5. Študent nemá blokujúce povinnosti (napr. neuhradený poplatok, ak sa táto kontrola zavedie).

### 1.4 Hlavný scenár (happy path)

**UC-1.1 Zápis predmetov**

1. Študent otvorí zápisový list. Systém zobrazí predmety zo študijného plánu (`ProgramCourse`) členené na povinné (P), povinne voliteľné (PV, po skupinách `ElectiveGroup`) a výberové (V). Zobrazí odporúčaný ročník a semester, kredity a otvorené ponuky (`CourseOffering`).
2. Systém vopred označí povinné predmety odporúčaného ročníka. Predmety, ktoré študent už splnil, a predmety s nesplnenou prerekvizitou sú zneviditeľnené alebo označené ako nedostupné.
3. Študent vyberie predmety. Pri každom výbere systém overí:
   - a) `CourseOffering.status = OPEN` a zápisové okno je otvorené,
   - b) prerekvizity (`Prerequisite.type = PREREKVIZITA`): existuje `AssessmentReport` s `is_final = true`, `Grade.is_passing = true` a známka nie je horšia ako `min_grade_code`,
   - c) korekvizity (`KOREKVIZITA`): korekvizitný predmet je splnený alebo zapísaný v tom istom alebo skoršom semestri,
   - d) predmet nie je už splnený. Ak ide o opakovaný zápis po `FX`, `attempt_no` sa zvýši o 1,
   - e) kapacita ponuky (`CourseOffering.capacity`) nie je vyčerpaná,
   - f) súčet kreditov nepresiahne maximum.
4. Systém vytvorí `CourseRegistration` (stav `ZAPISANY`) a priebežne prepočíta súčet ECTS v zápisovom liste a v členení podľa skupín PV.

**UC-1.2 Rozvrh**

5. Pre každý zapísaný predmet systém ponúkne rozvrhové jednotky podľa typu (P, C, L). Prednášky sa pridelia automaticky, cvičenia a laboratóriá si študent vyberá.
6. Pri výbere jednotky systém overí kolíziu: rovnaký `day_of_week`, prekrývajúci sa čas (`start_time`–`end_time`) a zhodný alebo prekrývajúci sa `week_pattern` (každý týždeň, párny, nepárny). Zároveň overí voľnú kapacitu `ScheduleUnit.capacity`.
7. Systém v jednej transakcii zamkne riadok jednotky, znovu overí kapacitu a vytvorí `ScheduleEnrollment`.
8. Systém zobrazí týždenný rozvrh a upozorní na presuny medzi budovami, ak sú tieto údaje dostupné (nepovinné).

**UC-1.3 Schválenie a uzamknutie**

9. Študent klikne na *Odoslať na schválenie*. Systém overí:
   - a) súčet kreditov je aspoň minimum (východiskovo 60 ECTS za rok, respektíve 30 za semester),
   - b) je splnený minimálny počet kreditov a predmetov v každej `ElectiveGroup`,
   - c) sú zapísané povinné predmety pre ročník podľa plánu (mäkké upozornenie, nie blokácia),
   - d) každý zapísaný predmet má pridelené všetky povinné typy rozvrhových jednotiek.
10. Stav zápisového listu sa zmení na `ODOSLANY`. Referent dostane úlohu vo fronte *Na schválenie*.
11. Referent skontroluje list (kredity, plán, výnimky) a klikne na *Schváliť*. Systém nastaví `status = SCHVALENY`, `signed_at` a `signed_by` (NOVÉ) a uzamkne list.
12. Systém odošle študentovi notifikáciu a sprístupní finálny rozvrh na export (PDF, iCal).

### 1.5 Alternatívne a chybové scenáre

| ID | Podmienka | Reakcia systému |
|----|-----------|-----------------|
| A1 | Prerekvizita nie je splnená | Blokácia s vysvetlením, ktorý predmet chýba. Referent môže udeliť výnimku so zápisom dôvodu do `AuditLog`. |
| A2 | Prekročený maximálny počet ECTS | Blokácia pridania. Výnimku nad limit (napr. pre nadaných študentov) povoľuje len referent. |
| A3 | Kolízia rozvrhu | Blokácia pre rovnaký časový slot. Systém ponúkne alternatívne jednotky toho istého predmetu. Ak žiadna nie je bez kolízie, ponúkne žiadosť o výnimku referentovi (**tvrdá vs. mäkká kolízia** je konfigurácia programu). |
| A4 | Kapacita cvičenia vyčerpaná | Ponuka alternatív s voľným miestom. Študent sa môže zaradiť do poradovníka `WaitlistEntry` (NOVÉ), pri uvoľnení miesta ho systém automaticky zapíše a notifikuje. |
| A5 | Kapacita predmetu vyčerpaná | Poradovník alebo žiadosť garantovi o navýšenie kapacity. |
| A6 | Súbežný zápis posledného miesta (race condition) | Prvá transakcia uspeje, druhá dostane `409 Conflict` s ponukou alternatív. |
| A7 | Referent list vráti na prepracovanie | Stav `VRATENY` s povinným komentárom. Študent list upraví a odošle znova. |
| A8 | Pod minimom kreditov pri odoslaní | Blokácia odoslania. Referent môže schváliť výnimku (predĺžené štúdium, posledný ročník), ak to predpis dovoľuje. |
| A9 | Zápisové okno je zatvorené | Zápis len cez žiadosť o dodatočný zápis. Referent ju schváli alebo zamietne. |
| A10 | Zmena po uzamknutí | Študent nemôže meniť nič. Referent list odomkne (`status = OTVORENY_REFERENTOM`), vykoná zmenu a znovu uzamkne. Každý krok je auditovaný. |
| A11 | Predmet z listu odstráni študent pred odoslaním | Systém zruší `CourseRegistration` a súvisiace `ScheduleEnrollment`, uvoľní kapacity a vyvolá zápis z poradovníka. |
| E1 | Študent nie je v stave *aktívne* (prerušené, ukončené) | Zápis nie je dostupný, zobrazí sa dôvod. |
| E2 | Zmena rozvrhu vyučujúcim po zápise | Systém označí dotknuté zápisy, upozorní študentov a znovu vyhodnotí kolízie. |

### 1.6 Výstupný stav (postconditions)

| Stav | Hodnota |
|------|---------|
| Úspech | `EnrollmentSheet.status = SCHVALENY`, list je uzamknutý |
| Úspech | `CourseRegistration` v stave `POTVRDENY`, `ScheduleEnrollment` pre všetky povinné typy jednotiek |
| Úspech | Kapacity ponúk a jednotiek sú znížené, poradovníky vyhodnotené |
| Úspech | `credits_planned` zodpovedá súčtu ECTS zapísaných predmetov |
| Úspech | Záznamy v `AuditLog`, študent notifikovaný |
| Neúspech | List ostáva v `DRAFT` alebo `VRATENY`, kapacity nie sú držané pre nedokončené zápisy |

### 1.7 Kľúčové obchodné pravidlá

1. Ten istý predmet nemožno mať v jednom zápisovom liste dvakrát (UNIQUE `sheet_id`, `offering_id`).
2. Kapacita sa počíta zo stavov `ZAPISANY` a `POTVRDENY`. Stav `DRAFT` kapacitu rezervuje len krátkodobo (napr. 15 minút), aby sa nedržali miesta bez odoslania.
3. Kredity za predmet sa pripisujú až po `AssessmentReport.is_final = true` s vyhovujúcou známkou (`credits_awarded`).

---

## 2. Proces: skúšková agenda a hodnotenie

### 2.1 Zoznam use cases

| ID | Use case | Primárny aktér |
|----|----------|----------------|
| UC-2.1 | Vypísanie skúšobného termínu | Pedagóg (skúšajúci) |
| UC-2.2 | Prihlásenie a odhlásenie študenta na termín | Študent |
| UC-2.3 | Zápis priebežného a finálneho hodnotenia | Pedagóg |
| UC-2.4 | Automatický výpočet VŠP | Systém |

### 2.2 Aktéri

| Aktér | Rola v procese |
|-------|----------------|
| Pedagóg / skúšajúci | Vypisuje termíny, eviduje účasť, zapisuje hodnotenie |
| Garant predmetu | Určuje pravidlá hodnotenia (rozdelenie bodov) a môže hodnotenie schvaľovať |
| Študent | Prihlasuje sa, odhlasuje sa, vidí výsledky |
| Študijný referent | Rieši výnimky, opravy hodnotenia a komisionálne skúšky |
| Systém | Kontroluje oprávnenosť, kapacity a lehoty, prevádza body na známku, počíta VŠP |

### 2.3 Vstupné podmienky (preconditions)

1. Existuje schválený `EnrollmentSheet` a `CourseRegistration` študenta pre daný `CourseOffering` v stave `POTVRDENY`.
2. Skúšajúci je priradený k predmetu (garant alebo cez `ScheduleUnitTeacher`) a má platnú `TeacherPosition`.
3. Na predmete je definovaný spôsob ukončenia (`Course.completion_type`) a pravidlá bodového hodnotenia.
4. Číselník `Grade` je naplnený s prahmi `min_points` (východisková stupnica: A 91–100, B 81–90, C 73–80, D 65–72, E 56–64, FX 0–55).
5. Termín skúšky spadá do skúškového obdobia semestra (`Term`).

### 2.4 Hlavný scenár (happy path)

**UC-2.1 Vypísanie termínu**

1. Pedagóg otvorí *Moje predmety* a zvolí *Vypísať termín*.
2. Zadá dátum a čas (`start_at`), miestnosť (`room_id`), kapacitu, typ (riadny, opravný, komisionálny), `registration_deadline` a `cancellation_deadline`.
3. Systém overí:
   - a) termín leží v skúškovom období a v budúcnosti,
   - b) miestnosť a skúšajúci nemajú kolíziu v čase,
   - c) kapacita nepresahuje kapacitu miestnosti (varovanie),
   - d) `registration_deadline` je pred termínom a `cancellation_deadline` nie je pred `registration_deadline`,
   - e) je dodržaný minimálny počet vypísaných termínov na predmet (východiskovo riadny plus 2 opravné, konfigurovateľné), pričom tento počet sa vyhodnocuje na úrovni predmetu, nie jedného skúšajúceho.
4. Systém vytvorí `ExamTerm` a zverejní ho. Zapísaní študenti dostanú notifikáciu.

**UC-2.2 Prihlásenie a odhlásenie**

5. Študent otvorí *Skúšky*. Vidí termíny predmetov, ktoré má zapísané, s voľnou kapacitou a lehotami.
6. Pri prihlásení systém v transakcii (s uzamknutím riadku `ExamTerm`) overí:
   - a) aktuálny čas je pred `registration_deadline`,
   - b) je voľná kapacita,
   - c) študent má `CourseRegistration` v stave `POTVRDENY`,
   - d) splnil podmienky na skúšku (napr. udelený zápočet, ak ho predmet vyžaduje),
   - e) predmet už nemá splnený (žiadny `is_final` s vyhovujúcou známkou),
   - f) nemá povolené pokusy vyčerpané (limit podľa predpisu) a nemá kolíziu s iným termínom v tom istom čase,
   - g) nie je prihlásený na iný termín toho istého predmetu v tom istom skúškovom období bez ukončeného hodnotenia.
7. Systém vytvorí `ExamRegistration` a odošle potvrdenie.
8. Odhlásenie je možné do `cancellation_deadline`. Systém zruší `ExamRegistration`, uvoľní kapacitu a notifikuje čakateľov, ak existuje poradovník.

**UC-2.3 Zápis hodnotenia**

9. V deň termínu pedagóg otvorí súpis prihlásených a zaeviduje účasť (`attendance`: PRISIEL, NEPRISIEL, OSPRAVEDLNENY).
10. **Priebežné hodnotenie:** počas semestra pedagóg zapisuje `points_continuous` (a prípadne jednotlivé zložky, pozri kapitolu 5) a zápočet.
11. **Finálne hodnotenie:** po skúške pedagóg zadá `points_exam`. Systém spočíta `points_total`, pridelí známku podľa tabuľky `Grade` a zobrazí náhľad.
12. Pedagóg potvrdí. Systém v jednej transakcii:
    - a) nastaví predchádzajúcu správu tej istej `CourseRegistration` na `is_final = false`,
    - b) vloží novú `AssessmentReport` s `is_final = true`,
    - c) pri vyhovujúcej známke nastaví `credits_awarded = Course.ects_credits`, pri FX 0,
    - d) zapíše `AuditLog`,
    - e) vyvolá prepočet VŠP.
13. Študent dostane notifikáciu. Po `FX` sa mu ponúkne prihlásenie na opravný termín.

**UC-2.4 Výpočet VŠP**

14. Systém spustí prepočet po každej zmene `is_final` (udalosť) a súhrnne po uzávierke skúškového obdobia.
15. Vzorec:

$$VŠP = \frac{\sum_{i}(k_i \cdot z_i)}{\sum_{i} k_i}$$

kde $k_i$ sú kredity predmetu (`Course.ects_credits`) a $z_i$ je číselná hodnota známky (`Grade.numeric_value`: A 1,0, B 1,5, C 2,0, D 2,5, E 3,0, FX 4,0). Výsledok sa zaokrúhli na 2 desatinné miesta.

**Príklad:** predmety 6 ECTS známka B, 5 ECTS známka A, 4 ECTS známka D. VŠP = (6·1,5 + 5·1,0 + 4·2,5) / 15 = 24 / 15 = **1,60**.

16. Systém uloží výsledok do `StudyAverage` (NOVÉ) s typom: semestrálny, ročný alebo kumulatívny. Uloží aj zoznam vstupných správ, aby bol výpočet reprodukovateľný.

### 2.5 Alternatívne a chybové scenáre

| ID | Podmienka | Reakcia systému |
|----|-----------|-----------------|
| A1 | Prihlásenie po `registration_deadline` | Odmietnutie. Výnimku môže udeliť skúšajúci alebo referent (zápis do `AuditLog`). |
| A2 | Odhlásenie po `cancellation_deadline` | Odhlásenie nie je možné. Ak sa študent nedostaví bez ospravedlnenia, hodnotí sa podľa predpisu (východiskovo `FX`, pokus sa započíta). |
| A3 | Termín je plný | Poradovník alebo ponuka iného termínu. Skúšajúci môže kapacitu navýšiť. |
| A4 | Študent nemá zápočet | Blokácia prihlásenia s vysvetlením. |
| A5 | Skúšajúci ruší termín | Systém označí termín `ZRUSENY`, notifikuje všetkých prihlásených a pri lehote kratšej než limit vyžaduje dôvod. Prihlásení nestrácia pokus. |
| A6 | Študent sa nedostaví, ale ospravedlní | Skúšajúci nastaví `OSPRAVEDLNENY` a pokus sa nezapočíta. |
| A7 | Oprava hodnotenia po uzavretí | Pedagóg podá žiadosť s dôvodom, referent (alebo garant) ju schváli. Vznikne **nová** správa a stará ostane v histórii (`is_final = false`). |
| A8 | Komisionálna skúška | Referent vypíše termín typu `KOMISIONALNY` s komisiou. Výsledok zapisuje predseda komisie. |
| A9 | Zápis hodnotenia po lehote | Systém upozorní pedagóga a eskaluje vedúcemu katedry. Hodnotenie sa uloží s príznakom oneskorenia. |
| A10 | Klasifikovaný zápočet bez skúšobného termínu | `AssessmentReport` sa vytvára bez `exam_registration_id`, len z priebežných bodov. |
| A11 | Opakovaný predmet | Do VŠP vstupuje pokus podľa nastavenej politiky (pozri nižšie). |
| E1 | Súbežná registrácia posledného miesta | `409 Conflict`, druhý študent dostane alternatívu. |
| E2 | Body mimo rozsahu alebo neúplné zložky | Validačná chyba, uloženie nie je možné. |
| E3 | Hodnotí pedagóg, ktorý nemá oprávnenie k predmetu | `403 Forbidden`, záznam do bezpečnostného logu. |

**Politika VŠP (konfigurovateľná, vyžaduje potvrdenie podľa Študijného poriadku TUKE):**

| Otázka | Navrhovaný default |
|--------|--------------------|
| Započítavajú sa predmety s `FX`? | Áno, s hodnotou 4,0, kým nie sú úspešne opakované |
| Ako sa počíta opakovaný predmet? | Do priemeru vstupuje posledná finálna známka, predošlé neúspešné pokusy sa zaznamenávajú, ale konfigurácia určuje, či vstupujú |
| Zápočty bez známky | Do VŠP nevstupujú |
| Uznané predmety | Do VŠP nevstupujú, kredity sa započítavajú |

### 2.6 Výstupný stav (postconditions)

| Stav | Hodnota |
|------|---------|
| Termín vypísaný | `ExamTerm` existuje a je zverejnený, notifikácie odoslané |
| Študent prihlásený | Existuje jedna `ExamRegistration`, kapacita zníženého termínu je aktuálna |
| Študent odhlásený | `ExamRegistration` zrušená, kapacita uvoľnená |
| Hodnotenie zapísané | Presne jedna `AssessmentReport` s `is_final = true` pre `CourseRegistration`, staršie ostávajú v histórii |
| Kredity | `credits_awarded` nastavené podľa výsledku |
| VŠP | Aktualizovaný záznam `StudyAverage` |
| Audit | Každá zmena je zaznamenaná v `AuditLog` |

### 2.7 Sekvenčný diagram: prihlásenie na skúšku a zápis známky

```mermaid
sequenceDiagram
    autonumber
    actor S as Študent
    actor P as Pedagóg
    participant UI as Web UI
    participant API as Backend API
    participant DB as Databáza

    Note over P,DB: Fáza A - vypísanie termínu
    P->>UI: Vyplní termín (dátum, miestnosť, kapacita, uzávierky)
    UI->>API: POST /exam-terms
    API->>DB: Kontrola kolízie miestnosti a skúšajúceho
    DB-->>API: Bez kolízie
    API->>DB: INSERT ExamTerm
    DB-->>API: OK
    API-->>UI: 201 Created
    UI-->>P: Termín zverejnený
    API--)S: Notifikácia o novom termíne

    Note over S,DB: Fáza B - prihlásenie študenta
    S->>UI: Otvorí zoznam skúšok
    UI->>API: GET /exam-terms?course=...
    API->>DB: SELECT termíny a voľná kapacita
    DB-->>API: Zoznam termínov
    API-->>UI: Termíny s lehotami
    S->>UI: Zvolí termín a klikne Prihlásiť
    UI->>API: POST /exam-registrations
    API->>DB: BEGIN a SELECT ExamTerm FOR UPDATE
    API->>DB: Kontrola zápisu predmetu, zápočtu a predošlých pokusov
    DB-->>API: Údaje študenta
    alt Lehota vypršala, termín plný alebo podmienky nesplnené
        API->>DB: ROLLBACK
        API-->>UI: 409 alebo 422 s dôvodom
        UI-->>S: Prihlásenie zamietnuté
    else Všetky podmienky splnené
        API->>DB: INSERT ExamRegistration
        API->>DB: COMMIT
        API-->>UI: 201 Created
        UI-->>S: Potvrdenie prihlásenia
    end

    Note over S,DB: Fáza C - odhlásenie
    S->>UI: Klikne Odhlásiť
    UI->>API: DELETE /exam-registrations/id
    API->>DB: SELECT ExamTerm a cancellation_deadline
    DB-->>API: Termín
    alt Pred cancellation_deadline
        API->>DB: DELETE ExamRegistration
        API-->>UI: 204 No Content
        UI-->>S: Odhlásenie potvrdené
    else Po cancellation_deadline
        API-->>UI: 422 Odhlásenie už nie je možné
        UI-->>S: Zobrazí upozornenie
    end

    Note over P,DB: Fáza D - hodnotenie
    P->>UI: Otvorí súpis prihlásených
    UI->>API: GET /exam-terms/id/registrations
    API->>DB: SELECT ExamRegistration
    DB-->>API: Zoznam študentov
    API-->>UI: Súpis
    P->>UI: Zapíše účasť a body zo skúšky
    UI->>API: PUT /assessments
    API->>DB: SELECT priebežné body a tabuľku Grade
    DB-->>API: Body a prahy známok
    API->>API: Výpočet points_total a známky
    API-->>UI: Náhľad výsledku
    P->>UI: Potvrdí hodnotenie
    UI->>API: POST /assessments/confirm
    API->>DB: BEGIN
    API->>DB: UPDATE staršie AssessmentReport na is_final = false
    API->>DB: INSERT AssessmentReport s is_final = true
    API->>DB: UPDATE credits_awarded
    API->>DB: INSERT AuditLog
    API->>DB: Prepočet VŠP a INSERT alebo UPDATE StudyAverage
    API->>DB: COMMIT
    API-->>UI: 200 OK
    UI-->>P: Hodnotenie uložené
    API--)S: Notifikácia o výsledku a novom VŠP
```

---

## 3. Proces: správa záverečných prác

### 3.1 Zoznam use cases

| ID | Use case | Primárny aktér |
|----|----------|----------------|
| UC-3.1 | Vypísanie a schválenie tém | Školiteľ, Vedúci katedry |
| UC-3.2 | Prihlásenie študenta na tému a jej pridelenie | Študent, Školiteľ |
| UC-3.3 | Odovzdanie práce a registrácia v CRZP | Študent |
| UC-3.4 | Vkladanie posudkov | Školiteľ, Oponent |
| UC-3.5 | Obhajoba a hodnotenie | Komisia, Študijný referent |

### 3.2 Aktéri

| Aktér | Rola v procese |
|-------|----------------|
| Školiteľ | Navrhuje témy, prijíma študentov, vedie prácu, píše posudok |
| Vedúci katedry | Schvaľuje témy a oponentov, určuje pridelenie |
| Študent | Prihlasuje sa na tému, odovzdáva prácu |
| Oponent (interný alebo externý) | Vypracúva posudok |
| Predseda a členovia komisie | Vedú obhajobu a hodnotia |
| Študijný referent | Administrácia lehôt, termínov obhajob, protokolov |
| CRZP (externý systém) | Centrálny register záverečných a kvalifikačných prác, evidencia a kontrola originality |
| Systém | Stráži stavy a lehoty, integruje CRZP, notifikuje |

### 3.3 Vstupné podmienky (preconditions)

1. Študent má `Study` v stave *aktívne* v ročníku, v ktorom sa práca zadáva, a spĺňa podmienky programu (napr. minimálny počet získaných kreditov).
2. Katedra má oprávnenie vypisovať témy pre daný `StudyProgram` a `AcademicYear`.
3. Sú definované lehoty (vypísanie tém, prihlasovanie, zadanie, odovzdanie, obhajoby) pre fakultu a akademický rok.
4. Externé integrácie (CRZP, antiplagiátorský systém) sú nakonfigurované, pričom presné rozhranie treba potvrdiť s prevádzkovateľom registra (CVTI SR).
5. Oponent a členovia komisie existujú ako `Person` (externí bez `UserAccount` sú povolení).

### 3.4 Stavový model záverečnej práce

| Entita | Stavy |
|--------|-------|
| `ThesisTopic` | NAVRHNUTA → SCHVALENA_KATEDROU → ZVEREJNENA → PRIDELENA / UZAVRETA |
| `Thesis` | ZADANA → V_RIESENI → ODOVZDANA → V_KONTROLE_CRZP → PRIPRAVENA_NA_OBHAJOBU → OBHAJENA / NEOBHAJENA |

### 3.5 Hlavný scenár (happy path)

**UC-3.1 Vypísanie tém**

1. Školiteľ vytvorí `ThesisTopic` (názov v SK a EN, anotácia, typ BP/DP/DizP, program, katedra, akademický rok) a odošle ju na schválenie.
2. Vedúci katedry tému skontroluje a schváli. Systém ju zverejní v katalógu tém.

**UC-3.2 Prihlásenie a pridelenie**

3. Študent prehľadáva témy (filtre: program, katedra, školiteľ) a podá prihlášku `ThesisApplication` (NOVÉ). Môže mať súčasne najviac N aktívnych prihlášok (konfigurácia).
4. Systém overí oprávnenosť študenta (aktívne štúdium, typ práce zodpovedá stupňu štúdia, splnené podmienky programu) a limit počtu vedených prác školiteľa.
5. Školiteľ prihlášku akceptuje. Vedúci katedry pridelenie potvrdí.
6. Systém vytvorí `Thesis` (stav `ZADANA`) s väzbou na `Study`, `ThesisTopic` a školiteľa. Téma prejde do stavu `PRIDELENA` a ostatné prihlášky na ňu sa automaticky zamietnu. Referent vygeneruje zadanie práce.

**UC-3.3 Odovzdanie a CRZP**

7. Po vypracovaní študent nahrá prácu vo formáte PDF (limit veľkosti, kontrola vernosti formátu, textová vrstva) a vyplní metadáta: abstrakt (SK a EN), kľúčové slová, súhlas s licenciou. Uloží sa `file_ref` a kontrolný súčet.
8. Systém overí lehotu odovzdania a nastaví stav `ODOVZDANA`.
9. Systém odošle prácu a metadáta do CRZP asynchronne (fronta s opakovaním). CRZP vráti identifikátor registrácie a protokol originality (percento zhody).
10. Systém uloží `plagiarism_score`, identifikátor CRZP a odkaz na protokol (`CrzpSubmission`, NOVÉ) a zobrazí ho školiteľovi. Stav prejde na `V_KONTROLE_CRZP`, po vyhodnotení na `PRIPRAVENA_NA_OBHAJOBU`.

**UC-3.4 Posudky**

11. Vedúci katedry určí oponenta (`ThesisOpponent`, `deadline`). Systém oponenta notifikuje a sprístupní mu prácu (externý oponent cez jednorazový bezpečný odkaz).
12. Školiteľ a oponent vložia posudky (`ThesisReview`): text alebo súbor, návrh hodnotenia (`proposed_grade_code`), otázky na obhajobu.
13. Po vložení všetkých požadovaných posudkov ich systém sprístupní študentovi v lehote podľa predpisu.

**UC-3.5 Obhajoba**

14. Referent určí komisiu (`ExamCommittee`) a termín obhajoby (`Defense.held_at`, miestnosť) a pozve zúčastnených.
15. Systém overí predpoklady: práca je odovzdaná, prebehla kontrola CRZP, sú vložené všetky posudky.
16. Na obhajobe komisia hodnotí. Tajomník alebo predseda zapíše výsledok (`grade_code`, `result`) a nahrá protokol (`protocol_ref`).
17. Systém nastaví `Thesis.status = OBHAJENA`, uloží známku a aktualizuje stav `Study` (podmienka pre ďalší krok, teda štátnu skúšku a promócie, pozri otvorené otázky).

### 3.6 Alternatívne a chybové scenáre

| ID | Podmienka | Reakcia systému |
|----|-----------|-----------------|
| A1 | Katedra tému zamietne | Stav `VRATENA` s komentárom, školiteľ ju upraví. |
| A2 | Študent navrhne vlastnú tému | Vytvorí sa `ThesisTopic` v stave `NAVRHNUTA_STUDENTOM`, školiteľ a vedúci katedry ju musia schváliť. |
| A3 | Viac študentov na jednu tému | Prideľuje sa najviac jednému (pravidlo 1:0..1). Ostatné prihlášky sa zamietnu s ponukou podobných tém. |
| A4 | Školiteľ dosiahol limit vedených prác | Prihláška je zablokovaná, systém navrhne iných školiteľov. |
| A5 | Prihláška nie je akceptovaná v lehote | Automatická expirácia, notifikácia oboch strán. |
| A6 | Zmena témy alebo školiteľa počas riešenia | Žiadosť schvaľuje vedúci katedry (prípadne dekan). Pôvodná väzba ostáva v histórii. |
| A7 | Odovzdanie po lehote | Blokácia. Predĺženie lehoty schvaľuje referent alebo dekan a eviduje sa v `AuditLog`. |
| A8 | PDF nespĺňa požiadavky (veľkosť, formát, bez textovej vrstvy) | Odmietnutie s konkrétnym dôvodom, stav sa nemení. |
| A9 | CRZP je nedostupný | Práca ostáva `ODOVZDANA`, odosielanie sa opakuje s exponenciálnym oneskorením. Po prekročení limitu pokusov sa eskaluje referentovi. Študent lehotu nestráca. |
| A10 | Miera zhody prekročí prah | Školiteľ (prípadne komisia pre etiku) posúdi protokol, systém môže blokovať postup na obhajobu do rozhodnutia. Prah je konfigurovateľný. |
| A11 | Oponent nedodá posudok včas | Pripomienky, po lehote eskalácia vedúcemu katedry a možnosť výmeny oponenta. |
| A12 | Školiteľ je zároveň priradený ako oponent | Blokácia (pravidlo 7 doménového modelu). |
| A13 | Negatívny posudok | Obhajoba sa uskutoční, stanovisko posudzuje komisia. Systém zobrazí upozornenie pri termíne. |
| A14 | Obhajoba neúspešná | Vznikne nový `Defense` s `attempt_no + 1`. Opakovanie a termín upravuje predpis. |
| A15 | Študent práci neodovzdá | Po uplynutí lehoty sa téma uzavrie a `Thesis` sa označí `NEODOVZDANA`. Ďalší postup rieši referent podľa predpisu. |
| E1 | Chyba pri ukladaní súboru | Transakcia sa vráti, stav sa nezmení, chyba sa zaloguje. |
| E2 | Neoprávnený prístup k posudku alebo práci | `403 Forbidden`, záznam do logu. Prístup majú len účastníci procesu. |

### 3.7 Výstupný stav (postconditions)

| Stav | Hodnota |
|------|---------|
| Téma pridelená | `Thesis` existuje, `ThesisTopic.status = PRIDELENA`, ostatné prihlášky uzavreté |
| Práca odovzdaná | Súbor s kontrolným súčtom uložený, `submitted_at` nastavené, práca registrovaná v CRZP s identifikátorom |
| Posudky | Všetky požadované `ThesisReview` existujú a sú sprístupnené študentovi |
| Obhajoba úspešná | `Defense` so známkou a protokolom, `Thesis.status = OBHAJENA` |
| Obhajoba neúspešná | `Thesis.status = NEOBHAJENA`, možnosť opakovania (`attempt_no + 1`) |
| Audit | Všetky zmeny stavov, lehoty a výnimky sú v `AuditLog` |

---

## 4. Prierezové požiadavky

| Oblasť | Požiadavka |
|--------|------------|
| Súbežnosť | Kapacity (predmet, cvičenie, termín) sa strážia transakčne. Všetky zápisy sú idempotentné (kľúč požiadavky). |
| Výkon | Špičky pri otvorení zápisu a skúškových termínov, preto fronta požiadaviek, cache prehľadov a indexy na `offering_id`, `exam_term_id`. |
| Bezpečnosť | Známky a osobné údaje len cez RBAC a kontrolu riadkov, šifrovanie súborov záverečných prác v pokoji. |
| Dostupnosť integrácií | CRZP a e-mail sú asynchrónne s opakovaním a monitoringom. |
| Legislatíva | Ochrana osobných údajov (GDPR), uchovávanie protokolov o štúdiu podľa archivačných lehôt. |
| Auditovateľnosť | História hodnotení sa nemaže. Opravy sú nové záznamy s dôvodom. |

---

## 5. Odporúčané doplnenia doménového modelu

Analýza procesov odhalila entity, ktoré v modeli v1.0 chýbajú:

| Nová entita | Účel | Kľúčové atribúty |
|-------------|------|------------------|
| **EnrollmentPeriod** | Zápisové okná a limity | `id`, `faculty_id`, `academic_year_id`, `study_year`, `opens_at`, `closes_at`, `min_credits`, `max_credits` |
| **WaitlistEntry** | Poradovník na cvičenie, predmet alebo skúšobný termín | `id`, `target_type`, `target_id`, `course_registration_id`, `created_at`, `position` |
| **StudyAverage** | Uložený VŠP a snapshot výpočtu | `id`, `study_id`, `scope` (SEMESTER/YEAR/CUMULATIVE), `period_id`, `value`, `credits_total`, `computed_at` |
| **AssessmentComponent** (voliteľne) | Zložky priebežného hodnotenia (test, projekt, aktivita) | `id`, `report_id`, `name`, `points`, `max_points` |
| **ThesisApplication** | Prihláška študenta na tému | `id`, `topic_id`, `study_id`, `status`, `submitted_at`, `decided_at` |
| **CrzpSubmission** | Stav integrácie s CRZP | `id`, `thesis_id`, `external_id`, `status`, `similarity_percent`, `protocol_ref`, `attempts`, `last_error` |
| **AuditLog** | Audit zmien | `id`, `actor_account_id`, `entity`, `entity_id`, `action`, `old_value`, `new_value`, `reason`, `at` |
| **Notification** | Notifikácie používateľov | `id`, `account_id`, `channel`, `template`, `payload`, `sent_at`, `read_at` |

Doplniť treba aj atribúty do existujúcich entít: `EnrollmentSheet.signed_by`, `ExamTerm.status` (VYPISANY/UZAVRETY/ZRUSENY), `CourseRegistration.status` (ZAPISANY/POTVRDENY/ZRUSENY), `Thesis.file_checksum`.

---

## 6. Otvorené otázky na potvrdenie

1. Aké sú presné limity ECTS (minimum a maximum za semester a rok) pre jednotlivé stupne a formy štúdia na TUKE a existujú výnimky?
2. Je kolízia rozvrhu **tvrdá** (blokujúca) alebo sa môže povoliť so schválením referenta?
3. Koľko termínov musí skúšajúci vypísať a aké sú minimálne lehoty medzi nimi a pred uzávierkou prihlasovania?
4. Ako presne sa má do VŠP započítať `FX` a opakovaný predmet podľa aktuálneho Študijného poriadku TUKE?
5. Aký je aktuálny spôsob integrácie s CRZP (API, súborové rozhranie alebo ručné nahrávanie) a kto zodpovedá za prevádzku spojenia?
6. Akú hranicu miery zhody považuje TUKE za postúpenie na posúdenie a kto o tom rozhoduje?
7. Má byť súčasťou systému aj **štátna skúška** a promócie, a ak áno, ako sa viažu na `Defense`?
8. Ktoré procesy majú byť plne asynchrónne (zápis, notifikácie) a aké sú očakávané špičky súbežných používateľov?

Pokračujem prvým bodom z ponuky, teda stavovými diagramami. Sú v Mermaid a vychádzajú z kapitol 1 až 3 a z doplnení v kapitole 5.

## 1. EnrollmentSheet

```mermaid
stateDiagram-v2
    [*] --> DRAFT: začiatok roka (systém/referent)
    DRAFT --> ODOSLANY: študent odošle, validácie OK
    ODOSLANY --> SCHVALENY: referent schváli, uzamknutie
    ODOSLANY --> VRATENY: referent vráti s komentárom
    VRATENY --> ODOSLANY: študent upraví a odošle znova
    SCHVALENY --> OTVORENY_REFERENTOM: referent odomkne (A10)
    OTVORENY_REFERENTOM --> SCHVALENY: referent zmenu vykoná a znovu uzamkne
    SCHVALENY --> [*]: koniec akademického roka
```

| Prechod | Guard / podmienka | Vedľajší efekt |
|---|---|---|
| DRAFT → ODOSLANY | min. kredity, splnené skupiny PV, pridelené povinné typy jednotiek, okno otvorené | úloha vo fronte referenta |
| ODOSLANY → SCHVALENY | rola referent, správna fakulta | `signed_at`, `signed_by`, `CourseRegistration` → `POTVRDENY`, notifikácia, export rozvrhu |
| ODOSLANY → VRATENY | povinný komentár | notifikácia študentovi |
| SCHVALENY → OTVORENY_REFERENTOM | povinný dôvod | `AuditLog` |
| OTVORENY_REFERENTOM → SCHVALENY | znovu prejdú validácie | `AuditLog`, notifikácia |

Poznámka: DRAFT rezervuje kapacitu len krátkodobo (napr. 15 minút), takže rezervácia patrí do TTL mechanizmu, nie do stavu listu.

## 2. CourseRegistration

```mermaid
stateDiagram-v2
    [*] --> ZAPISANY: študent pridá predmet
    ZAPISANY --> POTVRDENY: schválenie listu
    ZAPISANY --> ZRUSENY: študent odstráni pred odoslaním (A11)
    POTVRDENY --> ZRUSENY: referent po odomknutí
    ZRUSENY --> [*]
```

## 3. ExamTerm

```mermaid
stateDiagram-v2
    [*] --> VYPISANY: pedagóg vypíše a zverejní
    VYPISANY --> VYPISANY: zmena kapacity, prihlásenia a odhlásenia
    VYPISANY --> ZRUSENY: skúšajúci ruší (A5)
    VYPISANY --> UZAVRETY: termín prebehol, hodnotenia zapísané
    ZRUSENY --> [*]
    UZAVRETY --> [*]
```

| Prechod | Guard | Vedľajší efekt |
|---|---|---|
| → VYPISANY | termín v skúškovom období, bez kolízie miestnosti a skúšajúceho, správne poradie lehôt | notifikácia zapísaným |
| VYPISANY → ZRUSENY | dôvod (povinný pri krátkej lehote) | notifikácia prihlásených, pokus sa nezapočíta |
| VYPISANY → UZAVRETY | všetkým prihláseným je zapísaná `attendance` a finálne hodnotenie alebo neúčasť | prepočet VŠP, uvoľnenie poradovníka |

Registrácia sa uzatvára po `registration_deadline` ako odvodená podmienka, nie ako samostatný stav. Vďaka tomu zostáva stavový model jednoduchý a lehoty ostávajú údajom.

## 4. Thesis (vrátane ThesisTopic)

```mermaid
stateDiagram-v2
    [*] --> ZADANA: pridelenie témy
    ZADANA --> V_RIESENI: zadanie vygenerované
    V_RIESENI --> ODOVZDANA: PDF OK, v lehote
    V_RIESENI --> NEODOVZDANA: lehota uplynula (A15)
    ODOVZDANA --> V_KONTROLE_CRZP: odoslané do CRZP
    V_KONTROLE_CRZP --> PRIPRAVENA_NA_OBHAJOBU: protokol OK, posudky vložené
    V_KONTROLE_CRZP --> V_KONTROLE_CRZP: posúdenie zhody (A10)
    PRIPRAVENA_NA_OBHAJOBU --> OBHAJENA: výsledok obhajoby
    PRIPRAVENA_NA_OBHAJOBU --> NEOBHAJENA: neúspešná obhajoba
    NEOBHAJENA --> PRIPRAVENA_NA_OBHAJOBU: nový Defense, attempt_no + 1 (A14)
    OBHAJENA --> [*]
    NEODOVZDANA --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> NAVRHNUTA: školiteľ vytvorí
    [*] --> NAVRHNUTA_STUDENTOM: študent navrhne (A2)
    NAVRHNUTA --> SCHVALENA_KATEDROU: vedúci katedry
    NAVRHNUTA --> VRATENA: zamietnutie (A1)
    NAVRHNUTA_STUDENTOM --> SCHVALENA_KATEDROU: školiteľ aj vedúci katedry
    VRATENA --> NAVRHNUTA: úprava
    SCHVALENA_KATEDROU --> ZVEREJNENA
    ZVEREJNENA --> PRIDELENA: akceptácia a potvrdenie
    ZVEREJNENA --> UZAVRETA
    PRIDELENA --> UZAVRETA: práca neodovzdaná
```

## Nezrovnalosti, ktoré som pri tom našiel

1. **Chýbajúce stavy v tabuľke 3.4:** `ThesisTopic` v alternatívach používa `VRATENA` a `NAVRHNUTA_STUDENTOM`, `Thesis` používa `NEODOVZDANA`. Treba ich doplniť do stavového modelu.
2. **NEOBHAJENA nie je koncový stav.** Pri opakovaní sa vracia do `PRIPRAVENA_NA_OBHAJOBU`. Ak sa vyčerpajú pokusy, treba ďalší koncový stav (napr. `UKONCENA_NEUSPESNE`), inak zostane prechod nedefinovaný.
3. **Posudky nemajú vlastný stav.** Prechod na `PRIPRAVENA_NA_OBHAJOBU` závisí od kombinácie CRZP a posudkov. Odporúčam vyhodnocovať to ako guard, nie ako ďalší stav.
4. **Stav zápisového listu a schválenie po termíne:** ak sa list odomkne (A10) po začatí semestra, treba určiť, či sa znovu spúšťajú kontroly kapacít a prerekvizít.

Začínam súborom `docker-compose.yml`, potom nasleduje samotný návrh.# Technický návrh AIS TUKE

Návrh vychádza z doménového modelu a procesov (v1.0). Čísla o záťaži sú **odhady na overenie**: napríklad ~10 000 aktívnych študentov a špička ~3 000 súbežných používateľov v prvých minútach otvorenia zápisu.

## 1. Proces vývoja

### Metodika: Scrum, 2-týždňové šprinty

Scrum sa hodí, lebo doména je veľká a požiadavky sa spresňujú s referentmi a garantmi až za pochodu (otvorené otázky v kap. 6 to potvrdzujú). Dvojtýždňový šprint dáva dosť času na vertikálny rez (napr. "prihlásenie na skúšku" od UI po DB) a zároveň časté demo pre stakeholderov.

| Prvok | Nastavenie |
|---|---|
| Tím | 5 až 7 vývojárov, Product Owner (zástupca študijného oddelenia), Scrum Master, 1 QA/SDET, DevOps (môže byť rola, nie človek) |
| Ceremónie | Planning, denný stand-up (15 min), Refinement (týždenne), Review s referentmi, Retrospektíva |
| Product backlog | Epiky = procesy 1 až 3 (zápis, skúšky, záverečné práce), Stories sú väzbou na `UC-x.y` |
| Definition of Done | Kód po review, testy zelené, migrácia reverzibilná, audit a RBAC pokryté, prístupnosť overená (axe), dokumentácia API aktualizovaná |

**Akademický kalendár je pevný tvrdý limit.** Zápis, skúškové obdobie a termíny odovzdania prác sa nedajú posunúť, preto:
- release freeze týždeň pred otvorením zápisov a počas prvých dní skúškového obdobia,
- funkcie pre daný semester musia byť hotové aspoň 4 týždne vopred (čas na UAT a záťažový test),
- rizikové zmeny idú za feature flagom, ktorý sa dá vypnúť bez nasadenia.

### Životný cyklus požiadavky

| Krok | Čo sa deje | Výstup / brána |
|---|---|---|
| 1. User Story | Formát INVEST, akceptačné kritériá v Gherkine (Given/When/Then), odkaz na `UC-` a `A/E` scenáre | Story je *Ready* po refinemente |
| 2. Vývoj | Krátka feature vetva, testy spolu s kódom, migrácia v štýle expand/contract | Draft PR |
| 3. Pull Request | Šablóna (čo, prečo, ako testovať, dopad na dáta), automatické kontroly | CI musí byť zelené |
| 4. Code review | 1 schválenie (2 pre zápis/hodnotenia/autentifikáciu), `CODEOWNERS` podľa modulu | Merge do `main` |
| 5. CI | lint, typecheck, unit, integračné testy (Testcontainers), SAST, scan závislostí a obrazov, build kontajnera | Nemenný obraz s tagom = commit SHA |
| 6. Staging | Automatický deploy z `main`, migrácie, seed, E2E a smoke testy | Zelený staging |
| 7. Produkcia | Manuálne schválenie (PO/DevOps), rolling deploy, smoke test, sledovanie metrík 30 min | Rollback = predchádzajúci tag |
| 8. Overenie | Demo na Review, spätná väzba, uzavretie story | Story je *Done* |

Migrácie databázy sa robia v štýle **expand/contract**: najprv sa pridá nová štruktúra (kompatibilná so starým kódom), potom sa nasadí kód, až následne sa stará štruktúra odstráni. Vďaka tomu je rollback aplikácie vždy bezpečný.

### Git branching: trunk-based

- `main` je vždy nasaditeľná. Feature vetvy žijú najviac 1 až 2 dni, veľké funkcie sa rozbijú na malé PR a skryjú za feature flag.
- Release = tag `vX.Y.Z` na `main` (semantic versioning). Hotfix sa vyrobí z tagu, opraví a vráti do `main`.
- Ochrana `main`: žiadny priamy push, povinné CI a review, lineárna história (squash merge), podpísané commity.

GitFlow som nezvolil, lebo dlhé vetvy `develop` a `release` na tímoch tejto veľkosti len odďaľujú integráciu a generujú merge konflikty. Trunk-based s feature flagmi rieši potrebu "hotové, ale ešte nezapnuté" priamo.

### Testovacia stratégia

| Úroveň | Podiel | Nástroje | Čo pokrýva |
|---|---|---|---|
| Unit | ~70 % | Vitest/Jest | Čistá doménová logika: výpočet VŠP, prevod bodov na známky, kolízie rozvrhu, validácia prerekvizít |
| Integračné | ~25 % | Testcontainers (skutočný Postgres a Redis) | Repozitáre, transakcie, RBAC, migrácie, **súbežnosť** |
| E2E | ~5 % | Playwright | Kritické cesty: zápis a schválenie listu, prihlásenie na skúšku, zápis známky, odovzdanie práce |
| Nefunkčné | podľa plánu | k6, axe-core, OWASP ZAP | Záťaž, prístupnosť, bezpečnosť |

Dva testy sú pre tento systém povinné:
1. **Test súbežnosti:** 200 paralelných prihlásení na termín s 30 miestami, výsledok musí byť presne 30 úspechov a 170 odmietnutí (`409`), nikdy 31.
2. **Záťažový scenár zápisu:** k6 simuluje 2x očakávanú špičku na staging prostredí s realistickými dátami, spúšťa sa pred každým semestrom.

Ďalej: contract testy voči OpenAPI špecifikácii, a11y kontrola v CI a mutačné testy (Stryker) na kritické moduly hodnotenia.

## 2. Architektúra

### Modulárny monolit

Zvolil som **modulárny monolit** (jeden nasaditeľný celok, striktne oddelené moduly, jedna databáza).

Prečo nie microservices: ide o transakčne silne prepojenú doménu (zápis ↔ kapacity ↔ kredity ↔ VŠP), takže rozdelenie by prinieslo distribuované transakcie, sagy a zložitú prevádzku bez reálneho prínosu. Tím je malý a univerzita má obmedzené prevádzkové kapacity. Záťaž je predvídateľná a krátka, nie trvalo vysoká.

Prečo to nie je "veľká guľa bahna": moduly komunikujú len cez verejné rozhrania a udalosti, hranice sa strážia v CI (napr. `dependency-cruiser`). Ak sa jeden modul raz ukáže ako problém (napr. integrácia s CRZP), dá sa vyňať ako samostatná služba.

```mermaid
flowchart LR
    U[Používateľ] --> P[Reverse proxy / WAF<br/>Traefik alebo Nginx]
    P --> FE[Frontend<br/>Next.js SSR]
    P --> API[Backend API<br/>NestJS, N replík]
    FE -->|BFF, session cookie| API
    API --> PG[(PostgreSQL<br/>primary + replika)]
    API --> R[(Redis<br/>cache, session,<br/>rate limit, fronty)]
    W[Worker<br/>ten istý kód, iný proces] --> R
    W --> PG
    W --> EXT[CRZP, e-mail,<br/>PDF/iCal generovanie]
    API -.OIDC.-> IDP[Univerzitné IdP]
```

Moduly backendu:

| Modul | Zodpovednosť |
|---|---|
| `identity` | OIDC, session, mapovanie na `UserAccount`, `UserRole`, RBAC |
| `study` | Študent, štúdium, program, plán |
| `enrollment` | Zápisový list, registrácie, rozvrh, kolízie, poradovníky |
| `exams` | Termíny, prihlásenia, hodnotenie, VŠP |
| `theses` | Témy, práce, posudky, obhajoby |
| `integration` | CRZP, e-mailový gateway (anti-corruption vrstva) |
| `platform` | Audit, notifikácie, konfigurácia, feature flagy |

### Riešenie špičiek (spike load)

Najlacnejšie opatrenia sú na začiatku zoznamu.

| # | Opatrenie | Poznámka |
|---|---|---|
| 1 | **Rozložené okná zápisu** po fakultách a ročníkoch (`EnrollmentPeriod`) | Zadarmo. Znižuje špičku o rád. |
| 2 | **Atómová kontrola kapacity** v databáze | `UPDATE … SET taken = taken + 1 WHERE id = ? AND taken < capacity` a kontrola počtu zmenených riadkov. Bez čakania na zámok, bez cache pre kapacity. |
| 3 | **Idempotentné zápisy** | Hlavička `Idempotency-Key`, uložený výsledok v Redis alebo DB, takže dvojklik nevytvorí duplicitu. |
| 4 | **Rate limiting** v Redis | Token bucket na používateľa a IP, prísnejší na zápisové endpointy. |
| 5 | **Cache čítaní** v Redis | Katalóg predmetov, rozvrh, plány. Zobrazená voľná kapacita je orientačná, rozhoduje vždy DB. |
| 6 | **Asynchrónne vedľajšie úlohy** (BullMQ) | Notifikácie, PDF/iCal, CRZP, prepočet VŠP po uzávierke. Kritická cesta ostáva krátka. |
| 7 | **Horizontálne škálovanie** | Bezstavový backend (2 až 4 repliky), PgBouncer pred Postgresom, read replika na prehľady. |
| 8 | **Čakáreň (voliteľne)** | Ak záťažový test ukáže potrebu: fronta pri vstupe s pridelenou pozíciou. Zatiaľ nie je nutná. |

Pri tomto zmysle hot path (jeden krátky `UPDATE` plus insert) zvládne bežná inštancia PostgreSQL stovky zápisov za sekundu. Pred nasadením to treba potvrdiť k6 testom na vlastných dátach, nie spoliehať sa na tento odhad.

### Technologický stack

| Vrstva | Voľba | Zdôvodnenie |
|---|---|---|
| Frontend | **Next.js (React, TypeScript)**, Tailwind alebo komponentová knižnica postavená na Radix, i18n (SK/EN) | Responzívny dizajn mobile-first. **WCAG 2.2 AA**: sémantické HTML, klávesnicová navigácia, kontrasty, ARIA, axe v CI a manuálny audit čítačkou obrazovky pred nasadením. Verejný sektor ho v SR aj EÚ aj právne vyžaduje. |
| Backend | **NestJS (TypeScript)** | Moduly NestJS zodpovedajú modulom domény. Zdieľané typy s frontendom (jeden jazyk, menej kontextových prepnutí). |
| API | **REST + OpenAPI 3.1** | Jednoduché cachovanie, rate limiting a idempotencia po endpointoch, generovanie klienta a contract testy. GraphQL som zavrhol: sťažuje limitovanie podľa nákladu dotazu a pridáva komplexitu bez zjavného prínosu pre tento typ systému. |
| Prístup k DB | **Kysely alebo Drizzle** + SQL migrácie | Potrebujeme plnú kontrolu nad `FOR UPDATE`, podmienenými `UPDATE` a exclusion constraints. ORM s ťažkou abstrakciou tu prekáža. |
| Databáza | **PostgreSQL 16** | Transakcie, `CHECK`/`UNIQUE`/exclusion constraints na kolízie, JSONB pre `AuditLog.old_value/new_value`. |
| Cache, fronty, sessions | **Redis 7** | Session store, rate limiting, BullMQ fronty, cache. V produkcii oddeliť inštanciu cache (`allkeys-lru`) od front (`noeviction`). |
| Pozorovateľnosť | OpenTelemetry, Prometheus, Grafana, Loki, Sentry | Alerty na p95 latenciu, chybovosť, hĺbku front, pripojenia do DB. |

Spring Boot alebo FastAPI sú plnohodnotné alternatívy. Ak má tím silnejšie skúsenosti s Javou (na univerzitách časté), Spring Boot je rozumná voľba a architektúra sa nemení. Rozhodnutie by som zafixoval v ADR (Architecture Decision Record) po konzultácii s tímom, lebo pre dlhodobú udržiavateľnosť rozhoduje znalosť tímu viac než framework.

### Autentifikácia

**OIDC (Authorization Code + PKCE)** voči univerzitnému IdP, pričom prihlásenie rieši backend ako **BFF** (backend-for-frontend):
- tokeny nikdy neopustia server, prehliadač dostane len `HttpOnly`, `Secure`, `SameSite=Lax` cookie s ID session uloženou v Redis,
- CSRF ochrana cez token pre zápisové požiadavky,
- krátka platnosť session s posuvným predĺžením, odhlásenie aj na strane IdP (single logout).

Ak univerzitné IdP hovorí len SAML (Shibboleth, prípadne federácia), nasadí sa **Keycloak ako broker**: aplikácia hovorí OIDC s Keycloakom, ten hovorí SAML s IdP. Aplikácia tak nemusí obsahovať dva protokoly. Konkrétne IdP, atribúty a spôsob identifikácie osoby treba potvrdiť s IT centrom TUKE.

**Autorizácia** ostáva v aplikácii (`UserRole`, kontrola na úrovni riadkov: pedagóg vidí len svoje termíny, referent len svoju fakultu). IdP potvrdzuje identitu, ale oprávnenia riadi AIS, aby sa dali auditovať.

## 3. Docker Compose

Súbor je hore: `docker-compose.yml`. Spustenie:

```bash
docker compose up --build                 # celý stack
docker compose --profile sso up --build   # + lokálny Keycloak namiesto univerzitného IdP
docker compose down -v                    # úplný reset dát
```

Poradie štartu zabezpečujú `healthcheck` a `depends_on`:

```
postgres (healthy) → migrate (dokončené) → seed (dokončené) → backend (healthy) → frontend
redis (healthy) ───────────────────────────────────────────↗
```

Endpointy `/health/*` (musí ich implementovať backend):

| Endpoint | Overuje | Použitie |
|---|---|---|
| `/health/live` | Proces odpovedá | Restart kontajnera |
| `/health/ready` | DB (`SELECT 1`), Redis (`PING`), aplikované migrácie | Compose healthcheck, load balancer (pri zlyhaní sa inštancia vyradí z prevádzky) |

Do `/health/ready` nepatrí CRZP ani e-mail. Výpadok externej služby nesmie vyradiť celý systém, ošetruje ho fronta s opakovaním.

Poznámky k súboru:
- **Seed** je idempotentný (upsert), takže ho možno spúšťať opakovane. Naplní fakultu, programy, predmety, ponuky, rozvrhové jednotky a testovacích používateľov.
- Hodnoty s `dev` v názve sú len na lokálny vývoj. Na staging a produkciu idú tajomstvá zo správcu tajomstiev, nie z `.env`.
- **Produkcia** je len naznačená: 2 VM (alebo Kubernetes, ak ho univerzita už prevádzkuje) za reverse proxy, **spravovaný PostgreSQL s PITR zálohami** (odporúčaný cieľ RPO ≤ 5 min, RTO ≤ 1 h), oddelené Redis inštancie. Kubernetes by som nezavádzal len kvôli tomuto systému.
- Adresár `./infra/keycloak` s exportom realmu (klient `ais-web`, testovací používatelia a role) treba ešte vytvoriť. Bez neho profil `sso` nenaštartuje.

## 4. Riziká a čo treba potvrdiť

1. **IdP a atribúty** (OIDC vs SAML, jednoznačný identifikátor osoby): blokuje začiatok modulu `identity`.
2. **Reálne objemy** (počet súbežných používateľov v špičke): rozhodnie o veľkosti nasadenia a o čakárni.
3. **Kde to pobeží** (vlastný dátový priestor TUKE, cloud): ovplyvní zálohovanie, monitoring a GDPR.
4. **Znalosti tímu** (TypeScript vs Java): rozhoduje o finálnej voľbe backendu.
5. **Rozhranie CRZP**: ostáva otvorená otázka č. 5 z analýzy, izolovaná v module `integration`.

# Projektový plán, tím a rozpočet AIS TUKE

## Zhrnutie pre vedenie

| Ukazovateľ | Hodnota |
|---|---|
| Dĺžka projektu | 6 mesiacov (4 fázy, 4 rozhodovacie brány) |
| Pracnosť | **988 človekodní (MD)**, priemerne ~8 FTE, vrchol ~9 FTE |
| Celkový rozpočet vrátane 15 % rezervy | **579 819 € bez DPH** (713 177 € s 23 % DPH) |
| Z toho personálne náklady | 478 990 € (83 % rozpočtu) |

Sadzby aj ceny služieb sú **moje orientačné odhady** z bežných podmienok slovenského trhu. Pred schválením ich treba overiť 2 až 3 ponukami dodávateľov alebo interným ekonomickým oddelením.

## 1. Zloženie tímu a pracnosť

Pri výpočte platí, že 1 FTE = 125 MD za 6 mesiacov (po odpočítaní sviatkov). Dovolenky rieši dodávateľ zastupovaním.

| Rola | Počet osôb | M1 | M2–M3 | M4–M5 | M6 | **Spolu MD** | Priem. FTE |
|---|---|---|---|---|---|---|---|
| Project Manager / Delivery Lead | 1 | 10 | 20 | 20 | 15 | **65** | 0,52 |
| Solution Architect | 1 | 20 | 20 | 15 | 5 | **60** | 0,48 |
| Senior Backend Developer | 2 | 30 | 80 | 80 | 40 | **230** | 1,84 |
| Medior Backend Developer | 2 | 0 | 84 | 84 | 40 | **208** | 1,66 |
| Senior Frontend Developer | 1 | 10 | 42 | 42 | 20 | **114** | 0,91 |
| Medior Frontend Developer | 1 | 0 | 42 | 42 | 20 | **104** | 0,83 |
| QA Engineer | 1 | 5 | 30 | 42 | 20 | **97** | 0,78 |
| UI/UX Designer | 1 | 15 | 25 | 12 | 3 | **55** | 0,44 |
| DevOps Engineer | 1 | 10 | 15 | 15 | 15 | **55** | 0,44 |
| **Spolu** | **11** | **100** | **358** | **352** | **178** | **988** | **7,9** |

Priemerné FTE vychádza na 4,8 v M1, 8,5 v M2–M3, 8,4 v M4–M5 a 8,9 v M6.

**Mimo rozpočtu, ale nutné zo strany TUKE (vlastná kapacita):**
- Product Owner zo študijného oddelenia (~0,5 FTE),
- 2 až 3 doménoví experti (referent, garant, vedúci katedry) po 1 až 2 dni týždenne,
- IT centrum (IdP, sieť, DNS, certifikáty).

Bez dostupného Product Ownera sa 6-mesačný termín reálne neudrží.

## 2. Harmonogram a míľniky

Kalendár je ilustračný, predpokladá štart v novembri 2026. Skutočný štart treba zladiť s akademickým kalendárom.

```mermaid
gantt
    dateFormat YYYY-MM-DD
    axisFormat %m/%Y
    section Fázy
    M1 Analýza a prototyp           :m1, 2026-11-02, 2026-11-30
    M2 MVP (základ)                 :m2, 2026-12-01, 2026-12-31
    M3 MVP (zápis, rozvrh)          :m3, 2027-01-01, 2027-01-31
    M4 Skúšky, VŠP                  :m4, 2027-02-01, 2027-02-28
    M5 Záverečné práce, integrácie  :m5, 2027-03-01, 2027-03-31
    M6 Pilot, testy, roll-out       :m6, 2027-04-01, 2027-04-30
    section Brány
    G1 Architektúra                 :milestone, 2026-11-30, 0d
    G2 MVP                          :milestone, 2027-01-31, 0d
    G3 Feature-complete             :milestone, 2027-03-31, 0d
    G4 Go/No-Go                     :milestone, 2027-04-30, 0d
```

| Fáza | Obsah | Výstup a rozhodovacia brána |
|---|---|---|
| **M1: Analýza a prototyp** | Spresnenie požiadaviek, backlog, potvrdenie IdP a pravidiel (ECTS, VŠP, kolízie), architektonický prototyp (prihlásenie plus jeden vertikálny rez), CI/CD a staging, UX prototypy | **G1:** schválená architektúra (ADR), potvrdené IdP, MVP backlog |
| **M2–M3: MVP** | Autentifikácia (OIDC), RBAC, správa študentov, fakúlt, programov a predmetov, študijné plány, zápisový list a rozvrh, audit | **G2:** MVP na stagingu, demo pre referentov, základná záťažová skúška |
| **M4–M5: Rozšírenie** | Skúšková agenda (termíny, prihlasovanie, hodnotenie, VŠP), záverečné práce (témy, posudky, obhajoby), integrácia CRZP, notifikácie, exporty | **G3:** funkčne kompletný systém, UAT s FEI, zmrazenie funkcií |
| **M6: Pilot a roll-out** | Pilot na FEI, záťažové a bezpečnostné testy, oprava chýb, školenia, migrácia dát, produkčné nasadenie | **G4:** Go/No-Go, produkčný roll-out |

**Doplnil som jednu vec, ktorá v zadaní chýba.** Zápis na predmety a rozvrh nie sú v M2–M3 pomenované, ale skúšky od nich závisia (vstupná podmienka procesu 2), preto ich navrhujem zaradiť na koniec MVP. Je to najrizikovejšia časť plánu, lebo obsahuje kapacity, kolízie a súbežnosť.

## 3. Finančný rozpočet (EUR, bez DPH)

### 3.1 Personálne náklady

Sadzby sú dodávateľské B2B cenníkové sadzby za človekodeň. Interný alebo hybridný tím by bol zvyčajne o tretinu až polovicu lacnejší. Každých ±10 % v sadzbách znamená ≈ ±48 000 €.

| Rola | MD | Sadzba €/MD | Náklad € |
|---|---|---|---|
| Project Manager / Delivery Lead | 65 | 480 | 31 200 |
| Solution Architect | 60 | 620 | 37 200 |
| Senior Backend Developer | 230 | 560 | 128 800 |
| Medior Backend Developer | 208 | 420 | 87 360 |
| Senior Frontend Developer | 114 | 530 | 60 420 |
| Medior Frontend Developer | 104 | 400 | 41 600 |
| QA Engineer | 97 | 380 | 36 860 |
| UI/UX Designer | 55 | 450 | 24 750 |
| DevOps Engineer | 55 | 560 | 30 800 |
| **Spolu** | **988** | **Ø 485** | **478 990** |

Rozloženie personálnych nákladov v čase (podklad pre platobné míľniky):

| Fáza | Náklad € | Podiel |
|---|---|---|
| M1 | 53 550 | 11 % |
| M2–M3 | 172 190 | 36 % |
| M4–M5 | 167 800 | 35 % |
| M6 | 85 450 | 18 % |

### 3.2 Infraštruktúra, licencie a externé služby (6 mesiacov)

| Položka | Predpoklad | Náklad € |
|---|---|---|
| Dev a staging prostredie | cloud v EÚ, ~600 €/mes. | 3 600 |
| Produkčné prostredie (pilot) | HA PostgreSQL, 2 až 3 aplikačné VM, Redis, zálohy, 2 mesiace | 2 800 |
| Prostredie pre záťažový test | dočasne dimenzované ako produkcia | 1 500 |
| CI/CD platforma a runnery | ~12 používateľov (napr. GitLab Premium alebo GitHub Team) | 2 500 |
| Monitoring a logovanie | Grafana, Loki, Sentry | 1 500 |
| Projektové a dizajnové nástroje | Jira, Confluence, Figma | 1 500 |
| Bezpečnostné nástroje | SAST, scan závislostí a obrazov | 1 200 |
| Domény, TLS, e-mailová brána | | 600 |
| **Medzisúčet: infraštruktúra a licencie** | | **15 200** |
| Externý penetračný test | webová aplikácia, jeden cyklus plus retest | 6 000 |
| Externý audit prístupnosti (WCAG 2.2 AA) | | 2 500 |
| Školiace materiály | príručky, videá, podklady k workshopom | 1 500 |
| **Medzisúčet: externé služby** | | **10 000** |

Ak by systém bežal vo vlastnom dátovom centre TUKE, riadky s cloudom (7 900 €) nahradia interné náklady na hardvér a prevádzku.

### 3.3 Súhrn

| Položka | € |
|---|---|
| Personálne náklady | 478 990 |
| Infraštruktúra a licencie | 15 200 |
| Externé služby | 10 000 |
| **Medzisúčet** | **504 190** |
| Rezerva na nepredvídané riziká (15 %) | 75 629 |
| **Celkový rozpočet bez DPH** | **579 819** |
| DPH 23 % | 133 358 |
| **Celkový rozpočet s DPH** | **713 177** |

Univerzita zvyčajne nemá nárok na odpočet DPH pri nepodnikateľských činnostiach, preto je relevantná suma s DPH. Overte to s ekonomickým oddelením.

## 4. Čo rozpočet nezahŕňa

| Položka | Poznámka |
|---|---|
| **Migrácia dát z existujúceho systému** | Najväčšia skrytá položka. Bez znalosti zdrojového systému ju neviem presne odhadnúť, orientačne 50 až 100 MD (~ 25 000 až 50 000 €). |
| Roll-out na ďalšie fakulty | Rozpočet pokrýva pilot na FEI a produkčný základ. |
| Prevádzka a rozvoj po nasadení | Orientačne 15 až 20 % z rozvojových nákladov ročne plus hosting, spolu ≈ 95 000 až 120 000 € za rok. |
| Vlastná kapacita TUKE | Product Owner, doménoví experti, IT centrum (pozri kap. 1). |

## 5. Hlavné riziká

| Riziko | Dopad | Reakcia |
|---|---|---|
| Nepotvrdené IdP (OIDC vs SAML) | Blokuje autentifikáciu v M2 | Potvrdiť s IT centrom v prvých 2 týždňoch M1 |
| Nedostupnosť Product Ownera a expertov | Oneskorenie, chybné požiadavky | Zmluvne zaručená kapacita, týždenný refinement |
| Nejasné predpisy (limity ECTS, VŠP, FX) | Prepracovanie logiky | Hodnoty ako konfigurácia, potvrdenie do G1 |
| Neznáme rozhranie CRZP | Posun M5 | Izolovaný modul, ručné nahrávanie ako záložné riešenie |
| Rozsah je na 6 mesiacov ambiciózny | Preťaženie tímu, kvalita | Priorizácia MoSCoW, rezerva 15 %, pri G2 a G3 vedome orezať rozsah |
| Pevný akademický kalendár | Nemožno posunúť zápis alebo skúšky | Release freeze pred zápismi a skúškami, feature flagy |

Ak chceš, spracujem rozpočet a harmonogram aj ako **Excel s vzorcami** (aby vedenie mohlo meniť sadzby a alokácie), prípadne ako prezentáciu pre vedenie.


# AIS TUKE: odhad tímu, času a nákladov (orientačný, Rough Order of Magnitude)

Dôležité upozornenie na úvod: toto je **orientačný odhad** (rozsah ±50 %, bežný pre fázu po doménovej analýze), nie záväzná cenová ponuka. Presný rozpočet vyžaduje tendrový/obstarávací proces, spresnenie nefunkčných požiadaviek (počet používateľov, SLA, bezpečnostné audity pri verejnej VŠ) a rozhodnutie o otvorených otázkach z predchádzajúcich dokumentov (doktorandské štúdium, poplatky, štátne skúšky, presná integrácia s CRZP).

Odhad vychádza zo scope, ktorý sme doteraz spracovali: doménový model + 3 hlavné procesy (zápis a rozvrh, skúšková agenda a hodnotenie, záverečné práce). Nezahŕňa napríklad poplatky/štipendiá, mobility, doktorandskú agendu ani štátne skúšky — tie by scope aj rozpočet zväčšili.

---

## 1. Predpoklady odhadu

| Predpoklad | Hodnota |
|---|---|
| Metodika dodávky | Agile/Scrum, sprinty 2 týždne |
| Cieľ | Produkčne nasaditeľné MVP pre 3 hlavné procesy, nie celý AIS |
| Technológia | Moderná webová appka + relačná DB (napr. backend Java/Spring alebo .NET/Node, frontend React/Angular, PostgreSQL) — konkrétny stack ešte nebol zvolený |
| Rozsah používateľov | Rádovo tisíce študentov a stovky pedagógov na fakultu (typické pre fakultu TUKE) — treba potvrdiť |
| Infraštruktúra | Predpoklad, že hosting/infraštruktúru (servery, DB cluster) zabezpečuje univerzita alebo je súčasťou samostatnej položky |
| Legacy dáta | Odhad **nezahŕňa** migráciu dát z existujúceho AIS — to je samostatný, často podceňovaný blok práce |

---

## 2. Odporúčané zloženie tímu

| Rola | FTE (obdobie plného výkonu) | Hlavná náplň |
|---|---|---|
| Project Manager / Scrum Master | 1,0 | Riadenie, komunikácia so zadávateľom (študijné oddelenia, fakulty) |
| Business/Systems Analyst | 1,0 (znižuje sa po analytickej fáze na 0,3–0,5) | Use cases, akceptačné kritériá, komunikácia s doménovými expertmi TUKE |
| Solution/Enterprise Architekt | 0,5 | Architektúra, integrácie (CRZP, SSO), neskôr tech. dohľad |
| Backend vývojári | 3–4 | API, doménová logika, integrácie, transakčné pravidlá (kapacity, kolízie) |
| Frontend vývojári | 2–3 | Web UI pre 3 role (študent, pedagóg, referent) |
| DB/Dátový špecialista | 0,5–1,0 | Dátový model, výkon, migrácie, indexy |
| QA/Test inžinier | 1,5–2 | Testovacie scenáre k use cases, automatizované testy, UAT koordinácia |
| DevOps/Platform inžinier | 0,5–1,0 | CI/CD, prostredia, bezpečnosť, monitoring |
| UX/UI dizajnér | 0,5–1,0 | Najmä v prvej tretine projektu (zápis, rozvrh sú UX-náročné) |
| Doménový expert TUKE (súčinnosť) | 0,2–0,3 (na strane zadávateľa) | Overovanie pravidiel (Študijný poriadok), UAT, rozhodovanie o otvorených otázkach |

**Jadro tímu v peaku:** cca 10–13 ľudí. Nie všetci naraz od začiatku — nábeh tímu je postupný (pozri fázy nižšie).

---

## 3. Fázy a harmonogram

| Fáza | Trvanie | Obsah | Kľúčový výstup |
|---|---|---|---|
| **1. Doménová a procesná analýza** | 4–6 týždňov | *(z veľkej časti hotové — doménový model a use cases, ktoré sme pripravili)* + doplnenie otvorených otázok, nefunkčné požiadavky, voľba tech. stacku | Schválený dátový model, use cases, architektonické rozhodnutia (ADR) |
| **2. UX/UI návrh a architektúra** | 3–4 týždne (prekrýva sa s fázou 1 a 3) | Wireframy pre kľúčové obrazovky (zápis, rozvrh, skúšky, práce), API kontrakt (OpenAPI), CI/CD príprava | Klikateľný prototyp, API špecifikácia |
| **3. Implementácia MVP — jadro** | 4–5 mesiacov | Proces 1 (zápis a rozvrh) a proces 2 (skúšky, hodnotenie, VŠP) ako prvé — sú prerekvizitou pre akademický rok | Funkčný systém pre zápis a skúšky |
| **4. Implementácia — záverečné práce** | 1,5–2 mesiace | Proces 3 vrátane integrácie s CRZP (táto integrácia má rizikovú prirážku, pozri nižšie) | Funkčná agenda záverečných prác |
| **5. Integrácie a nefunkčné požiadavky** | priebežne, zhustené na konci (3–4 týždne) | SSO/LDAP, notifikácie, audit log, výkonové testy pre zápisové špičky | Integrované a zaťažovo otestované prostredie |
| **6. UAT, pilotná prevádzka, hardening** | 1–1,5 mesiaca | Testovanie s referentmi a pedagógmi jednej fakulty, oprava nálezov | Systém pripravený na ostrý štart |
| **7. Nasadenie a stabilizácia** | priebežne 1–2 mesiace po štarte | Ostrý štart (ideálne mimo zápisovej špičky), hypercare podpora | Produkčná prevádzka |

**Celkový odhadovaný čas do prvého produkčného nasadenia (3 hlavné procesy):**

> **cca 9–13 mesiacov** od potvrdenia scope a zloženia tímu po ostré nasadenie.

Tento rozsah je širší hlavne kvôli dvom rizikovým faktorom: integrácii s CRZP (externý systém, ktorý tím nemá pod kontrolou) a prirodzenej väzbe nasadenia na akademický kalendár — ideálne je ísť do ostrej prevádzky pred začiatkom zápisu na nový akademický rok, nie uprostred semestra.

---

## 4. Orientačný rozsah úsilia a nákladov

Nižšie je odhad v **person-days (PD)**, ktorý je nezávislý od konkrétnej hodinovej sadzby, plus príklad prepočtu na náklady pri dvoch typických sadzbových úrovniach (interný IT tím univerzity/verejná zákazka vs. komerčný dodávateľ). Sadzby sú ilustračné — reálne sa líšia podľa toho, či ide o internú realizáciu, verejné obstarávanie alebo komerčnú firmu.

| Blok práce | Odhad (person-days) |
|---|---|
| Analýza, architektúra, UX | 90–120 PD |
| Proces 1 — zápis a rozvrh (najzložitejší na transakčnú logiku) | 180–240 PD |
| Proces 2 — skúšky, hodnotenie, VŠP | 140–180 PD |
| Proces 3 — záverečné práce + CRZP integrácia | 110–150 PD |
| Spoločné komponenty (autentifikácia, RBAC, notifikácie, audit log) | 70–90 PD |
| QA, testovanie, UAT | 120–160 PD |
| DevOps, infraštruktúra, bezpečnosť | 50–70 PD |
| PM/koordinácia (celé obdobie) | 90–120 PD |
| **Spolu** | **≈ 850–1 130 PD** |

| Sadzbová úroveň (ilustračná) | Odhadovaný rozpočet |
|---|---|
| Nižšia sadzba (napr. 250–350 €/PD — typické pre vývoj vo verejnom sektore/SR) | cca **215 000 – 395 000 €** |
| Vyššia sadzba (napr. 400–600 €/PD — komerčný softvérový dodávateľ) | cca **340 000 – 680 000 €** |

K tomu je potrebné pripočítať položky, ktoré v odhade PD nie sú: licencie, infraštruktúra/hosting, migrácia dát zo starého AIS, prípadný penetračný test a bezpečnostný audit (pri systéme spracúvajúcom osobné údaje a známky je to pri verejnej inštitúcii bežná a odporúčaná položka), a réžiu obstarávacieho procesu.

---

## 5. Čo najviac ovplyvní finálne číslo

| Faktor | Vplyv |
|---|---|
| Migrácia dát z existujúceho AIS | Môže pridať 15–25 % k rozpočtu, ak sa ukáže ako nutná |
| Presná forma integrácie s CRZP | API vs. manuálne nahrávanie mení prácu na procese 3 až o desiatky PD |
| Počet súčasne podporovaných fakúlt/programov pri štarte | Pilot na jednej fakulte vs. celá univerzita naraz výrazne mení testovaciu a rollout záťaž |
| Rozsah nefunkčných požiadaviek (výkon pri zápisových špičkách, dostupnosť) | Vysoká záťaž pri otváraní zápisu je známy rizikový bod podobných systémov, treba naň dimenzovať architektúru aj testovanie |
| Forma obstarávania (interný tím vs. verejné obstarávanie na komerčného dodávateľa) | Mení nielen cenu, ale aj dĺžku predprípravnej fázy (súťažné podklady, schvaľovanie) |

---

## 6. Odporúčaný ďalší krok

Na spresnenie odhadu na úroveň ±20–30 % by som odporučil:

1. **Estimation workshop** s tímom (ak už existuje) nad konkrétnymi user stories odvodenými z use cases, ktoré sme definovali — ideálne formou plánovacieho pokeru.
2. Rozhodnutie o **technologickom stacku**, keďže ovplyvňuje produktivitu tímu aj dostupnosť ľudí na trhu.
3. Vyjasnenie **otvorených otázok** zo scope (najmä CRZP integrácia a migrácia dát), lebo práve tie dnes najviac rozširujú rozsah odhadu.

Ak chcete, viem v ďalšom kroku pripravit **rozpis na jednotlivé sprinty (roadmapu)** pre prvých 3–4 mesiace, alebo **šablónu pre estimation workshop** s rozpadom use cases na menšie user stories s bodovaním.