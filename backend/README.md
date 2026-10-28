# AIS TUKE — backend

Spring Boot 3 / Java 21 / PostgreSQL backend pre Akademický informačný systém TUKE.

## Rýchly štart (Docker Compose)

```bash
cd backend
docker compose up --build
```

Po spustení:
- Aplikácia beží na `http://localhost:8080`
- Readiness endpoint: `http://localhost:8080/health/ready`
- PostgreSQL beží na `localhost:5432` (db: `ais_tuke`, user: `ais_user`, heslo: `ais_password`)

Pri prvom spustení Flyway automaticky vytvorí schému (`V1__init_schema.sql`),
naplní produkčné číselníky (`V2__seed_roles.sql`) a — vďaka profilu `local`
nastavenému v `docker-compose.yml` — aj vývojové testovacie dáta
(`db/seed/V900__dev_test_data.sql`).

## Premenné prostredia

| Premenná | Popis | Default |
|---|---|---|
| `DB_HOST` | Hostiteľ PostgreSQL | `localhost` |
| `DB_PORT` | Port PostgreSQL | `5432` |
| `DB_NAME` | Názov databázy | `ais_tuke` |
| `DB_USERNAME` | Používateľ DB | `ais_user` |
| `DB_PASSWORD` | Heslo DB | `ais_password` |
| `SERVER_PORT` | Port aplikácie | `8080` |
| `LOG_LEVEL` | Úroveň logovania | `INFO` |

V produkcii musí `DB_PASSWORD` prichádzať zo Secret manažmentu (napr. Kubernetes Secret),
nikdy nie z verziovaného `.env` súboru.

## Lokálny vývoj bez Dockeru

Vyžaduje lokálne bežiaci PostgreSQL (napr. `docker compose up db`), potom:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

## Štruktúra migrácií

- `src/main/resources/db/migration/` — Flyway migrácie aplikované vo **všetkých** prostrediach
  vrátane produkcie (schéma + nutné číselníky).
- `src/main/resources/db/seed/` — doplnkové migrácie s fiktívnymi testovacími dátami,
  aplikujú sa **len** pri profile `local`/`test` (pozri `application-local.yml`).
  Nikdy nepoužívať v produkcii.
