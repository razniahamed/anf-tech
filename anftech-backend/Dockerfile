# ANF TECH Bookstore API – production image (Render / any Docker host)
# Build:  docker build -t anftech-backend .
# Run:    docker run -p 8080:8080 -e DB_URL=... -e DB_USERNAME=... -e DB_PASSWORD=... anftech-backend

# ---------- build stage: Maven + JDK 21 ----------
# Uses the image's `mvn` rather than ./mvnw (mvnw is not executable in git, which breaks on Linux).
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build

# use Google's Maven Central mirror (avoids 429 rate limits)
COPY settings.xml /root/.m2/settings.xml

# dependencies first, so they stay cached until pom.xml changes
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -q -DskipTests package \
 && cp target/anftech-backend-*.jar /build/app.jar

# ---------- runtime stage: JRE 21 only ----------
FROM eclipse-temurin:21-jre

# unprivileged user that runs the app
RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app

WORKDIR /app
COPY --from=build /build/app.jar /app/app.jar

# Defaults – every one can be overridden in Render's Environment settings.
#  SPRING_PROFILES_ACTIVE=prod : no sample data, no dev admin fallback, secure cookies
#  PORT                        : Render injects its own value at runtime
#  APP_UPLOAD_DIR              : point this at a persistent disk mount, e.g. /var/data/uploads
ENV SPRING_PROFILES_ACTIVE=prod \
    PORT=8080 \
    APP_UPLOAD_DIR=/data/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

RUN mkdir -p /data/uploads && chown -R app:app /data

EXPOSE 8080

# Starts as root only to make sure the upload dir (possibly a freshly mounted, root-owned disk)
# exists and is writable, then drops to the unprivileged user before launching Java.
ENTRYPOINT ["sh", "-c", "mkdir -p \"$APP_UPLOAD_DIR\" && chown -R app:app \"$APP_UPLOAD_DIR\" && exec setpriv --reuid=app --regid=app --init-groups java $JAVA_OPTS -jar /app/app.jar"]
