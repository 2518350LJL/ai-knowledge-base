# 会话记忆功能实现指南

## 概述

已成功实现轻量级会话记忆功能，允许AI模型在多轮对话中保持上下文理解能力。配置为5轮对话、2000Token上限、15分钟会话TTL。

## 实现架构

```
前端 (sessionId生成)
    ↓
AiController (接收请求，包含sessionId)
    ↓
AiService (调用ChatMemoryStore管理会话)
    ↓
ChatMemoryStore (Redis存储对话历史)
    ↓
Redis (实际数据存储)
```

## 核心组件

### 1. SessionMessage (会话消息实体)
**文件**: `src/main/java/com/kb/demo/entity/SessionMessage.java`

用于表示对话中的每条消息：
```java
- role: "user" 或 "assistant"
- content: 消息内容
- timestamp: 消息时间戳
- estimateTokens(): 估算Token数量
```

**Token估算逻辑**：
- 汉字：1个字 = 1个Token
- 英文：4个字 = 1个Token
- 最少10个Token（防止小消息被过度修剪）

### 2. ChatMemoryStore (会话记忆存储服务)
**文件**: `src/main/java/com/kb/demo/service/ChatMemoryStore.java`

核心服务，管理Redis中的会话对话历史。

**主要方法**：

| 方法 | 用途 | 参数 |
|------|------|------|
| `addMessage()` | 添加消息到会话 | sessionId, SessionMessage |
| `getMessages()` | 获取会话的所有消息 | sessionId |
| `getLastNTurns()` | 获取最近N轮对话 | sessionId, N |
| `getRecentContext()` | 获取最近3轮对话（用于提示词） | sessionId |
| `clear()` | 清除会话 | sessionId |
| `sessionExists()` | 检查会话是否存在 | sessionId |
| `getMetadata()` | 获取会话元数据 | sessionId |

**Redis存储结构**：

```redis
# 对话历史列表
conversation:{sessionId}:history
  ├─ [0] = SessionMessage(user, content1, timestamp1)
  ├─ [1] = SessionMessage(assistant, content2, timestamp2)
  └─ [n] = ...

# 会话元数据
conversation:{sessionId}:metadata
  ├─ lastUpdatedAt = 时间戳
  ├─ totalMessages = 消息总数
  ├─ totalTurns = 轮数
  └─ currentTokenCount = 当前Token数
```

**过滤策略**（自动应用）：

1. **轮数限制**: 超过5轮（10条消息）时，保留最新的5轮
2. **Token限制**: 总Token超过2000时，移除最旧的消息直到满足限制
3. **TTL过期**: 15分钟无活动后自动清理

### 3. AiService (改进的AI服务)
**文件**: `src/main/java/com/kb/demo/service/AiService.java`

**关键改进**：

#### a) 集成ChatMemoryStore
```java
@Autowired
private ChatMemoryStore chatMemoryStore;
```

#### b) 改进的askQuestionStream方法
```
流程：
1. 检查缓存（答案缓存）
2. 获取向量检索结果
3. 获取最近3轮对话历史 ← 新增
4. 构建增强的提示词（包含历史） ← 新增
5. 调用流式模型
6. 完成后，保存用户问题和AI回答到会话记忆 ← 新增
```

#### c) buildEnhancedPrompt方法（新增）
构建包含对话历史的提示词：

```
系统提示
┌─────────────────────┐
│【对话历史】         │
│用户：...           │
│助手：...           │
│...（最近3轮）      │
└─────────────────────┘
┌─────────────────────┐
│【相关知识库信息】   │
│文档1：...          │
│文档2：...          │
└─────────────────────┘
┌─────────────────────┐
│【当前问题】         │
│用户：...           │
└─────────────────────┘
回答指引
```

#### d) 改进的clearSessionCache方法
```java
清除同时包括：
1. 答案缓存（ai:answer:*)
2. 会话记忆（conversation:*)
```

#### e) 新增getSessionInfo方法
返回会话的详细信息，用于调试和监控。

### 4. AiController (REST接口)
**文件**: `src/main/java/com/kb/demo/controller/AiController.java`

**新增接口**：

```
GET /api/ai/session/{sessionId}
```

返回会话的详细信息：
```json
{
  "sessionId": "session-xxx",
  "exists": true,
  "messageCount": 6,
  "turns": 3,
  "metadata": {
    "lastUpdatedAt": 1699xxx,
    "totalMessages": 6,
    "totalTurns": 3,
    "currentTokenCount": 1543
  },
  "messages": [...]
}
```

## 配置参数

**文件**: `src/main/resources/application.yml`

```yaml
langchain4j:
  conversation:
    max-turns: 5                    # 最大5轮对话
    max-context-tokens: 2000        # 最多2000个Token
    session-ttl-minutes: 15         # 15分钟后过期
    enable-persistence: false       # 不持久化到数据库
```

## 使用流程

### 前端流程（无需修改）

```typescript
// ChatComponent.vue已支持
const sessionId = ref(`session-${Date.now()}`);

// 发送问题时自动传递sessionId
await aiApi.askQuestionStream(
  question,
  sessionId.value,  // ← 会话ID
  onMessage,
  onComplete,
  selectedModel.value
);
```

### 后端流程（已实现）

```
第1次问答：
  用户问 → 模型回答 → 保存到Redis（conversation:session-xxx:history）

第2次问答：
  1. 从Redis获取最近3轮对话
  2. 构建包含历史的提示词
  3. 模型基于历史上下文回答
  4. 保存用户问和AI答

...以此类推，最多保留5轮
```

## 工作示例

### 示例对话

```
【用户】我是一个Python开发者
↓ 保存：SessionMessage("user", "我是一个Python开发者")
↓ 保存：SessionMessage("assistant", "很好，我是你的AI助手...")

【用户】推荐我一些学习资源
↓ 获取历史：["用户：我是Python开发者", "助手：..."]
↓ 构建提示词包含此历史
↓ 模型理解上文，回答："基于你是Python开发者，我推荐...")
↓ 保存：SessionMessage("user", "推荐我一些学习资源")
↓ 保存：SessionMessage("assistant", "基于你是Python开发者...")

【用户】能否详细解释第一个资源？
↓ 获取历史：[前2轮完整历史]
↓ 构建提示词包含此历史
↓ 模型理解"第一个资源"是什么
↓ 正确回答...
```

## Redis监控命令

```bash
# 查看会话历史
redis-cli LRANGE conversation:session-xxx:history 0 -1

# 查看会话元数据
redis-cli HGETALL conversation:session-xxx:metadata

# 查看所有会话
redis-cli KEYS conversation:*:history

# 清除特定会话
redis-cli DEL conversation:session-xxx:history conversation:session-xxx:metadata

# 监听实时更新
redis-cli MONITOR
```

## 性能指标

| 指标 | 值 | 说明 |
|------|-----|------|
| 消息保留数 | 10条 | 5轮对话 × 2 |
| Token限制 | 2000 | 轻量级设置 |
| 会话TTL | 15分钟 | 自动过期清理 |
| 提示词上下文 | 最近3轮 | 平衡记忆和Token |
| 平均消息大小 | ~500 bytes | JSON序列化后 |
| 单个会话最大占用 | ~10KB | 10条消息+元数据 |

## 故障排查

### 问题：会话记忆不生效

**检查清单**：
1. ✅ 确认Redis已启动且可连接
2. ✅ 查看日志中的"会话记忆已更新"信息
3. ✅ 用`redis-cli`检查数据是否写入
4. ✅ 检查sessionId是否一致

### 问题：Token限制不生效

**原因**：消息过长导致单条消息超过2000Token。

**解决**：`estimateTokens()`方法可以调整。

### 问题：内存占用过高

**原因**：会话未清理。

**解决**：
1. 检查Redis中是否有大量过期会话
2. 调整`session-ttl-minutes`降低TTL
3. 调整`max-turns`减少保留轮数

## 后续扩展方向

### 升级到标准级（进阶）

配置改为：
```yaml
langchain4j:
  conversation:
    max-turns: 10                   # 10轮对话
    max-context-tokens: 4000        # 4000 Token
    session-ttl-minutes: 30         # 30分钟
    enable-persistence: true        # 持久化到MySQL
```

### 升级到企业级（高级）

1. 添加数据库持久化
2. 集成分布式锁（Redis Lua脚本）
3. 实现会话归档策略
4. 添加完整的会话管理API
5. 实现会话搜索和恢复功能

## 技术总结

✅ **已实现**：
- 轻量级Redis存储
- Token计算和限制
- 自动会话清理
- 历史上下文融合
- 多轮对话支持

🚀 **架构优势**：
- 零依赖（不需要额外库）
- 高性能（Redis操作）
- 易于扩展（可添加持久化）
- 内存高效（轻量级配置）

## 总结

该实现提供了一个简单而有效的会话记忆机制，允许AI模型在多轮对话中维持上下文，同时保持轻量级的资源占用。所有改动都向后兼容，现有功能不受影响。
