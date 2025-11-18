@echo off
REM ========================================
REM Docker 镜像构建脚本（Windows）
REM ========================================

echo ========================================
echo Docker 镜像构建工具
echo ========================================
echo.

REM 设置环境变量
set BUILD_DATE=%date:~0,4%-%date:~5,2%-%date:~8,2%T%time:~0,2%:%time:~3,2%:%time:~6,2%Z
set VCS_REF=dev

echo 请选择构建类型：
echo 1. JVM 版本（Dockerfile）
echo 2. GraalVM 原生镜像版本（Dockerfile.native）
echo 3. 构建所有版本
echo.

set /p choice="请输入选项 (1/2/3): "

if "%choice%"=="1" goto build_jvm
if "%choice%"=="2" goto build_native
if "%choice%"=="3" goto build_all
echo 无效的选项！
goto end

:build_jvm
echo.
echo ========================================
echo 开始构建 JVM 版本镜像...
echo ========================================
cd /d "%~dp0.."
docker build -t ai-knowledge-base:jvm-latest ^
  --build-arg BUILD_DATE=%BUILD_DATE% ^
  --build-arg VCS_REF=%VCS_REF% ^
  -f docker\Dockerfile .
if %errorlevel% neq 0 (
    echo JVM 版本构建失败！
    goto end
)
echo.
echo ✅ JVM 版本构建成功！
echo 镜像名称: ai-knowledge-base:jvm-latest
echo.
docker images ai-knowledge-base:jvm-latest
goto end

:build_native
echo.
echo ========================================
echo 开始构建 GraalVM 原生镜像版本...
echo 注意：原生镜像构建可能需要 10-20 分钟
echo ========================================
cd /d "%~dp0.."
docker build -t ai-knowledge-base:native-latest ^
  --build-arg BUILD_DATE=%BUILD_DATE% ^
  --build-arg VCS_REF=%VCS_REF% ^
  -f docker\Dockerfile.native .
if %errorlevel% neq 0 (
    echo GraalVM 原生镜像构建失败！
    goto end
)
echo.
echo ✅ GraalVM 原生镜像构建成功！
echo 镜像名称: ai-knowledge-base:native-latest
echo.
docker images ai-knowledge-base:native-latest
goto end

:build_all
echo.
echo ========================================
echo 开始构建所有版本镜像...
echo ========================================

cd /d "%~dp0.."
echo.
echo [1/2] 构建 JVM 版本...
docker build -t ai-knowledge-base:jvm-latest ^
  --build-arg BUILD_DATE=%BUILD_DATE% ^
  --build-arg VCS_REF=%VCS_REF% ^
  -f docker\Dockerfile .
if %errorlevel% neq 0 (
    echo JVM 版本构建失败！
    goto end
)
echo ✅ JVM 版本构建成功！

echo.
echo [2/2] 构建 GraalVM 原生镜像版本...
docker build -t ai-knowledge-base:native-latest ^
  --build-arg BUILD_DATE=%BUILD_DATE% ^
  --build-arg VCS_REF=%VCS_REF% ^
  -f docker\Dockerfile.native .
if %errorlevel% neq 0 (
    echo GraalVM 原生镜像构建失败！
    goto end
)
echo ✅ GraalVM 原生镜像构建成功！

echo.
echo ========================================
echo 所有镜像构建完成！
echo ========================================
docker images | findstr ai-knowledge-base
goto end

:end
echo.
pause
