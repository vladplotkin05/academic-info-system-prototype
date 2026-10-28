# --- Build stage ---
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /workspace

# Копируем только pom.xml (убрали копирование mvnw и .mvn)
COPY pom.xml .

# Загружаем зависимости
RUN mvn dependency:go-offline

# Копируем исходный код
COPY src src

# Собираем проект
RUN mvn clean package -DskipTests

# --- Runtime stage ---
FROM eclipse-temurin:21-jre-alpine AS runtime

RUN addgroup -S spring && adduser -S spring -G spring

WORKDIR /app
USER spring:spring

# Копируем собранный jar-файл из стадии build
COPY --from=build /workspace/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]