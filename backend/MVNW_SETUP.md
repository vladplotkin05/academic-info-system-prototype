# Dôležité: vygenerovanie Maven Wrapper

Tento archív bol vytvorený v obmedzenom prostredí bez prístupu na Maven Central,
preto neobsahuje binárny súbor `.mvn/wrapper/maven-wrapper.jar` (ktorý Dockerfile
aj zvyk `./mvnw` vyžadujú). Je to jediný chýbajúci kúsok — doplní sa jedným príkazom.

Po rozbalení archívu spustite vo vnútri `backend/` (vyžaduje sa lokálne nainštalovaný
Maven, len na tento jednorazový krok):

```bash
cd backend
mvn -N wrapper:wrapper -Dmaven=3.9.9
```

Tým sa vygenerujú `mvnw`, `mvnw.cmd` a `.mvn/wrapper/maven-wrapper.jar` presne podľa
`pom.xml`. Po tomto kroku si môžete tento súbor (`MVNW_SETUP.md`) pokojne zmazať a
spustiť `docker compose up --build` podľa `README.md`.

Alternatíva bez tohto kroku: v `Dockerfile` nahraďte `COPY mvnw .` / `COPY .mvn .mvn`
a `./mvnw ...` príkazy za `FROM maven:3.9.9-eclipse-temurin-21 AS build` a `mvn ...` —
to si vyžaduje len Maven image v build fáze, žiadny wrapper.
