@echo off
chcp 65001 >nul
echo ========================================
echo 监控指标测试脚本
echo ========================================
echo.

set BASE_URL=http://localhost:8200
set TOKEN=

echo [1/5] 检查应用健康状态...
curl -s %BASE_URL%/actuator/health | findstr "status"
echo.
echo.

echo [2/5] 登录获取 Token...
for /f "tokens=*" %%i in ('curl -s -X POST %BASE_URL%/api/auth/login -H "Content-Type: application/json" -d "{\"username\":\"admin\",\"password\":\"admin123\"}" ^| findstr /C:"token"') do set TOKEN_LINE=%%i
echo %TOKEN_LINE%
echo.

echo [3/5] 查询当前指标（操作前）...
curl -s %BASE_URL%/actuator/prometheus | findstr "kb_qa_total\|kb_document_upload_total\|kb_vector_search_total"
echo.
echo.

echo [4/5] 触发问答操作（生成指标）...
echo 提示：需要有效的 JWT Token 才能调用问答接口
echo 请手动测试或使用前端界面
echo.

echo [5/5] 等待 10 秒后查询指标（操作后）...
timeout /t 10 /nobreak >nul
curl -s %BASE_URL%/actuator/prometheus | findstr "kb_qa_total\|kb_document_upload_total\|kb_vector_search_total"
echo.
echo.

echo ========================================
echo 测试完成！
echo 访问 Grafana 查看可视化: http://localhost:3000
echo 默认账号: admin / admin123
echo ========================================
pause
