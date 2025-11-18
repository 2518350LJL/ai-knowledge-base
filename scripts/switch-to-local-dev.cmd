@echo off
chcp 65001 >nul
echo ========================================
echo 切换到本地开发模式
echo ========================================
echo.

echo [1/4] 停止应用容器（保留基础设施）...
docker stop kb-app 2>nul
docker rm kb-app 2>nul
echo ✅ 应用容器已停止
echo.

echo [2/4] 保持基础设施运行状态...
docker ps --filter "name=kb-" --format "table {{.Names}}\t{{.Status}}"
echo.

echo [3/4] 检查端口占用...
netstat -ano | findstr ":3307 :6379 :9200 :9090 :3000" >nul 2>&1
if %errorlevel%==0 (
    echo ✅ 基础设施端口正常
) else (
    echo ⚠️ 某些端口未监听，请检查容器状态
)
echo.

echo [4/4] 本地开发环境信息...
echo ========================================
echo 数据库连接:
echo   Host: localhost
echo   Port: 3307
echo   Database: ai_knowledge_base
echo   Username: root
echo   Password: root
echo.
echo Redis连接:
echo   Host: localhost
echo   Port: 6379
echo.
echo Elasticsearch:
echo   URL: http://localhost:9200
echo.
echo Prometheus (可选):
echo   URL: http://localhost:9090
echo.
echo Grafana (可选):
echo   URL: http://localhost:3000
echo   用户名: admin
echo   密码: admin123
echo ========================================
echo.

echo 💡 接下来的操作:
echo.
echo 方式 1 - IDE 直接运行:
echo   1. 打开 IDEA/Eclipse
echo   2. 右键 AiKnowledgeBaseApplication.java
echo   3. 点击 Run 'AiKnowledgeBaseApplication'
echo.
echo 方式 2 - Maven 命令运行:
echo   mvn spring-boot:run
echo.
echo 方式 3 - 编译后运行:
echo   mvn clean package -DskipTests
echo   java -jar target\ai-knowledge-base-0.0.1-SNAPSHOT.jar
echo.
echo ⚠️ 提示:
echo   - 确保 .env 文件包含 AI 模型 API Key
echo   - application.yml 中的数据库/Redis 配置已正确
echo   - 本地开发端口: 8080 (不要与 Docker 的 8200 冲突)
echo.
pause
