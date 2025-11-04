@echo off
echo ========================================
echo Redis Stack 向量数据检查
echo ========================================
echo.

echo 1. 检查Redis连接...
docker exec kb-redis redis-cli ping

echo.
echo 2. 查看所有向量索引...
docker exec kb-redis redis-cli FT._LIST

echo.
echo 3. 查看所有keys...
docker exec kb-redis redis-cli KEYS "*embedding*"

echo.
echo 4. 检查索引信息(如果存在)...
docker exec kb-redis redis-cli FT.INFO document-embeddings 2>nul

echo.
echo 5. 统计向量数据...
docker exec kb-redis redis-cli FT.SEARCH document-embeddings "*" LIMIT 0 0 2>nul

echo.
echo ========================================
echo 检查完成! 
echo 如果看到 "(empty array)" 表示没有向量数据
echo 如果看到 "document-embeddings" 表示有向量索引
echo ========================================
pause
