@echo off
chcp 65001 >nul
echo ========================================
echo Redis 向量索引清理工具
echo ========================================
echo.

echo [1/2] 当前 Redis 中的向量索引:
docker exec kb-redis redis-cli FT._LIST
echo.

echo [2/2] 是否清理旧索引？
echo 警告：这将删除以下索引：
echo   - idx:smpl_bicycle
echo   - idx:smpl_restaurant
echo.
choice /C YN /M "确认清理"

if errorlevel 2 goto :cancel
if errorlevel 1 goto :cleanup

:cleanup
echo.
echo 正在清理旧索引...
docker exec kb-redis redis-cli FT.DROPINDEX idx:smpl_bicycle DD
docker exec kb-redis redis-cli FT.DROPINDEX idx:smpl_restaurant DD
echo.
echo ✅ 清理完成！
echo.
echo 💡 接下来的操作：
echo   1. 启动应用（本地或 Docker）
echo   2. 登录前端页面
echo   3. 重新上传文档，系统会自动创建正确的索引
echo.
goto :end

:cancel
echo.
echo ❌ 操作已取消
echo.

:end
pause
