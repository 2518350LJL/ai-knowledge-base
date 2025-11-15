@echo off
REM =========================================
REM AI 知识库性能测试脚本
REM =========================================

echo.
echo ========================================
echo   AI 知识库性能测试
echo ========================================
echo.

REM 检查应用是否运行
echo [1/4] 检查应用是否运行...
curl -s http://localhost:8080/actuator/health >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 应用未运行！请先启动应用：
    echo        mvnw21.cmd spring-boot:run
    echo.
    exit /b 1
)
echo [√] 应用运行正常

REM 运行性能测试
echo.
echo [2/4] 开始运行 Gatling 性能测试...
echo       测试场景：
echo       - 向量检索性能测试（50用户，30秒）
echo       - 文档列表查询测试（10用户/秒，60秒）
echo       - Dashboard统计测试（瞬时100并发）
echo.

call mvnw21.cmd gatling:test -Dgatling.simulationClass=com.kb.demo.performance.AiKnowledgeBaseSimulation

if %errorlevel% neq 0 (
    echo.
    echo [错误] 性能测试执行失败！
    exit /b 1
)

echo.
echo [3/4] 性能测试完成！

REM 查找生成的报告
echo.
echo [4/4] 查找性能测试报告...
for /f "delims=" %%i in ('dir /b /od target\gatling\* 2^>nul') do set LATEST_REPORT=%%i

if defined LATEST_REPORT (
    echo [√] 报告已生成：target\gatling\%LATEST_REPORT%\index.html
    echo.
    echo 是否打开报告？(Y/N)
    set /p OPEN_REPORT=
    if /i "%OPEN_REPORT%"=="Y" (
        start target\gatling\%LATEST_REPORT%\index.html
    )
) else (
    echo [!] 未找到报告文件
)

echo.
echo ========================================
echo   性能测试完成！
echo ========================================
echo.
