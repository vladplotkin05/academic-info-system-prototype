---
app-url: https://plotkin-ais.student.kpi.fei.tuke.sk
---



# AIS TUKE 2.0 — Akademický informačný systém

Plnohodnotný modulárny Akademický informačný systém pre Technickú univerzitu v Košiciach (TUKE) postavený na **Java 21 / Spring Boot 3 / PostgreSQL 16** a samostatnom SPA frontende **React 18 / TypeScript / Tailwind CSS (Vite)**.

## Cieľ a hlavné možnosti projektu

Projekt demonštruje, ako možno bežné študijné procesy univerzity spojiť do jedného webového portálu. Používateľ sa prihlási podľa svojej roly a pracuje iba s funkciami, ktoré sú pre danú rolu určené.

- **Študenti:** prezeranie katalógu a zápis predmetov, práca so zápisovým listom, rozvrhom a skúškovými termínmi, prehľad známok a odovzdávanie zadaní.
- **Vyučujúci:** správa skúškových termínov, zadávanie hodnotení a evidencia tém a hodnotenia záverečných prác.
- **Študijné oddelenie a administrátori:** spracovanie zápisových listov a žiadostí, správa organizačnej štruktúry a kontrola auditných záznamov.
- **Študentský portál:** informácie o ubytovaní, oznamy, ankety, notifikácie a elektronická schránka s finančnými záznamami.

Rozhranie komunikuje s REST API, ktoré vykonáva doménové operácie a ukladá údaje do PostgreSQL. Prihlásenie používa JWT a oprávnenia sa kontrolujú na backendových endpointoch. Dáta na lokálny vývoj a ukážky vytvára inicializácia databázy; evidenciu záverečných prác a originality preto treba chápať ako funkcionalitu projektu, nie ako potvrdené napojenie na externý systém CRZP.

---

## Štruktúra projektu

Projekt je rozdelený do čistej viacvrstvovej štruktúry v koreni repozitára (žiadne miešanie všetkého v jednej zložke):

```text
ais-tuke-backend/
├── backend/                  # Spring Boot 3 REST API, Flyway migrácie, doménové moduly
│   ├── src/main/java/sk/tuke/ais/
│   │   ├── api/              # REST kontroléry pre predmety, zápisy, skúšky, známky, zadania
│   │   ├── domain/           # Doménové entity a číselníky (Student, StudentRole, Course, Exam, Grade...)
│   │   ├── modules/          # Nové doménové moduly podľa špecifikácie AIS TUKE:
│   │   │   ├── audit/        # AuditLog (sledovanie všetkých kritických operácií a dôvodov)
│   │   │   ├── organization/ # University, Faculty, Department, StudyProgram, RBAC používatelia
│   │   │   ├── study/        # EnrollmentSheet (zápisové listy) a automatický výpočet VŠP
│   │   │   └── theses/       # ThesisTopic, Thesis, CRZP antiplagiát, posudky a obhajoby
│   │   ├── repository/       # Spring Data JPA repozitáre (vrátane PESSIMISTIC_WRITE zámkov)
│   │   ├── service/          # Biznis logika, PDF export (OpenPDF), iCalendar (.ics) export
│   │   └── health/           # Liveness & Readiness probe (/health/ready)
│   └── src/main/resources/db/migration/ # Flyway SQL migrácie V1 až V13
├── frontend/                 # Samostatná SPA aplikácia (React 18 + TypeScript + Tailwind + Vite)
│   ├── src/
│   │   ├── api/              # Typovaný HTTP klient
│   │   ├── components/       # Moduly: ThesesModule, EnrollmentSheetsModule, OrganizationAuditModule
│   │   ├── types/            # TypeScript kontrakty pre AIS doménu
│   │   └── App.tsx           # Hlavný portál s prepínaním rolí (STUDENT, TEACHER, REGISTRAR, ADMIN)
│   ├── Dockerfile            # Multi-stage build (Node 20 -> Nginx)
│   └── nginx.conf            # Reverse proxy pre /api a /health na backend
├── docs/
│   └── requirements.md       # Kompletná doménová analýza, procesy UC-1 až UC-3, architektúra a rozpočet
├── infra/
│   └── nginx-gateway.conf    # Infraštruktúrna konfigurácia pre reverse-proxy
└── compose.yaml              # Orchestrácia celého stacku pre Coolify / Docker Compose (PostgreSQL + Backend + Frontend)
```

---

## Rýchly štart (Docker Compose z koreňa projektu)

Set a private random signing key first.

PowerShell:

```powershell
$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

macOS / Linux:

```bash
export JWT_SECRET="$(openssl rand -base64 32)"
```

Then start the stack:

```bash
docker compose up --build
```

For deployment, configure `JWT_SECRET` as a private environment variable. Do not use a public example value or commit the secret to the repository.

Po spustení:
- **Frontend UI (React SPA):** `http://localhost:3000`
- **Backend API:** `http://localhost:8080/api/...`
- **Readiness probe:** `http://localhost:8080/health/ready`
- **PostgreSQL 16:** `localhost:5432` (`db: ais_tuke`, `user: ais_user`, `password: ais_password`)

---

## Demo účty a roly (RBAC)

Na prihlasovacej obrazovke môžete použiť rýchle tlačidlá pre všetky 4 roly:

| Rola | Prihlasovacie meno | Heslo | Oprávnenia v systéme |
|---|---|---|---|
| **STUDENT** (Jana) | `AIS2026001` | `heslo123` | Zápis predmetov, Zápisový list, VŠP, Rozvrh (.ics), Skúšky, Výpis známok (PDF), Prihlásenie a odovzdanie záverečnej práce do CRZP |
| **STUDENT** (Peter) | `AIS2026002` | `heslo123` | Študent 3. ročníka s odoslaným zápisovým listom a prácou pripravenou na obhajobu |
| **TEACHER** (Pedagóg) | `TEACHER` | `teacher123` | Vypisovanie skúškových termínov, zápis hodnotení, vypisovanie tém záverečných prác, vkladanie posudkov (školiteľ/oponent), hodnotenie obhajob |
| **REGISTRAR** (Referent) | `REGISTRAR` | `referent123` | Schvaľovanie, vracanie a odomykanie zápisových listov študentov (`SCHVALENY` / `VRATENY` / `OTVORENY_REFERENTOM`), správa študijných programov, AuditLog |
| **ADMIN** | `ADMIN` | `admin123` | Plný prístup ku všetkým modulom, organizačnej štruktúre (fakulty, katedry, programy), predmetom a bezpečnostnému AuditLogu |

---

## Lokálny vývoj (bez Dockeru pre Frontend)

1. Spustite databázu a backend:
   ```bash
   docker compose up db backend
   ```
2. Spustite vývojový server frontendu:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Aplikácia pobeží na `http://localhost:5173` s automatickým proxy na backend (`:8080`).
