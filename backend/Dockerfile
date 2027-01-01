# The API, which Vercel runs as a container.
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /app
COPY pom.xml ./
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests \
 && java -Djarmode=tools -jar target/resolution-tracker.jar extract --destination dist

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/dist ./
# Starts once with an in-memory database to record a class cache, which makes real starts faster.
RUN DATABASE_URL=jdbc:h2:mem:build java -XX:AOTCacheOutput=app.aot -Dspring.context.exit=onRefresh \
    -jar resolution-tracker.jar
ENV SPRING_PROFILES_ACTIVE=vercel
EXPOSE 80
ENTRYPOINT ["java", "-XX:AOTCache=app.aot", "-XX:MaxRAMPercentage=70", "-jar", "resolution-tracker.jar"]
