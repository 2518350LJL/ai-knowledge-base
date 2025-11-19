@echo off
chcp 65001 >nul
echo ========================================
echo 本地开发模式 - 启动应用
echo ========================================
echo.

REM 设置本项目专用的 JAVA_HOME（仅当前窗口有效）
set JAVA_HOME=C:\graalvm\graalvm-jdk-21.0.8+12.1
set PATH=%JAVA_HOME%\bin;%PATH%

echo [1/3] 检查 JDK 版本...
java -version
echo.

echo [2/3] 检查基础设施状态...
docker ps --filter "name=kb-" --format "table {{.Names}}\t{{.Status}}" 2>nul
if %errorlevel% neq 0 (
    echo ⚠️ Docker 未运行或无容器，请先启动基础设施：
    echo    scripts\docker-start.cmd
    echo    或手动启动 Docker Desktop
    pause
    exit /b 1
)
echo.

echo [3/3] 启动 Spring Boot 应用...
echo 应用将运行在: http://localhost:8080
echo 按 Ctrl+C 停止应用
echo ========================================
echo.

REM 启动应用
mvn spring-boot:run

echo.
echo ========================================
echo 应用已停止
echo ========================================
pause
