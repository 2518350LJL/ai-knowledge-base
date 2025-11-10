# 会话记忆功能 - 快速启动指南

## 📋 实现完成清单

✅ **已实现以下文件**：

1. **SessionMessage.java** - 会话消息实体类
   - 位置：`src/main/java/com/kb/demo/entity/SessionMessage.java`
   - 功能：表示对话中的每条消息，支持Token估算

2. **ChatMemoryStore.java** - 会话记忆存储服务
   - 位置：`src/main/java/com/kb/demo/service/ChatMemoryStore.java`
   - 功能：使用Redis管理会话对话历史

3. **AiService.java** - 改进的AI服务（已修改）
   - 位置：`src/main/java/com/kb/demo/service/AiService.java`
   - 改动：集成ChatMemoryStore，支持会话记忆

4. **AiController.java** - REST接口（已修改）
   - 位置：`src/main/java/com/kb/demo/controller/AiController.java`
   - 新增：`GET /api/ai/session/{sessionId}` 接口

5. **application.yml** - 配置文件（已修改）
   - 新增会话记忆配置段

## 🚀 快速启动步骤

### 步骤1：确保中间件运行

```bash
# 检查Docker容器状态
docker-compose ps

# 应该看到以下容器运行中：
# - mysql (端口3307)
# - redis (端口6379)
# - elasticsearch (端口9200)
```

### 步骤2：构建项目

```bash
cd d:\java-project\ai-knowledge-base

# 清理并编译
mvn clean compile -DskipTests

# 如果要直接运行
mvn spring-boot:run
```

### 步骤3：验证功能

#### 方式A：使用提供的测试脚本（推荐）

**Windows 用户**：
```cmd
cd d:\java-project\ai-knowledge-base
test-conversation-memory.bat
```

**Linux/Mac 用户**：
```bash
cd d:\java-project\ai-knowledge-base
chmod +x test-conversation-memory.sh
./test-conversation-memory.sh
```

#### 方式B：手动测试

**第一轮对话**：
```bash
curl -X POST http://localhost:8080/api/ai/ask \
  -H "Content-Type: application/json" \
  -d '{
    "question": "我是一个Java开发者",
    "sessionId": "test-session-001",
    "model": "deepseek"
  }'
```

**查询会话状态**：
```bash
curl http://localhost:8080/api/ai/session/test-session-001
```

**第二轮对话**（应该理解前文上下文）：
```bash
curl -X POST http://localhost:8080/api/ai/ask \
  -H "Content-Type: application/json" \
  -d '{
    "question": "推荐我一些框架",
    "sessionId": "test-session-001",
    "model": "deepseek"
  }'
```

### 步骤4：在Redis中验证数据

```bash
# 进入Redis容器
docker exec -it <redis_container_id> redis-cli

# 查看会话历史
LRANGE conversation:test-session-001:history 0 -1

# 查看会话元数据
HGETALL conversation:test-session-001:metadata

# 查看所有会话
KEYS conversation:*
```

## 🎯 功能验证要点

运行测试后，应该看到：

### 1. 会话消息被正确保存
```
conversation:test-session-001:history 包含：
  - 用户消息1
  - AI回答1
  - 用户消息2
  - AI回答2
  - ...
```

### 2. 会话元数据被正确记录
```
conversation:test-session-001:metadata 包含：
  - lastUpdatedAt: 最后更新时间
  - totalMessages: 消息总数
  - totalTurns: 对话轮数
  - currentTokenCount: 当前Token数
```

### 3. 多轮对话上下文被理解
第二轮对话时，模型应该：
- 记住"我是Java开发者"的事实
- 在回答"推荐框架"时，针对Java推荐相关框架
- 而不是给出通用框架列表

## 📊 配置参数详解

**application.yml 中的配置**：

```yaml
langchain4j:
  conversation:
    max-turns: 5                    # 最多保留5轮对话
    max-context-tokens: 2000        # 最多2000个Token
    session-ttl-minutes: 15         # 15分钟无活动后自动清理
    enable-persistence: false       # 不持久化到数据库
```

| 参数 | 值 | 说明 |
|------|-----|------|
| max-turns | 5 | 轻量级配置，每个会话最多保留5轮对话（10条消息） |
| max-context-tokens | 2000 | 为了防止超过模型Token限制，单个会话最多2000Token的历史 |
| session-ttl-minutes | 15 | 如果15分钟没有新消息，自动清理该会话 |
| enable-persistence | false | 当前配置不保存到数据库，仅使用Redis缓存 |

## 🔧 日志查看

启动应用后，查看日志验证会话记忆工作：

```
【日志示例】
...
[INFO] 开始处理流式请求 - 问题: 我是一个Java开发者, 会话ID: test-session-001, 模型: deepseek
[INFO] 从会话记忆获取到 0 条消息
[INFO] 构建增强的提示词: ...
[INFO] 流式模型创建成功: deepseek
[INFO] 会话记忆已保存: sessionId=test-session-001
...

【第二轮对话】
[INFO] 开始处理流式请求 - 问题: 推荐我一些框架, 会话ID: test-session-001, 模型: deepseek
[INFO] 从会话记忆获取到 2 条消息  ← 获取到了前一轮的对话
[INFO] 会话记忆已保存: sessionId=test-session-001
```

## 🐛 故障排查

### 问题1：会话历史未保存

**症状**：运行测试后，Redis中看不到 `conversation:*` 的键

**排查步骤**：
1. 检查Redis是否运行：`docker exec -it <redis_id> redis-cli ping`
2. 检查日志中是否有错误信息
3. 检查RedisTemplate Bean是否正确注入
4. 确认应用已重新启动

### 问题2：第二轮对话没有理解上文

**症状**：模型回答与前面对话无关

**可能原因**：
1. Token估算不准确（测试：手动检查Redis中的Token数）
2. 提示词格式问题（查看日志中的"构建的提示词"）
3. 模型本身的能力限制

**解决**：
1. 增加 `getRecentContext()` 中的轮数（从3轮改5轮）
2. 检查 `estimateTokens()` 的计算逻辑
3. 调整模型参数（temperature, top_p等）

### 问题3：内存占用过高

**症状**：Redis内存持续增长

**排查步骤**：
1. 检查是否有大量过期会话未清理
2. 查看会话大小：`MEMORY USAGE conversation:sessionId:history`
3. 调整配置减少保留轮数或Token限制

**解决**：
```yaml
# 改为更激进的清理
max-turns: 3
max-context-tokens: 1000
session-ttl-minutes: 10
```

## 📈 性能建议

### 对于高并发场景

```yaml
langchain4j:
  conversation:
    max-turns: 3                    # 减少保留轮数
    max-context-tokens: 1000        # 减少Token限制
    session-ttl-minutes: 10         # 更快清理过期会话
```

### 对于深度对话场景

```yaml
langchain4j:
  conversation:
    max-turns: 10
    max-context-tokens: 4000
    session-ttl-minutes: 60
```

## 🎓 理解工作原理

### 对话流程图

```
用户输入
  ↓
获取sessionId（前端生成）
  ↓
AiController.askStream()
  ↓
从Redis获取最近3轮对话 ← 上下文记忆
  ↓
构建增强提示词：
  ├─ 系统提示
  ├─ 对话历史（最近3轮）
  ├─ 知识库搜索结果
  └─ 当前用户问题
  ↓
调用流式模型
  ↓
接收流式响应
  ↓
保存完整回答到Redis ← 会话记忆
  ↓
发送给前端
```

### Token消耗示例

```
假设：
- 用户第一问：100 tokens
- AI第一答：200 tokens
- 用户第二问：100 tokens
- AI第二答：200 tokens
- 用户第三问：100 tokens

当前Token计数：700 tokens
max-context-tokens: 2000

安全余量：2000 - 700 = 1300 tokens（足以处理下一轮）
```

## ✨ 下一步优化

完成基础实现后，可以考虑：

1. **持久化**：将会话历史保存到MySQL
2. **会话管理**：添加列出所有会话、恢复会话等API
3. **智能总结**：对很长的对话进行总结而不是完全删除
4. **版本管理**：保存会话快照，支持回滚
5. **跨会话搜索**：在历史会话中搜索信息

## 📞 获取帮助

遇到问题？

1. 查看日志：`tail -f logs/app.log` 或 IDE控制台
2. 检查Redis：`redis-cli KEYS conversation:*`
3. 查看完整文档：`CONVERSATION_MEMORY_IMPLEMENTATION.md`
4. 调试API：使用Postman导入测试集合

## ✅ 总结

通过以上步骤，你应该能够：
- ✅ 理解会话记忆的工作原理
- ✅ 验证功能是否正常运行
- ✅ 在生产环境中配置参数
- ✅ 排查常见问题

祝使用愉快！🎉
