@echo off
REM ========================================
REM Docker Compose 启动脚本（Windows）
REM ========================================

echo ========================================
echo AI Knowledge Base - Docker Compose 启动工具
echo ========================================
echo.

echo 请选择启动模式：
echo 1. 开发环境（仅中间件：MySQL + Redis + Elasticsearch）
echo 2. 开发环境（完整：中间件 + 应用 JVM 版本）
echo 3. 生产环境（完整：中间件 + 应用 Native 版本 + Nginx）
echo 4. 停止所有服务
echo 5. 查看服务状态
echo 6. 查看服务日志
echo.

set /p choice="请输入选项 (1-6): "

if "%choice%"=="1" goto dev_infra_only
if "%choice%"=="2" goto dev_full
if "%choice%"=="3" goto prod_full
if "%choice%"=="4" goto stop_all
if "%choice%"=="5" goto status
if "%choice%"=="6" goto logs
echo 无效的选项！
goto end

:dev_infra_only
echo.
echo ========================================
echo 启动开发环境（仅中间件）...
echo ========================================
cd /d "%~dp0.."
docker-compose -f docker\docker-compose.yml up -d mysql redis elasticsearch
if %errorlevel% neq 0 (
    echo 启动失败！
    goto end
)
echo.
echo ✅ 中间件启动成功！
echo.
echo 服务列表：
echo - MySQL:         localhost:3307
echo - Redis:         localhost:6379
echo - RedisInsight:  http://localhost:8001
echo - Elasticsearch: http://localhost:9200
echo.
echo 等待服务健康检查...
timeout /t 10 /nobreak
docker-compose -f docker\docker-compose.yml ps
goto end

:dev_full
echo.
echo ========================================
echo 启动开发环境（完整版本）...
echo ========================================
cd /d "%~dp0.."
docker-compose -f docker\docker-compose.yml up -d
if %errorlevel% neq 0 (
    echo 启动失败！
    goto end
)
echo.
echo ✅ 所有服务启动成功！
echo.
echo 服务列表：
echo - MySQL:         localhost:3307
echo - Redis:         localhost:6379
echo - RedisInsight:  http://localhost:8001
echo - Elasticsearch: http://localhost:9200
echo - Application:   http://localhost:8080
echo.
echo 等待应用启动（约60秒）...
timeout /t 60 /nobreak
docker-compose -f docker\docker-compose.yml ps
echo.
echo 检查应用健康状态...
curl -f http://localhost:8080/actuator/health
goto end

:prod_full
echo.
echo ========================================
echo 启动生产环境（完整版本）...
echo ========================================
echo.
echo ⚠️  注意：生产环境需要配置以下环境变量：
echo - MYSQL_ROOT_PASSWORD
echo - REDIS_PASSWORD
echo - JWT_SECRET
echo - DASHSCOPE_API_KEY
echo - DEEPSEEK_API_KEY
echo - KIMI_API_KEY
echo.
set /p confirm="确认继续？(y/n): "
if /i not "%confirm%"=="y" goto end

cd /d "%~dp0.."
docker-compose -f docker\docker-compose.prod.yml up -d
if %errorlevel% neq 0 (
    echo 启动失败！
    goto end
)
echo.
echo ✅ 生产环境启动成功！
echo.
echo 服务列表：
echo - Nginx:         http://localhost (80) / https://localhost (443)
echo - Application:   http://localhost:8080 (双实例)
echo - MySQL:         localhost:3306
echo - Redis:         localhost:6379
echo - Elasticsearch: http://localhost:9200
echo.
echo 等待服务启动（约90秒）...
timeout /t 90 /nobreak
docker-compose -f docker\docker-compose.prod.yml ps
goto end

:stop_all
echo.
echo ========================================
echo 停止所有服务...
echo ========================================
cd /d "%~dp0.."
docker-compose -f docker\docker-compose.yml down
docker-compose -f docker\docker-compose.prod.yml down
echo.
echo ✅ 所有服务已停止！
goto end

:status
echo.
echo ========================================
echo 服务状态
echo ========================================
echo.
cd /d "%~dp0.."
echo [开发环境]
docker-compose -f docker\docker-compose.yml ps
echo.
echo [生产环境]
docker-compose -f docker\docker-compose.prod.yml ps
goto end

:logs
echo.
echo 请选择要查看的服务：
echo 1. MySQL
echo 2. Redis
echo 3. Elasticsearch
echo 4. Application
echo 5. 所有服务
echo.
set /p log_choice="请输入选项 (1-5): "

cd /d "%~dp0.."
if "%log_choice%"=="1" (
    docker-compose -f docker\docker-compose.yml logs -f mysql
) else if "%log_choice%"=="2" (
    docker-compose -f docker\docker-compose.yml logs -f redis
) else if "%log_choice%"=="3" (
    docker-compose -f docker\docker-compose.yml logs -f elasticsearch
) else if "%log_choice%"=="4" (
    docker-compose -f docker\docker-compose.yml logs -f app
) else if "%log_choice%"=="5" (
    docker-compose -f docker\docker-compose.yml logs -f
) else (
    echo 无效的选项！
)
goto end

:end
echo.
pause
