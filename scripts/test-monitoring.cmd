@echo off
echo ========================================
echo AI Knowledge Base - 监控功能测试
echo ========================================
echo.

echo [步骤1] 检查基础服务状态...
docker ps --filter "name=kb-" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo.

echo [步骤2] 检查应用健康状态...
curl -s http://localhost:8080/actuator/health
echo.
echo.

echo [步骤3] 检查 Prometheus 端点...
curl -s http://localhost:8080/actuator/prometheus | findstr "kb_"
echo.

echo [步骤4] 检查自定义业务指标...
echo - 问答总数 (kb_qa_total):
curl -s http://localhost:8080/actuator/prometheus | findstr "kb_qa_total"
echo.
echo - 缓存命中率 (kb_cache_hit_rate):
curl -s http://localhost:8080/actuator/prometheus | findstr "kb_cache_hit_rate"
echo.
echo - 向量检索总数 (kb_vector_search_total):
curl -s http://localhost:8080/actuator/prometheus | findstr "kb_vector_search_total"
echo.

echo ========================================
echo 测试完成！
echo ========================================
pause
