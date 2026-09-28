# Dokument s požiadavkami (Špecifikácia): Akademický informačný systém pre TUKE (AIS)

## 1. Pojmy a ich vzťahy (Doménový model)

V rámci systému AIS definujeme nasledujúce kľúčové entity:

* **Študent (Student)**: Používateľ, ktorý študuje na univerzite, zapisuje si predmety a zúčastňuje sa skúšok.
* **Učiteľ (Teacher)**: Používateľ, ktorý vyučuje predmety, vypisuje termíny skúšok a hodnotí študentov.
* **Predmet (Subject)**: Vyučovací predmet s určeným počtom kreditov (ECTS), ktorý je súčasťou študijného plánu.
* **Zápis (Enrollment)**: Spojovacia entita, ktorá zaznamenáva, že konkrétny študent študuje konkrétny predmet.
* **Skúška (Exam)**: Konkrétny dátum a čas konania skúšky z predmetu, pričom má obmedzenú kapacitu miest.
* **Hodnotenie (Grade)**: Výsledok študenta zo skúšky alebo za absolvovanie predmetu.

### Diagram tried (Mermaid)

```mermaid
classDiagram
    class Student {
        +String studentId
        +String fullName
        +String email
        +enrollInSubject(Subject subject)
        +registerForExam(Exam exam)
    }
    
    class Teacher {
        +String teacherId
        +String fullName
        +String department
        +createExam(Subject subject, Date date, int capacity)
        +assignGrade(Student student, Exam exam, String gradeValue)
    }
    
    class Subject {
        +String subjectCode
        +String title
        +int credits
        +String description
    }
    
    class Enrollment {
        +Date enrollmentDate
        +String status
    }
    
    class Exam {
        +Date dateTime
        +String room
        +int maxCapacity
        +int currentRegistered
    }
    
    class Grade {
        +String value
        +Date dateAssigned
    }

    Student "1" -- "*" Enrollment : has
    Enrollment "*" -- "1" Subject : for
    Teacher "1" -- "*" Subject : teaches
    Subject "1" -- "*" Exam : includes
    Student "1" -- "*" Exam : registers
    Student "1" -- "*" Grade : receives
    Exam "1" -- "*" Grade : results in
```


## 2. Procesy a kľúčové scenáre

**Proces zápisu na predmety:**
1. Študent sa prihlási do systému AIS.
2. Prejde do sekcie „Zápis predmetov“.
3. Vyberie si predmety z dostupného študijného plánu na nasledujúci semester.
4. Systém overí dostupnosť kapacít a splnenie prerekvizít.
5. Pri úspešnom overení sa vytvorí záznam Enrollment a predmet sa pridá do rozvrhu študenta.

**Proces prihlasovania na skúšky:**
1. Učiteľ vytvorí entitu Exam pre svoj predmet, pričom určí dátum, miestnosť a maximálnu kapacitu.
2. Študent zapísaný na daný predmet vidí dostupné termíny vo svojom profile.
3. Študent si vyberie termín a klikne na „Prihlásiť sa“.
4. Systém zvýši počítadlo currentRegistered. Ak je currentRegistered < maxCapacity, prihlásenie je potvrdené.

**Proces hodnotenia (zadávanie známok):**
1. Po skončení skúšky učiteľ otvorí hárok pre konkrétny Exam.
2. Systém zobrazí zoznam všetkých študentov prihlásených na daný termín.
3. Učiteľ zadá hodnotenia (A, B, C, D, E, FX).
4. Systém vytvorí entity Grade, priradí ich študentom a aktualizuje ich akademické výsledky (počet získaných kreditov).

## 3. Plán vývoja a odhad

Projekt predstavuje individuálne zadanie, ktoré má byť vytvorené výlučne s použitím generatívnej AI v paradigme „Dialógom riadený vývoj softvéru“.

* **Zloženie tímu:** 1 vývojár (študent) + virtuálny asistent na báze LLM.
* **Technologický stack:** Java (Spring Boot) pre backend, relačná databáza (napr. PostgreSQL) pre štruktúrované úložisko údajov, HTML/CSS/JavaScript pre webové používateľské rozhranie.
* **Časový rámec (12 týždňov semestra):**
  * Týždne 1-3: Návrh požiadaviek, doménového modelu a nastavenie architektúry (Spring Boot).
  * Týždne 4-6: Vývoj základnej funkcionality REST API (správa používateľov, predmetov a zápisov).
  * Týždne 7-9: Vývoj logiky skúšok, hodnotenia a webového rozhrania.
  * Týždne 10-12: Integrácia, testovanie pomocou AI, ladenie a príprava na finálnu prezentáciu.
* **Odhadovaná cena (pre komerčný projekt):** V reálnych podmienkach by vývoj podobného modulu tímom 3-4 ľudí (Backend, Frontend, QA, PM) za 12 týždňov stál približne 30 000 € – 45 000 € (v závislosti od hodinových sadzieb). V rámci vzdelávacieho procesu je cena ekvivalentná 12 týždňom investovaného času študenta (približne 100-150 hodín práce).