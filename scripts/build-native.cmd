@echo off
REM ========================================
REM GraalVM 原生镜像本地构建脚本
REM ========================================

echo.
echo ========================================
echo  GraalVM 原生镜像构建
echo ========================================
echo.

REM 设置项目专用的 GraalVM 环境（不影响其他项目）
set JAVA_HOME=C:\graalvm\graalvm-jdk-21.0.8+12.1
set PATH=%JAVA_HOME%\bin;%PATH%

REM 检查 GraalVM 环境
echo [1/4] 检查 GraalVM 环境...
where native-image >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到 native-image 命令
    echo 请确保已安装 GraalVM 并设置 GRAALVM_HOME 和 PATH
    echo.
    echo 当前 GRAALVM_HOME: %GRAALVM_HOME%
    echo 建议设置: C:\graalvm\graalvm-jdk-21.0.8+12.1
    pause
    exit /b 1
)

echo [✓] GraalVM 环境检测成功
java -version
echo.

REM 清理旧的构建
echo [2/4] 清理旧的构建...
call mvn clean
if %errorlevel% neq 0 (
    echo [错误] Maven clean 失败
    pause
    exit /b 1
)
echo [✓] 清理完成
echo.

REM 编译 Java 代码
echo [3/4] 编译 Java 代码...
call mvn package -DskipTests
if %errorlevel% neq 0 (
    echo [错误] Maven 编译失败
    pause
    exit /b 1
)
echo [✓] 编译完成
echo.

REM 构建原生镜像
echo [4/4] 构建原生镜像（这可能需要 5-10 分钟）...
echo 提示: 构建过程会占用大量内存（建议 8GB+）
echo.
call mvn -Pnative native:compile -DskipTests
if %errorlevel% neq 0 (
    echo [错误] 原生镜像构建失败
    echo.
    echo 常见问题排查：
    echo 1. 内存不足 - 建议至少 8GB 可用内存
    echo 2. 依赖问题 - 某些库可能不支持原生镜像
    echo 3. 反射配置 - 检查 reflect-config.json
    pause
    exit /b 1
)

echo.
echo ========================================
echo  构建成功！
echo ========================================
echo.
echo 原生镜像位置: target\ai-knowledge-base.exe
echo.
echo 启动命令:
echo   target\ai-knowledge-base.exe
echo.
echo 预期启动时间: ^<100ms
echo 内存占用: ~50-100MB
echo.

pause
