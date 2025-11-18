@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   AI 知识库性能测试
echo ========================================
echo.

REM 配置
set BASE_URL=http://localhost:8080
set TOTAL_REQUESTS=100
set CONCURRENT=10

echo [测试配置]
echo   基础URL: %BASE_URL%
echo   总请求数: %TOTAL_REQUESTS%
echo   并发数: %CONCURRENT%
echo.

REM 检查应用是否运行
echo [1/5] 检查应用健康状态...
curl -s %BASE_URL%/actuator/health > nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 应用未运行！
    exit /b 1
)
echo [√] 应用运行正常
echo.

REM 测试1：文档列表查询
echo [2/5] 测试文档列表查询性能...
echo   发送 %TOTAL_REQUESTS% 个请求...
set START_TIME=%time%
for /L %%i in (1,1,%TOTAL_REQUESTS%) do (
    curl -s "%BASE_URL%/api/documents?page=0&size=20" > nul 2>&1
    if %%i==10 echo   - 已完成 10%%
    if %%i==50 echo   - 已完成 50%%
    if %%i==90 echo   - 已完成 90%%
)
set END_TIME=%time%
echo [√] 文档列表查询测试完成
echo.

REM 测试2：向量检索
echo [3/5] 测试向量检索性能...
for /L %%i in (1,1,20) do (
    curl -s "%BASE_URL%/api/vector-search?query=Spring+Boot&maxResults=10" > nul 2>&1
)
echo [√] 向量检索测试完成
echo.

REM 测试3：缓存统计
echo [4/5] 测试Dashboard统计查询...
for /L %%i in (1,1,50) do (
    curl -s "%BASE_URL%/api/analytics/cache-stats" > nul 2>&1
)
echo [√] Dashboard统计测试完成
echo.

REM 测试4：响应时间测试
echo [5/5] 测试响应时间...
echo   测试API响应时间（10次采样）:

set TOTAL_TIME=0
for /L %%i in (1,1,10) do (
    powershell -Command "$start = Get-Date; Invoke-WebRequest -Uri '%BASE_URL%/api/documents?page=0&size=10' -UseBasicParsing | Out-Null; $end = Get-Date; ($end - $start).TotalMilliseconds"
)
echo.

echo ========================================
echo   性能测试完成！
echo ========================================
echo.
echo 测试结果总结：
echo   - 文档列表查询: %TOTAL_REQUESTS% 请求
echo   - 向量检索: 20 请求
echo   - Dashboard统计: 50 请求
echo   - 响应时间: 见上方采样数据
echo.
echo 详细性能指标请查看应用日志
echo ========================================
