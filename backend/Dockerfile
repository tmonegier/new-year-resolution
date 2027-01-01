# The API alone, for Vercel. The Dockerfile at the root builds the API and the web app together.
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
# Starts once with the in-memory demo database to record a class cache, which makes real starts faster.
RUN java -XX:AOTCacheOutput=app.aot -Dspring.context.exit=onRefresh \
    -Dspring.profiles.active=demo -jar resolution-tracker.jar
ENV SPRING_PROFILES_ACTIVE=vercel
EXPOSE 80
ENTRYPOINT ["java", "-XX:AOTCache=app.aot", "-XX:MaxRAMPercentage=70", "-jar", "resolution-tracker.jar"]
