# 异步文件上传功能测试指南

## 📋 测试概述

本文档详细说明如何测试异步文件上传功能，包括：
- 大文件上传（支持不阻塞主线程）
- 实时进度追踪（UPLOADING → PARSING → CHUNKING → EMBEDDING → COMPLETED）
- 错误处理和重试机制

---

## 🚀 环境准备

### 1. 启动后端服务

```bash
cd d:\java-project\ai-knowledge-base

# 清理并编译
mvn clean compile -DskipTests

# 启动 Spring Boot 应用
mvn spring-boot:run
```

**预期输出**：
```
... 
Tomcat started on port(s): 8080
Application started successfully
```

**验证**：访问 http://localhost:8080/api/ai/models 应该返回可用模型列表

### 2. 启动前端开发服务

```bash
cd d:\java-project\ai-knowledge-base\ai-assistant-front

# 安装依赖（如果还没装）
pnpm install

# 启动开发服务
pnpm dev
```

**预期输出**：
```
  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## 📝 测试用例

### 测试用例 1：单文件异步上传

#### 步骤

1. **打开前端应用**
   - 访问 http://localhost:5173/
   - 找到文档上传区域（带拖拽标志）

2. **准备测试文件**
   - 使用任意 PDF 文件（推荐 2-5MB）
   - 或 Word 文档（.docx）
   - 或 Excel 表格（.xlsx）

3. **执行上传**
   - 将文件拖拽到上传区域，或点击选择文件
   - 点击「开始上传」按钮
   - **关键观察**：页面不应该卡顿或冻结

4. **观察进度条**
   
   应该看到以下进度序列：
   
   ```
   📄 文件名.pdf
   ⏳ 上传中 - 0%
   └─ 进度条正在增长
   
   📄 文件名.pdf
   📖 解析中 - 10%
   └─ 进度条正在增长
   
   📄 文件名.pdf
   ✂️  分块中 - 40%
   └─ 进度条正在增长
   
   📄 文件名.pdf
   🔢 向量化中 - 80%
   └─ 进度条正在增长
   
   📄 文件名.pdf
   ✅ 已完成 - 100%
   ```

5. **检查完成消息**
   - 应该看到绿色成功提示
   - 消息：「{filename} 已成功上传、解析、分块并向量化」

#### 预期结果

| 检查项 | 预期值 | 实际值 |
|-------|-------|-------|
| 上传时主线程不冻结 | ✓ 可继续操作 | - |
| 进度条更新流畅 | ✓ 每500ms更新 | - |
| 状态标签变化正确 | ✓ 依次出现6个状态 | - |
| 完成时间 | < 60秒 | - |
| 完成后可继续提问 | ✓ 可立即提问 | - |

---

### 测试用例 2：多文件批量上传

#### 步骤

1. **同时选择多个文件**
   - 选择 3 个不同格式的文件（1个PDF + 1个Word + 1个Excel）
   - 单击「开始上传」

2. **观察多进度显示**
   
   应该看到：
   ```
   📄 文件1.pdf
   ⏳ 解析中 - 15%
   
   📄 文件2.docx
   ⏳ 上传中 - 8%
   
   📄 文件3.xlsx
   ⏳ 上传中 - 5%
   ```

3. **逐一完成**
   - 每个文件应该独立完成
   - 完成后从列表消失

#### 预期结果

- ✓ 3个文件都上传成功
- ✓ 总耗时 < 3分钟
- ✓ 不出现上传失败

---

### 测试用例 3：错误处理

#### 子测试 3.1：不支持的文件类型

**步骤**：
1. 选择一个 `.txt` 或 `.docx` 文件
2. 点击上传

**预期结果**：
- ✓ 显示错误信息："不支持的文件类型" 或 "文件处理失败"
- ✓ 进度状态变为 FAILED（红色标签）
- ✓ 可以继续重试

#### 子测试 3.2：网络中断模拟

**步骤**：
1. 开始上传大文件
2. 在浏览器开发者工具中断网络（DevTools → Network → Offline）
3. 等待网络超时

**预期结果**：
- ✓ 显示错误信息
- ✓ 进度状态为 FAILED
- ✓ 可以重新上传

---

## 🔍 后端验证

### 检查数据库

打开 MySQL 查询 `upload_progress` 表，验证进度记录：

```bash
docker exec kb-mysql mysql -u root -proot ai_knowledge_base -e "
SELECT 
  upload_id,
  file_name,
  status,
  percentage,
  created_at
FROM upload_progress
ORDER BY created_at DESC
LIMIT 5;
"
```

**预期输出**：
```
upload_id                            | file_name        | status    | percentage | created_at
550e8400-e29b-41d4-a716-446655440000 | 样本.pdf          | COMPLETED | 100        | 2024-11-10 10:30:00
550e8400-e29b-41d4-a716-446655440001 | 文档.docx         | COMPLETED | 100        | 2024-11-10 10:29:00
```

### 查看应用日志

在后端启动窗口，应该看到类似日志：

```
[INFO] 开始异步上传文件: uploadId=550e8400-xxx, fileName=样本.pdf
[INFO] 进度更新: uploadId=550e8400-xxx, status=PARSING, percentage=10%
[INFO] 进度更新: uploadId=550e8400-xxx, status=CHUNKING, percentage=40%
[INFO] 进度更新: uploadId=550e8400-xxx, status=EMBEDDING, percentage=80%
[INFO] ✅ 文件处理完成: uploadId=550e8400-xxx, fileName=样本.pdf, chunks=12
```

---

## 📊 性能基准（可选）

### 测量响应时间

使用浏览器开发者工具（F12 → Network 标签）：

1. **查看异步上传 API 调用**
   ```
   POST /api/files/upload-async
   状态：200 OK
   响应时间：< 100ms
   ```

2. **查看进度轮询 API 调用**
   ```
   GET /api/files/upload-progress/{uploadId}
   状态：200 OK
   响应时间：10-20ms
   频率：每 500ms 一次
   ```

### 收集数据

| 测试项 | 小文件(< 1MB) | 中等文件(1-5MB) | 大文件(> 5MB) |
|-------|-------------|-----------------|-------------|
| 上传+解析耗时 | < 5s | < 15s | < 30s |
| 分块耗时 | < 2s | < 5s | < 10s |
| 向量化耗时 | < 3s | < 10s | < 20s |
| 总耗时 | < 10s | < 30s | < 60s |

---

## ✅ 测试检查清单

在测试完成后，请填写以下检查清单：

### 功能检查
- [ ] 单文件上传成功
- [ ] 多文件上传成功
- [ ] 进度条实时更新
- [ ] 状态标签正确变化
- [ ] 完成消息正确显示
- [ ] 错误提示正确显示
- [ ] 上传期间主线程不冻结

### 数据库检查
- [ ] upload_progress 表有新记录
- [ ] 状态值正确（UPLOADING/PARSING/CHUNKING/EMBEDDING/COMPLETED）
- [ ] 百分比逐步增加到 100
- [ ] 时间戳准确

### 应用日志检查
- [ ] 异步任务启动日志出现
- [ ] 进度更新日志循序出现
- [ ] 完成日志显示块数和文件名
- [ ] 没有异常错误日志

### 性能检查
- [ ] API 响应时间 < 100ms
- [ ] 轮询频率约 500ms
- [ ] 网络流量正常（无异常重传）

---

## 🐛 故障排查

### 问题 1：上传卡在 0%

**原因**：后端线程池已满或异步任务未启动

**解决方案**：
```bash
# 检查后端日志是否有异常
# 查看 AsyncConfig 是否正确加载
# 重启后端服务
```

### 问题 2：进度不更新

**原因**：前端轮询失败或后端未更新数据库

**解决方案**：
```bash
# 检查浏览器控制台是否有错误
# 查看 Network 标签中 upload-progress API 是否返回 200
# 检查数据库连接
```

### 问题 3：文件上传成功但显示失败

**原因**：响应体格式不符合预期

**解决方案**：
```bash
# 在浏览器 DevTools → Network 中查看响应体
# 确保返回值包含 uploadId 和 statusUrl
# 检查 API 拦截器是否正确处理响应
```

### 问题 4：上传超时

**原因**：文件过大或网络不稳定

**解决方案**：
- 尝试更小的文件（< 5MB）
- 检查网络连接
- 增加后端超时配置（application.yml）

---

## 📞 技术支持

如遇到问题，请收集以下信息：

1. **浏览器信息**：浏览器类型 + 版本
2. **测试文件**：文件名 + 大小 + 格式
3. **日志**：后端启动日志 + 异常日志
4. **网络**：DevTools Network 标签截图
5. **数据库**：upload_progress 表中对应记录

---

## 📚 相关代码文件

- **后端异步处理**：`src/main/java/com/kb/demo/service/DocumentProcessingService.java`
- **线程池配置**：`src/main/java/com/kb/demo/config/AsyncConfig.java`
- **前端上传组件**：`ai-assistant-front/src/components/FileUploadComponent.vue`
- **前端 API**：`ai-assistant-front/src/services/api.ts`
- **数据库表**：`mysql/02-add-evaluation-tables.sql`

---

## 🎯 下一步

测试完成后，可继续：
1. ✅ 添加问答评分展示（在 ChatComponent 中）
2. ✅ 实现 Analytics Dashboard（统计页面）
3. ✅ 配置生产环境部署

---

**文档版本**：1.0  
**最后更新**：2024-11-10  
**作者**：AI Assistant
