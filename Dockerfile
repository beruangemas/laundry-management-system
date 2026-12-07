FROM node:22-alpine AS frontend-build
WORKDIR /workspace/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-17 AS backend-build
WORKDIR /workspace
COPY pom.xml ./
COPY src/ ./src/
COPY --from=frontend-build /workspace/src/main/webapp/ui/ ./src/main/webapp/ui/
RUN mvn -B -DskipTests package

FROM tomcat:11.0-jdk17-temurin
LABEL org.opencontainers.image.source="https://github.com/beruangemas/laundry-management-system"
RUN rm -rf "$CATALINA_HOME/webapps/"* \
    && sed -i 's/port="8080"/port="__RENDER_PORT__"/' "$CATALINA_HOME/conf/server.xml"
COPY --from=backend-build /workspace/target/laundry-management-system.war "$CATALINA_HOME/webapps/ROOT.war"
COPY --from=frontend-build /workspace/src/main/webapp/ui/ /tmp/laundry-ui/
RUN mkdir -p "$CATALINA_HOME/webapps/ROOT" \
    && cd "$CATALINA_HOME/webapps/ROOT" \
    && jar -xf "$CATALINA_HOME/webapps/ROOT.war" \
    && mkdir -p "$CATALINA_HOME/webapps/ROOT/ui" \
    && cp -a /tmp/laundry-ui/. "$CATALINA_HOME/webapps/ROOT/ui/" \
    && rm -f "$CATALINA_HOME/webapps/ROOT.war" \
    && rm -rf /tmp/laundry-ui
EXPOSE 8080
CMD ["sh", "-c", "sed -i \"s/__RENDER_PORT__/${PORT:-8080}/\" \"$CATALINA_HOME/conf/server.xml\" && catalina.sh run"]
