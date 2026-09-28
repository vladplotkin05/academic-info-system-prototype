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

Ak chcete, v ďalšom kroku pripravím DDL skripty pre PostgreSQL, alebo rozpracujem rozvrhový modul a algoritmus kontroly kolízií. Model môžem tiež uložiť ako Markdown súbor.