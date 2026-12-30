# =============================================================================
# 动漫 AI 助手平台（anime-ai）容器镜像
# 目标运行环境：华为云 ECS（x86_64）/ CCE / SWR
# -----------------------------------------------------------------------------
# 构建前必须先打包：
#   .\mvnw.cmd -o -DskipTests package
# 构建：
#   docker build -t anime-ai:1.0.0 .
# 运行（环境变量全部外置）：
#   docker run -d -p 8094:8094 --env-file .env anime-ai:1.0.0
# =============================================================================
FROM eclipse-temurin:21-jre

LABEL org.opencontainers.image.title="anime-ai" \
      org.opencontainers.image.description="动漫 AI 助手平台 - 华为 ICT 大赛 赛题1" \
      org.opencontainers.image.version="1.0.0"

ENV TZ=Asia/Shanghai \
    JAVA_OPTS="-Xms256m -Xmx768m -XX:+UseG1GC -Dfile.encoding=UTF-8" \
    SPRING_PROFILES_ACTIVE=native-http

WORKDIR /app

# fat jar 由 maven 生成，镜像内不再编译，保证与本地验证一致
COPY target/anime-ai-1.0.0-SNAPSHOT.jar /app/app.jar

# 运行期需要的目录（上传文件、日志）
RUN mkdir -p /app/uploads /app/logs /app/data

EXPOSE 8094

# exec 形式让 JVM 成为 1 号进程，能正确收到 SIGTERM 做优雅停机
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
