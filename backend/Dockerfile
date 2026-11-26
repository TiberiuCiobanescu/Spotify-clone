# ---------- Etapa 1: compilare ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Întâi doar pom.xml, ca dependențele să fie ținute minte între build-uri
COPY pom.xml .
RUN mvn -q -B dependency:go-offline

# Apoi codul
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---------- Etapa 2: rulare (imagine mică, doar Java) ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

# Render are 512 MB pe planul gratuit; Java folosește maxim 75% din ei
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]