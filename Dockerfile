# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /src
COPY backend/pom.xml .
COPY backend/src ./src
COPY --from=frontend /src/dist/forja/browser/ ./src/main/resources/static/
RUN --mount=type=cache,target=/root/.m2,sharing=locked mvn -B verify -DfailIfNoTests=true

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd --system forja && useradd --system --gid forja forja
COPY --from=backend /src/target/forja-api.jar ./forja.jar
USER forja
EXPOSE 8080
ENTRYPOINT ["java","-XX:MaxRAMPercentage=65","-jar","/app/forja.jar"]
