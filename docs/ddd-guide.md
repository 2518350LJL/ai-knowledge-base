# DDD领域驱动设计详解

## 一、DDD概述

### 1.1 什么是DDD

领域驱动设计（Domain-Driven Design，简称DDD）是一种软件开发方法，它强调以业务领域为核心，通过与领域专家的紧密合作，创建一个共享的领域模型，并将这个模型作为软件设计的基础。DDD由Eric Evans在2003年提出，旨在解决复杂业务领域的软件设计问题。

### 1.2 DDD的核心思想

DDD的核心思想是将复杂的业务领域划分为多个限界上下文（Bounded Context），在每个上下文中建立统一的领域模型，并通过通用语言（Ubiquitous Language）确保开发团队和业务专家之间的沟通一致性。

### 1.3 DDD的价值

1. **应对复杂性**：通过领域模型和限界上下文，有效管理业务复杂性
2. **提高沟通效率**：通用语言使技术人员和业务人员使用一致的术语
3. **增强可维护性**：清晰的领域边界和模型使系统更易于理解和修改
4. **促进业务创新**：深度理解业务领域，有助于发现创新机会

## 二、DDD核心概念

### 2.1 通用语言（Ubiquitous Language）

通用语言是DDD的基石，是开发团队和业务专家共享的术语体系。它贯穿于整个开发过程，从需求分析到代码实现。

**特点**：
- 精确无歧义
- 团队共享
- 贯穿始终
- 体现在代码中

**示例**：
在AI知识库项目中，"文档"、"分类"、"标签"、"版本"等都是通用语言的一部分，它们在业务讨论和代码实现中保持一致。

### 2.2 领域模型（Domain Model）

领域模型是对业务领域的抽象和简化，包含了业务的核心概念、规则和流程。

**组成要素**：
- 实体（Entity）：具有唯一标识的对象
- 值对象（Value Object）：描述性的不可变对象
- 聚合（Aggregate）：数据修改的单元
- 领域服务（Domain Service）：不属于实体或值对象的业务逻辑
- 仓储（Repository）：聚合的持久化和检索抽象

### 2.3 限界上下文（Bounded Context）

限界上下文是一个特定的边界，在这个边界内，领域模型是统一和一致的。不同的限界上下文可能有不同的模型和规则。

**作用**：
- 划分系统边界
- 隔离复杂性
- 保持模型一致性
- 支持团队协作

### 2.4 战略设计

DDD的战略设计关注系统的高层结构和模块划分，主要包括：

1. **限界上下文映射**：定义不同上下文之间的关系
2. **上下文映射模式**：如共享内核、客户/供应商、防腐层等
3. **大泥球**：识别和避免系统边界不清晰的情况

### 2.5 战术设计

DDD的战术设计关注单个限界上下文内的实现细节，主要包括：

1. **聚合设计**：定义聚合根、实体和值对象
2. **领域事件**：记录领域中的重要业务事件
3. **应用服务**：协调领域对象完成业务用例
4. **领域服务**：实现不属于特定实体的业务逻辑

## 三、DDD分层架构

### 3.1 经典四层架构

DDD通常采用分层架构，常见的四层架构包括：

1. **表现层（Presentation Layer）**：
   - 负责用户界面和外部接口
   - 处理HTTP请求和响应
   - 数据转换和验证

2. **应用层（Application Layer）**：
   - 协调领域对象完成业务用例
   - 事务管理和安全控制
   - 调用领域服务和基础设施服务

3. **领域层（Domain Layer）**：
   - 包含领域模型和业务规则
   - 实体、值对象、聚合、领域服务
   - 领域事件定义和处理

4. **基础设施层（Infrastructure Layer）**：
   - 提供技术支持
   - 数据持久化、外部服务集成
   - 通用技术组件

### 3.2 六边形架构（端口适配器架构）

六边形架构是DDD的另一种架构模式，强调将业务逻辑与技术实现分离：

- **核心**：领域模型和业务逻辑
- **端口**：定义系统与外部交互的接口
- **适配器**：实现端口接口，连接具体技术

## 四、DDD在AI知识库项目中的应用

### 4.1 项目整体架构分析

AI知识库项目采用了基于DDD思想的分层架构，具体体现在：

#### 4.1.1 表现层（Presentation Layer）

**位置**：`controller` 包

**职责**：处理HTTP请求和响应，暴露RESTful API接口

**核心组件**：
- `AiController`：提供AI问答接口，支持普通请求和流式响应
- `DocumentController`：文档管理CRUD接口
- `VectorSearchController`：向量搜索接口
- 其他控制器：文档分类、标签、版本等管理接口

**特点**：
- 使用`@RestController`注解标识控制器
- 支持CORS跨域访问
- 提供RESTful风格的API
- 支持流式响应(SSE)用于AI对话场景

#### 4.1.2 应用层（Application Layer）

**位置**：`service` 包

**职责**：实现业务逻辑，协调领域对象完成业务功能

**核心组件**：
- `AiService`：AI问答服务，集成向量检索和LLM
- `DocumentService`：文档管理业务逻辑
- `VectorSearchService`：向量检索服务
- `FileParseService`：文件解析服务
- `ModelFactory`：AI模型工厂

**特点**：
- 使用`@Service`注解标识服务类
- 实现复杂的业务逻辑
- 协调多个领域对象和外部服务
- 处理事务和数据一致性
- 集成AI模型和向量检索

#### 4.1.3 领域层（Domain Layer）

**位置**：`entity` 和 `repository` 包

**职责**：定义领域模型、业务规则和数据访问接口

**核心组件**：
- `Document`：文档实体，包含标题、内容、分类、标签等
- `DocumentCategory`：文档分类实体
- `DocumentTag`：文档标签实体
- `DocumentVersion`：文档版本实体
- `DocumentChunk`：文档分块实体
- 各种关联实体：DocumentCategoryRelation, DocumentTagRelation

**仓库接口**：
- `DocumentRepository`：文档数据访问接口
- 其他仓库接口：分类、标签、版本等数据访问

**特点**：
- 使用JPA注解定义实体和关系映射
- 使用`@Repository`注解标识仓库接口
- 定义领域对象的核心属性和关系
- 封装数据访问逻辑

#### 4.1.4 基础设施层（Infrastructure Layer）

**位置**：`config` 包和外部资源

**职责**：提供技术支持，如配置、外部服务集成等

**核心组件**：
- `ModelConfig`：AI模型配置
- `RedisConfig`：Redis配置
- `JpaConfig`：JPA配置
- `CorsConfig`：跨域配置

**外部资源**：
- MySQL数据库
- Redis缓存
- Elasticsearch搜索引擎
- AI模型服务(Qwen、DeepSeek、Kimi、Ollama等)

#### 4.1.5 数据传输层（Data Transfer Layer）

**位置**：`dto` 包

**职责**：定义数据传输对象，用于层间数据传递

**核心组件**：
- `DocumentCreateDTO`：文档创建DTO
- `DocumentCategoryDTO`：文档分类DTO
- `DocumentTagDTO`：文档标签DTO

### 4.2 限界上下文划分

在AI知识库项目中，可以识别出以下几个限界上下文：

1. **文档管理上下文**：
   - 负责文档的创建、更新、删除和查询
   - 包含文档元数据管理、分类和标签管理
   - 核心聚合：Document、DocumentCategory、DocumentTag

2. **版本控制上下文**：
   - 负责文档版本管理
   - 记录文档变更历史
   - 核心聚合：DocumentVersion

3. **向量检索上下文**：
   - 负责文档向量化存储和检索
   - 处理文档分块和相似度计算
   - 核心聚合：DocumentChunk

4. **AI问答上下文**：
   - 负责AI问答功能
   - 集成多种AI模型
   - 核心领域服务：AiService

### 4.3 领域模型分析

#### 4.3.1 文档聚合（Document Aggregate）

**聚合根**：Document

**实体**：
- Document：文档实体，包含标题、内容、文件类型等基本信息
- DocumentChunk：文档分块实体，用于向量化存储

**值对象**：
- 文档元数据（如创建时间、更新时间等）
- 文件类型信息

**聚合边界**：
- Document聚合包含Document实体及其关联的DocumentChunk集合
- 通过DocumentRepository进行持久化和检索
- 所有对Document及其关联对象的修改必须通过聚合根进行

**业务规则**：
- 文档必须有标题和内容
- 文档可以关联多个分类和标签
- 文档内容变更时自动创建新版本
- 文档分块基于内容自动生成

#### 4.3.2 分类聚合（Category Aggregate）

**聚合根**：DocumentCategory

**实体**：
- DocumentCategory：文档分类实体
- DocumentCategoryRelation：文档分类关系实体

**值对象**：
- 分类名称
- 分类描述

**业务规则**：
- 分类名称必须唯一
- 文档可以关联多个分类
- 支持层级分类结构

#### 4.3.3 标签聚合（Tag Aggregate）

**聚合根**：DocumentTag

**实体**：
- DocumentTag：文档标签实体
- DocumentTagRelation：文档标签关系实体

**值对象**：
- 标签名称
- 标签颜色

**业务规则**：
- 标签名称必须唯一
- 文档可以关联多个标签
- 标签可以重复使用

### 4.4 领域服务分析

#### 4.4.1 文档向量化服务

```java
@Service
public class DocumentVectorizationService {
    
    @Autowired
    private EmbeddingModel embeddingModel;
    
    @Autowired
    private DocumentChunkService documentChunkService;
    
    /**
     * 将文档内容向量化
     * @param document 文档对象
     * @return 向量化后的文档分块列表
     */
    public List<DocumentChunk> vectorizeDocument(Document document) {
        // 1. 将文档内容分割成块
        List<String> chunks = splitDocumentContent(document.getContent());
        
        // 2. 对每个文本块进行向量化
        List<DocumentChunk> documentChunks = new ArrayList<>();
        for (int i = 0; i < chunks.size(); i++) {
            String chunkText = chunks.get(i);
            Response<AiMessage> response = embeddingModel.embed(chunkText);
            float[] vector = response.content().vector();
            
            // 3. 创建文档分块对象
            DocumentChunk chunk = new DocumentChunk();
            chunk.setDocument(document);
            chunk.setChunkIndex(i);
            chunk.setContent(chunkText);
            chunk.setVector(vector);
            
            documentChunks.add(chunk);
        }
        
        // 4. 保存文档分块
        return documentChunkService.saveChunks(documentChunks);
    }
    
    /**
     * 将文档内容分割成块
     * @param content 文档内容
     * @return 文本块列表
     */
    private List<String> splitDocumentContent(String content) {
        // 实现文档内容分块逻辑
        // 可以基于段落、句子或固定长度进行分块
        // ...
    }
}
```

#### 4.4.2 AI问答服务

```java
@Service
public class AiQuestionAnsweringService {
    
    @Autowired
    private ChatLanguageModel chatLanguageModel;
    
    @Autowired
    private VectorSearchService vectorSearchService;
    
    /**
     * 基于知识库回答问题
     * @param question 用户问题
     * @return AI回答
     */
    public String answerQuestion(String question) {
        // 1. 将问题向量化
        Response<AiMessage> questionResponse = embeddingModel.embed(question);
        float[] questionVector = questionResponse.content().vector();
        
        // 2. 检索相关文档分块
        List<DocumentChunk> relevantChunks = vectorSearchService.searchSimilarChunks(questionVector, 5);
        
        // 3. 构建提示词
        String prompt = buildPrompt(relevantChunks, question);
        
        // 4. 调用AI模型生成回答
        return chatLanguageModel.generate(prompt);
    }
    
    /**
     * 构建提示词
     * @param chunks 相关文档分块
     * @param question 用户问题
     * @return 提示词
     */
    private String buildPrompt(List<DocumentChunk> chunks, String question) {
        StringBuilder context = new StringBuilder();
        for (DocumentChunk chunk : chunks) {
            context.append(chunk.getContent()).append("\n");
        }
        
        return String.format(
            "基于以下上下文信息回答问题。如果上下文中没有相关信息，请诚实地说明。\n\n上下文：\n%s\n\n问题：%s",
            context.toString(),
            question
        );
    }
}
```

### 4.5 领域事件

#### 4.5.1 文档创建事件

```java
public class DocumentCreatedEvent {
    private final Long documentId;
    private final String title;
    private final LocalDateTime createdAt;
    
    public DocumentCreatedEvent(Long documentId, String title, LocalDateTime createdAt) {
        this.documentId = documentId;
        this.title = title;
        this.createdAt = createdAt;
    }
    
    // Getters...
}
```

#### 4.5.2 文档更新事件

```java
public class DocumentUpdatedEvent {
    private final Long documentId;
    private final String oldTitle;
    private final String newTitle;
    private final LocalDateTime updatedAt;
    
    public DocumentUpdatedEvent(Long documentId, String oldTitle, String newTitle, LocalDateTime updatedAt) {
        this.documentId = documentId;
        this.oldTitle = oldTitle;
        this.newTitle = newTitle;
        this.updatedAt = updatedAt;
    }
    
    // Getters...
}
```

### 4.6 仓储模式实现

#### 4.6.1 文档仓储接口

```java
@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {
    
    /**
     * 根据标题搜索文档（不区分大小写）
     * @param title 标题关键词
     * @return 匹配的文档列表
     */
    List<Document> findByTitleContainingIgnoreCase(String title);
    
    /**
     * 根据内容搜索文档（不区分大小写）
     * @param content 内容关键词
     * @return 匹配的文档列表
     */
    List<Document> findByContentContainingIgnoreCase(String content);
    
    /**
     * 根据分类ID查找文档
     * @param categoryId 分类ID
     * @return 匹配的文档列表
     */
    @Query("SELECT DISTINCT d FROM Document d JOIN d.categoryRelations cr WHERE cr.category.id = :categoryId")
    List<Document> findByCategoryId(@Param("categoryId") Long categoryId);
    
    /**
     * 高级搜索：根据标题、内容、分类、标签和文件类型进行搜索
     * @param title 标题关键词
     * @param content 内容关键词
     * @param categoryIds 分类ID列表
     * @param tagIds 标签ID列表
     * @param fileType 文件类型
     * @param startDate 开始时间
     * @param endDate 结束时间
     * @param pageable 分页参数
     * @return 匹配的文档分页列表
     */
    @Query("SELECT DISTINCT d FROM Document d " +
           "LEFT JOIN d.categoryRelations cr " +
           "LEFT JOIN d.tagRelations tr " +
           "WHERE (:title IS NULL OR :title = '' OR LOWER(d.title) LIKE LOWER(CONCAT('%', :title, '%'))) " +
           "AND (:content IS NULL OR :content = '' OR LOWER(d.content) LIKE LOWER(CONCAT('%', :content, '%'))) " +
           "AND (:categoryIds IS NULL OR cr.category.id IN :categoryIds) " +
           "AND (:tagIds IS NULL OR tr.tag.id IN :tagIds) " +
           "AND (:fileType IS NULL OR :fileType = '' OR d.fileType = :fileType) " +
           "AND (:startDate IS NULL OR d.createdAt >= :startDate) " +
           "AND (:endDate IS NULL OR d.createdAt <= :endDate)")
    Page<Document> advancedSearch(
        @Param("title") String title,
        @Param("content") String content,
        @Param("categoryIds") List<Long> categoryIds,
        @Param("tagIds") List<Long> tagIds,
        @Param("fileType") String fileType,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        Pageable pageable
    );
}
```

#### 4.6.2 向量搜索仓储接口

```java
@Repository
public interface VectorSearchRepository {
    
    /**
     * 保存文档向量
     * @param documentId 文档ID
     * @param chunks 文档分块向量列表
     */
    void saveDocumentVectors(Long documentId, List<DocumentChunk> chunks);
    
    /**
     * 搜索相似向量
     * @param queryVector 查询向量
     * @param topK 返回结果数量
     * @return 相似文档分块列表
     */
    List<DocumentChunk> searchSimilarVectors(float[] queryVector, int topK);
    
    /**
     * 删除文档向量
     * @param documentId 文档ID
     */
    void deleteDocumentVectors(Long documentId);
}
```

## 五、DDD实施指南

### 5.1 DDD实施步骤

1. **领域探索**：
   - 与领域专家合作
   - 识别核心领域和子域
   - 建立通用语言

2. **战略设计**：
   - 划分限界上下文
   - 定义上下文映射
   - 识别聚合和实体

3. **战术设计**：
   - 设计领域模型
   - 实现聚合、实体和值对象
   - 定义仓储和领域服务

4. **代码实现**：
   - 按照分层架构组织代码
   - 实现领域模型和业务逻辑
   - 编写测试验证业务规则

5. **持续演进**：
   - 根据反馈调整模型
   - 重构代码保持一致性
   - 持续与领域专家沟通

### 5.2 DDD最佳实践

1. **通用语言维护**：
   - 创建术语表
   - 定期评审和更新
   - 确保代码与术语一致

2. **聚合设计原则**：
   - 小聚合原则
   - 聚合间通过ID引用
   - 保持聚合一致性边界
   - 通过领域事件最终一致

3. **仓储设计原则**：
   - 仓储模拟集合
   - 以聚合根为单位
   - 封装持久化细节
   - 使用工厂创建复杂聚合

4. **领域服务设计**：
   - 无状态服务
   - 明确职责边界
   - 避免贫血模型
   - 遵循单一职责原则

### 5.3 DDD常见陷阱

1. **过度设计**：
   - 不要为简单问题使用复杂模式
   - 根据实际需求选择合适的DDD元素
   - 避免过早优化

2. **技术驱动**：
   - 避免让技术决策主导领域设计
   - 先理解业务再考虑技术实现
   - 保持领域模型的纯粹性

3. **缺乏领域专家参与**：
   - 确保领域专家全程参与
   - 定期组织领域建模工作坊
   - 建立有效的沟通机制

4. **忽视演进**：
   - 领域模型需要持续演进
   - 定期重构保持模型健康
   - 拥抱变化适应新需求

## 六、DDD与微服务

### 6.1 DDD与微服务的关系

DDD为微服务架构提供了理论指导，微服务是DDD战略设计的自然实现：

1. **限界上下文与微服务**：
   - 每个限界上下文可以对应一个或多个微服务
   - 微服务边界与限界上下文边界保持一致
   - 避免微服务间过度耦合

2. **聚合与数据一致性**：
   - 聚合内部强一致性
   - 聚合之间最终一致性
   - 通过领域事件实现跨服务协调

3. **领域事件与事件驱动**：
   - 领域事件驱动微服务间通信
   - 实现松耦合的异步协作
   - 支持事件溯源模式

### 6.2 微服务拆分策略

基于DDD的微服务拆分策略：

1. **按限界上下文拆分**：
   - 每个限界上下文对应一个微服务
   - 保持业务边界清晰
   - 减少服务间通信

2. **按业务能力拆分**：
   - 识别核心业务能力
   - 每个能力对应一个微服务
   - 支持独立部署和扩展

3. **按数据所有权拆分**：
   - 每个微服务拥有自己的数据
   - 避免跨服务的数据访问
   - 通过API共享数据

### 6.3 跨限界上下文集成

1. **防腐层（Anti-Corruption Layer）**：
   - 保护限界上下文不受外部模型影响
   - 转换外部模型为内部模型
   - 隔离外部变化

2. **开放主机服务（Open Host Service）**：
   - 定义清晰的公共服务接口
   - 使用标准协议和数据格式
   - 提供完整的API文档

3. **共享内核（Shared Kernel）：
   - 识别共同模型和规则
   - 共享最小化核心部分
   - 保持同步更新

## 七、DDD实战案例

### 7.1 电商领域模型

#### 7.1.1 限界上下文划分

1. **商品上下文**：
   - 商品信息管理
   - 分类和属性管理
   - 库存管理

2. **订单上下文**：
   - 订单创建和管理
   - 订单状态流转
   - 支付处理

3. **用户上下文**：
   - 用户信息管理
   - 地址管理
   - 会员管理

4. **促销上下文**：
   - 优惠券管理
   - 活动管理
   - 规则引擎

#### 7.1.2 订单聚合设计

```java
@Entity
public class Order {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Embedded
    private OrderNumber orderNumber;
    
    @Embedded
    private Money totalAmount;
    
    @Enumerated(EnumType.STRING)
    private OrderStatus status;
    
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items;
    
    @Embedded
    private ShippingAddress shippingAddress;
    
    @Embedded
    private PaymentInfo paymentInfo;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
    
    // 业务方法
    
    /**
     * 确认订单
     */
    public void confirm() {
        if (status != OrderStatus.PENDING) {
            throw new OrderStatusException("只有待确认状态的订单才能确认");
        }
        
        status = OrderStatus.CONFIRMED;
        
        // 发布领域事件
        DomainEventPublisher.publish(new OrderConfirmedEvent(id));
    }
    
    /**
     * 支付订单
     * @param paymentMethod 支付方式
     */
    public void pay(PaymentMethod paymentMethod) {
        if (status != OrderStatus.CONFIRMED) {
            throw new OrderStatusException("只有已确认状态的订单才能支付");
        }
        
        status = OrderStatus.PAID;
        paymentInfo = new PaymentInfo(paymentMethod, LocalDateTime.now());
        
        // 发布领域事件
        DomainEventPublisher.publish(new OrderPaidEvent(id, totalAmount));
    }
    
    /**
     * 发货
     * @param trackingNumber 物流单号
     */
    public void ship(String trackingNumber) {
        if (status != OrderStatus.PAID) {
            throw new OrderStatusException("只有已支付状态的订单才能发货");
        }
        
        status = OrderStatus.SHIPPED;
        
        // 发布领域事件
        DomainEventPublisher.publish(new OrderShippedEvent(id, trackingNumber));
    }
    
    /**
     * 计算订单总金额
     * @return 总金额
     */
    public Money calculateTotalAmount() {
        Money total = Money.ZERO;
        for (OrderItem item : items) {
            total = total.add(item.getSubtotal());
        }
        return total;
    }
    
    /**
     * 添加订单项
     * @param productId 商品ID
     * @param productName 商品名称
     * @param unitPrice 单价
     * @param quantity 数量
     */
    public void addItem(Long productId, String productName, Money unitPrice, int quantity) {
        if (status != OrderStatus.PENDING) {
            throw new OrderStatusException("只有待确认状态的订单才能添加商品");
        }
        
        OrderItem item = new OrderItem(productId, productName, unitPrice, quantity);
        items.add(item);
        
        // 重新计算总金额
        totalAmount = calculateTotalAmount();
    }
}
```

### 7.2 AI知识库领域模型

#### 7.2.1 文档聚合重构

基于DDD原则，我们可以对Document聚合进行重构，增强其领域行为：

```java
@Entity
public class Document {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String title;
    
    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;
    
    @Column(name = "current_version")
    private Integer currentVersion;
    
    @Column(name = "file_type")
    private String fileType;
    
    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<DocumentVersion> versions;
    
    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnore
    private List<DocumentChunk> chunks;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
    
    // 业务方法
    
    /**
     * 更新文档内容
     * @param newTitle 新标题
     * @param newContent 新内容
     * @param updatedBy 更新人
     * @return 新版本号
     */
    public Integer updateContent(String newTitle, String newContent, String updatedBy) {
        // 检查是否有实际变更
        if (Objects.equals(this.title, newTitle) && Objects.equals(this.content, newContent)) {
            return this.currentVersion;
        }
        
        // 保存旧内容用于版本记录
        String oldTitle = this.title;
        String oldContent = this.content;
        
        // 更新内容
        this.title = newTitle;
        this.content = newContent;
        
        // 创建新版本
        this.currentVersion = this.currentVersion != null ? this.currentVersion + 1 : 1;
        DocumentVersion version = new DocumentVersion(
            this.currentVersion, 
            oldTitle, 
            oldContent, 
            generateChangeSummary(oldTitle, oldContent, newTitle, newContent),
            updatedBy
        );
        this.versions.add(version);
        
        // 发布领域事件
        DomainEventPublisher.publish(new DocumentUpdatedEvent(id, oldTitle, newTitle));
        
        return this.currentVersion;
    }
    
    /**
     * 生成变更摘要
     */
    private String generateChangeSummary(String oldTitle, String oldContent, String newTitle, String newContent) {
        StringBuilder summary = new StringBuilder("文档更新");
        
        if (!Objects.equals(oldTitle, newTitle)) {
            summary.append(" (标题变更)");
        }
        
        if (!Objects.equals(oldContent, newContent)) {
            summary.append(" (内容变更)");
        }
        
        return summary.toString();
    }
    
    /**
     * 创建文档分块
     * @param chunkSize 分块大小
     * @return 文档分块列表
     */
    public List<DocumentChunk> createChunks(int chunkSize) {
        if (chunks != null && !chunks.isEmpty()) {
            // 清除旧分块
            chunks.clear();
        }
        
        List<String> contentChunks = splitContent(content, chunkSize);
        List<DocumentChunk> documentChunks = new ArrayList<>();
        
        for (int i = 0; i < contentChunks.size(); i++) {
            DocumentChunk chunk = new DocumentChunk();
            chunk.setDocument(this);
            chunk.setChunkIndex(i);
            chunk.setContent(contentChunks.get(i));
            documentChunks.add(chunk);
        }
        
        this.chunks = documentChunks;
        
        // 发布领域事件
        DomainEventPublisher.publish(new DocumentChunkedEvent(id, chunks.size()));
        
        return documentChunks;
    }
    
    /**
     * 分割内容
     */
    private List<String> splitContent(String content, int chunkSize) {
        List<String> chunks = new ArrayList<>();
        
        if (content == null || content.isEmpty()) {
            return chunks;
        }
        
        // 简单实现：按字符数分割
        // 实际应用中可以使用更智能的分块算法，如按段落、句子等
        for (int i = 0; i < content.length(); i += chunkSize) {
            int end = Math.min(i + chunkSize, content.length());
            chunks.add(content.substring(i, end));
        }
        
        return chunks;
    }
    
    /**
     * 检查文档是否可以删除
     * @return 是否可以删除
     */
    public boolean canBeDeleted() {
        // 业务规则：已发布的文档不能直接删除，只能归档
        return true; // 简化实现，实际可能有更复杂的规则
    }
}
```

## 八、总结

DDD是一种强大的软件开发方法，特别适用于复杂业务领域的系统设计。它通过领域模型、限界上下文、通用语言等核心概念，帮助开发团队构建更符合业务需求的软件系统。

在AI知识库项目中，DDD的思想体现在：
1. 清晰的分层架构，各层职责明确
2. 良好的领域模型设计，如Document聚合
3. 丰富的领域服务，如向量化服务和AI问答服务
4. 合理的限界上下文划分，如文档管理、版本控制等

通过应用DDD，项目获得了：
- 更好的业务表达力
- 更清晰的系统结构
- 更高的可维护性
- 更强的扩展能力

DDD不是银弹，它需要团队投入时间和精力去理解业务、建立模型、持续演进。但对于复杂系统，DDD带来的长期价值远超初期投入。

最后，DDD的核心是"领域"，技术只是实现手段。我们应该始终聚焦于业务领域，深入理解业务需求，构建真正有价值的软件系统。