@echo off
chcp 65001 >nul
echo ========================================
echo MySQL 数据库结构和数据检查
echo ========================================
echo.

echo 正在连接MySQL并查询数据...
echo.

docker exec kb-mysql mysql -uroot -proot ai_knowledge_base -e "SELECT '=== 所有表 ===' as Info; SHOW TABLES; SELECT '=== 文档统计 ===' as Info; SELECT (SELECT COUNT(*) FROM documents) as 文档总数, (SELECT COUNT(*) FROM document_chunks) as 分块总数, (SELECT COUNT(*) FROM document_categories) as 分类总数, (SELECT COUNT(*) FROM document_tags) as 标签总数; SELECT '=== 文档列表 ===' as Info; SELECT id, title, file_type, current_version, DATE_FORMAT(created_at, '%%Y-%%m-%%d %%H:%%i') as created FROM documents ORDER BY created_at DESC LIMIT 10; SELECT '=== 文档分块预览 ===' as Info; SELECT id, document_id, chunk_index, LEFT(content, 80) as content_preview FROM document_chunks ORDER BY document_id, chunk_index LIMIT 5; SELECT '=== 分类列表 ===' as Info; SELECT * FROM document_categories; SELECT '=== 标签列表 ===' as Info; SELECT * FROM document_tags;"

echo.
echo ========================================
echo 检查完成!
echo ========================================
pause
