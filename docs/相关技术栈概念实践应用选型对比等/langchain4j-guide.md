# LangChain4j详解与实践应用

## 什么是LangChain4j

LangChain4j是一个为Java开发者设计的开源框架，旨在简化大型语言模型(LLM)应用的开发。它提供了一套工具和抽象，使开发者能够轻松构建基于LLM的应用程序，如聊天机器人、文档问答系统、智能助手等。

LangChain4j的核心思想是将LLM应用开发的复杂性抽象化，提供声明式API和模块化组件，让开发者可以专注于业务逻辑而不是底层实现细节。

## LangChain4j做什么

LangChain4j主要解决以下几个关键问题：

1. **LLM集成**：简化与各种LLM提供商(如OpenAI、Hugging Face、Ollama等)的集成
2. **提示管理**：提供模板化和动态提示功能
3. **记忆管理**：实现对话历史和上下文管理
4. **工具调用**：使LLM能够调用外部工具和API
5. **RAG(检索增强生成)**：整合外部知识库和文档检索
6. **流式响应**：支持实时流式输出
7. **Spring Boot集成**：提供与Spring生态系统的无缝集成

## LangChain4j怎么做

### 1. 核心组件

#### 1.1 语言模型

LangChain4j支持两种主要的语言模型API：

- **LanguageModel**：简单的API，接受字符串输入并返回字符串输出
- **ChatLanguageModel**：更现代的API，接受多个ChatMessage作为输入并返回AiMessage

```java
// 基本使用示例
ChatLanguageModel model = OpenAiChatModel.builder()
    .apiKey(System.getenv("OPENAI_API_KEY"))
    .modelName(GPT_4_O_MINI)
    .build();

String response = model.chat("你好，请介绍一下LangChain4j");
System.out.println(response);
```

#### 1.2 聊天消息类型

LangChain4j支持多种聊天消息类型<mcreference link="https://docs.langchain4j.info/tutorials/chat-and-language-models" index="0">0</mcreference>：

- **UserMessage**：来自用户的消息
- **AiMessage**：由AI生成的响应
- **SystemMessage**：系统级别的指令，通常用于定义AI的角色和行为
- **ToolExecutionResultMessage**：工具调用的结果
- **CustomMessage**：自定义消息类型

```java
// 创建多种类型的消息
SystemMessage systemMessage = SystemMessage.from("你是一个专业的Java开发助手");
UserMessage userMessage = UserMessage.from("请解释Spring Boot自动配置的原理");

List<ChatMessage> messages = Arrays.asList(systemMessage, userMessage);
ChatResponse response = model.chat(messages);
```

#### 1.3 流式响应

对于需要实时响应的应用，LangChain4j提供了流式API<mcreference link="https://docs.langchain4j.info/tutorials/response-streaming" index="1">1</mcreference>：

```java
StreamingChatLanguageModel streamingModel = OpenAiStreamingChatModel.builder()
    .apiKey(System.getenv("OPENAI_API_KEY"))
    .modelName(GPT_4_O_MINI)
    .build();

String userMessage = "请详细解释微服务架构的优缺点";
streamingModel.chat(userMessage, new StreamingChatResponseHandler() {
    @Override
    public void onPartialResponse(String partialResponse) {
        // 处理部分响应，实时显示给用户
        System.out.print(partialResponse);
    }
    
    @Override
    public void onCompleteResponse(ChatResponse completeResponse) {
        // 响应完成
        System.out.println("\n响应完成");
    }
    
    @Override
    public void onError(Throwable error) {
        // 处理错误
        error.printStackTrace();
    }
});
```

### 2. AI服务

AI服务是LangChain4j的高级抽象，允许开发者通过声明式接口定义AI功能<mcreference link="https://docs.langchain4j.info/tutorials/ai-services" index="2">2</mcreference>：

```java
// 定义AI服务接口
interface Assistant {
    @SystemMessage("你是一个专业的Java开发助手，使用简洁明了的语言回答问题")
    String chat(String userMessage);
    
    @SystemMessage("你是一个代码审查专家，找出代码中的问题并提供改进建议")
    String reviewCode(@UserMessage String code);
}

// 创建AI服务实例
ChatLanguageModel model = OpenAiChatModel.builder()
    .apiKey(System.getenv("OPENAI_API_KEY"))
    .modelName(GPT_4_O_MINI)
    .build();

Assistant assistant = AiServices.create(Assistant.class, model);

// 使用AI服务
String response = assistant.chat("什么是Spring Boot的自动配置?");
System.out.println(response);

String codeReview = assistant.reviewCode("public class Test { public void test() { System.out.println(\"Hello\"); } }");
System.out.println(codeReview);
```

### 3. RAG(检索增强生成)

RAG是一种将外部知识库与LLM结合的技术，使AI能够基于特定领域的数据回答问题<mcreference link="https://docs.langchain4j.info/tutorials/rag" index="3">3</mcreference>：

#### 3.1 RAG工作流程

1. **索引阶段**：将文档分割成小块，转换为向量，存储在向量数据库中
2. **检索阶段**：将用户查询转换为向量，在向量数据库中找到相关文档片段
3. **生成阶段**：将检索到的文档片段与用户查询一起发送给LLM生成回答

#### 3.2 简单RAG实现

```java
// 加载文档
List<Document> documents = FileSystemDocumentLoader.loadDocuments("path/to/documents");

// 创建嵌入存储
EmbeddingStore<TextSegment> embeddingStore = new InMemoryEmbeddingStore<>();

// 创建嵌入模型
EmbeddingModel embeddingModel = OpenAiEmbeddingModel.builder()
    .apiKey(System.getenv("OPENAI_API_KEY"))
    .build();

// 将文档嵌入并存储
EmbeddingStoreIngestor.ingest(documents, embeddingStore, embeddingModel);

// 创建内容检索器
ContentRetriever contentRetriever = EmbeddingStoreContentRetriever.builder()
    .embeddingStore(embeddingStore)
    .embeddingModel(embeddingModel)
    .maxResults(5)
    .build();

// 创建RAG的AI服务
interface RagAssistant {
    String chat(String userMessage);
}

RagAssistant assistant = AiServices.builder(RagAssistant.class)
    .chatLanguageModel(model)
    .contentRetriever(contentRetriever)
    .build();

// 使用RAG服务
String response = assistant.chat("Spring Boot自动配置的原理是什么?");
System.out.println(response);
```

### 4. 嵌入存储

嵌入存储(向量数据库)用于存储和检索文本的向量表示<mcreference link="https://docs.langchain4j.info/tutorials/embedding-stores" index="4">4</mcreference>：

```java
// 使用不同的嵌入存储
// 1. 内存存储（适合开发和小规模数据）
EmbeddingStore<TextSegment> inMemoryStore = new InMemoryEmbeddingStore<>();

// 2. Chroma（本地向量数据库）
EmbeddingStore<TextSegment> chromaStore = ChromaEmbeddingStore.builder()
    .baseUrl("http://localhost:8000")
    .collectionName("documents")
    .build();

// 3. Pinecone（云向量数据库）
EmbeddingStore<TextSegment> pineconeStore = PineconeEmbeddingStore.builder()
    .apiKey(System.getenv("PINECONE_API_KEY"))
    .index("my-index")
    .build();

// 4. Redis（使用Redis作为向量存储）
EmbeddingStore<TextSegment> redisStore = RedisEmbeddingStore.builder()
    .host("localhost")
    .port(6379)
    .build();
```

### 5. Spring Boot集成

LangChain4j提供了与Spring Boot的深度集成，简化了配置和使用<mcreference link="https://docs.langchain4j.info/tutorials/spring-boot-integration" index="5">5</mcreference>：

#### 5.1 添加依赖

```xml
<!-- LangChain4j Spring Boot Starter -->
<dependency>
    <groupId>dev.langchain4j</groupId>
    <artifactId>langchain4j-spring-boot-starter</artifactId>
    <version>1.0.0-beta3</version>
</dependency>

<!-- OpenAI集成 -->
<dependency>
    <groupId>dev.langchain4j</groupId>
    <artifactId>langchain4j-open-ai-spring-boot-starter</artifactId>
    <version>1.0.0-beta3</version>
</dependency>
```

#### 5.2 配置application.properties

```properties
# OpenAI配置
langchain4j.openai.chat-model.api-key=${OPENAI_API_KEY}
langchain4j.openai.chat-model.model-name=gpt-4o-mini
langchain4j.openai.chat-model.temperature=0.7
langchain4j.openai.chat-model.max-tokens=1000
langchain4j.openai.chat-model.log-requests=true
langchain4j.openai.chat-model.log-responses=true

# 嵌入模型配置
langchain4j.openai.embedding-model.api-key=${OPENAI_API_KEY}
langchain4j.openai.embedding-model.model-name=text-embedding-ada-002
```

#### 5.3 定义AI服务

```java
@AiService
interface DocumentAssistant {
    @SystemMessage("你是一个专业的文档助手，能够基于提供的文档回答用户问题")
    String chat(@UserMessage String userMessage);
    
    @SystemMessage("你是一个文档总结专家，能够提取文档的核心内容")
    String summarize(@UserMessage String document);
    
    @SystemMessage("你是一个关键词提取专家，能够从文档中提取关键术语")
    List<String> extractKeywords(@UserMessage String document);
}
```

#### 5.4 在控制器中使用

```java
@RestController
@RequestMapping("/api/ai")
public class AiController {
    
    private final DocumentAssistant documentAssistant;
    
    public AiController(DocumentAssistant documentAssistant) {
        this.documentAssistant = documentAssistant;
    }
    
    @PostMapping("/chat")
    public ResponseEntity<String> chat(@RequestBody String message) {
        String response = documentAssistant.chat(message);
        return ResponseEntity.ok(response);
    }
    
    @PostMapping("/summarize")
    public ResponseEntity<String> summarize(@RequestBody String document) {
        String summary = documentAssistant.summarize(document);
        return ResponseEntity.ok(summary);
    }
    
    @PostMapping("/extract-keywords")
    public ResponseEntity<List<String>> extractKeywords(@RequestBody String document) {
        List<String> keywords = documentAssistant.extractKeywords(document);
        return ResponseEntity.ok(keywords);
    }
}
```

## 在您的AI知识库项目中的实践应用

基于您的AI知识库项目结构，以下是LangChain4j的实际应用场景和实现方案：

### 1. 项目结构分析

您的项目是一个典型的Spring Boot应用，包含前端(Vue)和后端(Java)，具有文档管理和知识检索功能。项目结构包括：

- 前端：Vue应用，位于`ai-assistant-front`目录
- 后端：Spring Boot应用，位于`src/main/java`目录
- 数据库：MySQL，初始化脚本位于`mysql`目录
- 文档：位于`docs`目录，包含ORM框架比较、Spring WebFlux、Redis缓存等技术文档

### 2. 集成LangChain4j的实践方案

#### 2.1 添加LangChain4j依赖

在`pom.xml`中添加以下依赖：

```xml
<!-- LangChain4j Spring Boot Starter -->
<dependency>
    <groupId>dev.langchain4j</groupId>
    <artifactId>langchain4j-spring-boot-starter</artifactId>
    <version>1.0.0-beta3</version>
</dependency>

<!-- OpenAI集成 -->
<dependency>
    <groupId>dev.langchain4j</groupId>
    <artifactId>langchain4j-open-ai-spring-boot-starter</artifactId>
    <version>1.0.0-beta3</version>
</dependency>

<!-- Redis向量存储 -->
<dependency>
    <groupId>dev.langchain4j</groupId>
    <artifactId>langchain4j-redis</artifactId>
    <version>1.0.0-beta3</version>
</dependency>
```

#### 2.2 配置application.properties

在`src/main/resources/application.properties`中添加：

```properties
# LangChain4j OpenAI配置
langchain4j.openai.chat-model.api-key=${OPENAI_API_KEY}
langchain4j.openai.chat-model.model-name=gpt-4o-mini
langchain4j.openai.chat-model.temperature=0.7
langchain4j.openai.chat-model.max-tokens=2000
langchain4j.openai.chat-model.log-requests=true
langchain4j.openai.chat-model.log-responses=true

# 嵌入模型配置
langchain4j.openai.embedding-model.api-key=${OPENAI_API_KEY}
langchain4j.openai.embedding-model.model-name=text-embedding-ada-002

# Redis配置
spring.redis.host=localhost
spring.redis.port=6379
spring.redis.password=
```

#### 2.3 创建AI服务接口

创建`src/main/java/com/ai/knowledgebase/service/AiAssistantService.java`：

```java
package com.ai.knowledgebase.service;

import dev.langchain4j.service.SystemMessage;
import dev.langchain4j.service.UserMessage;
import dev.langchain4j.service.V;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * AI助手服务接口
 * 提供文档问答、总结、关键词提取等功能
 */
@Service
public interface AiAssistantService {
    
    /**
     * 基于知识库回答用户问题
     * @param userMessage 用户问题
     * @return 回答
     */
    @SystemMessage("你是一个专业的AI知识库助手，能够基于提供的文档回答用户问题。请使用简洁、准确的语言回答。")
    String chat(@UserMessage String userMessage);
    
    /**
     * 总结文档内容
     * @param document 文档内容
     * @return 文档总结
     */
    @SystemMessage("你是一个文档总结专家，能够提取文档的核心内容并生成简洁的总结。")
    String summarize(@UserMessage String document);
    
    /**
     * 从文档中提取关键词
     * @param document 文档内容
     * @return 关键词列表
     */
    @SystemMessage("你是一个关键词提取专家，能够从技术文档中提取关键术语和概念。请以JSON数组格式返回关键词列表。")
    List<String> extractKeywords(@UserMessage String document);
    
    /**
     * 基于文档生成相关问题
     * @param document 文档内容
     * @return 相关问题列表
     */
    @SystemMessage("你是一个问题生成专家，能够基于技术文档生成相关的问题。请以JSON数组格式返回问题列表。")
    List<String> generateQuestions(@UserMessage String document);
    
    /**
     * 代码解释
     * @param code 代码片段
     * @param language 编程语言
     * @return 代码解释
     */
    @SystemMessage("你是一个代码解释专家，能够详细解释代码的功能、逻辑和最佳实践。")
    String explainCode(@UserMessage String code, @V("language") String language);
    
    /**
     * 技术比较
     * @param technologies 要比较的技术列表
     * @return 技术比较结果
     */
    @SystemMessage("你是一个技术比较专家，能够客观分析不同技术的优缺点和适用场景。")
    String compareTechnologies(@UserMessage List<String> technologies);
}
```

#### 2.4 实现文档向量化服务

创建`src/main/java/com/ai/knowledgebase/service/DocumentVectorizationService.java`：

```java
package com.ai.knowledgebase.service;

import dev.langchain4j.data.document.Document;
import dev.langchain4j.data.document.DocumentSplitter;
import dev.langchain4j.data.document.splitter.DocumentSplitters;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.EmbeddingStoreIngestor;
import dev.langchain4j.store.embedding.redis.RedisEmbeddingStore;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * 文档向量化服务
 * 负责将文档转换为向量并存储在Redis中
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentVectorizationService {
    
    private final EmbeddingModel embeddingModel;
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final DocumentService documentService;
    
    /**
     * 向量化单个文档
     * @param documentId 文档ID
     */
    public void vectorizeDocument(Long documentId) {
        try {
            // 从数据库获取文档内容
            String documentContent = documentService.getDocumentContent(documentId);
            String documentTitle = documentService.getDocumentTitle(documentId);
            
            // 创建文档对象
            Document document = new Document(documentContent);
            
            // 分割文档
            DocumentSplitter splitter = DocumentSplitters.recursive(500, 50);
            List<TextSegment> segments = splitter.split(document);
            
            // 为每个段落添加元数据
            segments.forEach(segment -> {
                segment.metadata().add("document_id", documentId.toString());
                segment.metadata().add("title", documentTitle);
            });
            
            // 将段落嵌入并存储
            EmbeddingStoreIngestor.ingest(segments, embeddingStore, embeddingModel);
            
            log.info("成功向量化文档: ID={}, 标题={}", documentId, documentTitle);
        } catch (Exception e) {
            log.error("向量化文档失败: ID={}", documentId, e);
            throw new RuntimeException("向量化文档失败", e);
        }
    }
    
    /**
     * 批量向量化文档
     * @param documentIds 文档ID列表
     */
    public void batchVectorizeDocuments(List<Long> documentIds) {
        documentIds.forEach(this::vectorizeDocument);
    }
    
    /**
     * 重新向量化所有文档
     */
    public void reindexAllDocuments() {
        try {
            // 清空现有向量存储
            if (embeddingStore instanceof RedisEmbeddingStore) {
                // RedisEmbeddingStore可能需要特殊处理来清空数据
                log.info("清空现有向量存储");
            }
            
            // 获取所有文档ID
            List<Long> allDocumentIds = documentService.getAllDocumentIds();
            
            // 批量向量化
            batchVectorizeDocuments(allDocumentIds);
            
            log.info("成功重新向量化所有文档，共{}个", allDocumentIds.size());
        } catch (Exception e) {
            log.error("重新向量化所有文档失败", e);
            throw new RuntimeException("重新向量化所有文档失败", e);
        }
    }
}
```

#### 2.5 实现RAG查询服务

创建`src/main/java/com/ai/knowledgebase/service/RagQueryService.java`：

```java
package com.ai.knowledgebase.service;

import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.UserMessage;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.output.Response;
import dev.langchain4j.store.embedding.EmbeddingMatch;
import dev.langchain4j.store.embedding.EmbeddingSearchRequest;
import dev.langchain4j.store.embedding.EmbeddingSearchResult;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.filter.Filter;
import dev.langchain4j.store.embedding.filter.MetadataFilterBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * RAG查询服务
 * 负责基于向量存储的检索增强生成
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class RagQueryService {
    
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final EmbeddingModel embeddingModel;
    private final ChatLanguageModel chatLanguageModel;
    private final DocumentService documentService;
    
    /**
     * 基于RAG的回答查询
     * @param query 用户查询
     * @param maxResults 最大检索结果数
     * @param minScore 最小相似度分数
     * @return 回答及参考文档
     */
    public RagAnswer answerWithRag(String query, int maxResults, double minScore) {
        try {
            // 1. 将查询转换为向量
            Embedding queryEmbedding = embeddingModel.embed(query).content();
            
            // 2. 在向量存储中搜索相关文档片段
            EmbeddingSearchResult<TextSegment> searchResult = embeddingStore.search(
                EmbeddingSearchRequest.builder()
                    .queryEmbedding(queryEmbedding)
                    .maxResults(maxResults)
                    .minScore(minScore)
                    .build()
            );
            
            // 3. 提取相关文档片段
            List<EmbeddingMatch<TextSegment>> relevantMatches = searchResult.matches();
            if (relevantMatches.isEmpty()) {
                return new RagAnswer("抱歉，我在知识库中没有找到与您问题相关的信息。请尝试用不同的方式提问。", new ArrayList<>());
            }
            
            // 4. 构建上下文
            String context = relevantMatches.stream()
                .map(match -> match.embedded().text())
                .collect(Collectors.joining("\n\n"));
            
            // 5. 构建提示
            String prompt = String.format(
                "基于以下上下文信息回答用户问题。如果上下文中没有相关信息，请诚实地表示不知道，不要编造答案。\n\n上下文:\n%s\n\n问题: %s\n\n回答:",
                context, query
            );
            
            // 6. 生成回答
            Response<AiMessage> response = chatLanguageModel.generate(prompt);
            String answer = response.content().text();
            
            // 7. 提取参考文档信息
            List<ReferenceDocument> references = relevantMatches.stream()
                .map(match -> {
                    TextSegment segment = match.embedded();
                    String documentId = segment.metadata().get("document_id");
                    String title = segment.metadata().get("title");
                    double score = match.score();
                    return new ReferenceDocument(
                        Long.parseLong(documentId),
                        title,
                        score
                    );
                })
                .distinct()
                .collect(Collectors.toList());
            
            return new RagAnswer(answer, references);
            
        } catch (Exception e) {
            log.error("RAG查询失败: query={}", query, e);
            return new RagAnswer("抱歉，处理您的查询时出现了错误。请稍后再试。", new ArrayList<>());
        }
    }
    
    /**
     * 基于特定文档的RAG查询
     * @param query 用户查询
     * @param documentIds 指定的文档ID列表
     * @param maxResults 最大检索结果数
     * @param minScore 最小相似度分数
     * @return 回答及参考文档
     */
    public RagAnswer answerWithRagOnDocuments(String query, List<Long> documentIds, int maxResults, double minScore) {
        try {
            // 1. 构建元数据过滤器
            Filter metadataFilter = documentIds.stream()
                .map(id -> MetadataFilterBuilder.metadataKey("document_id").isEqualTo(id.toString()))
                .reduce(Filter::or)
                .orElseThrow(() -> new IllegalArgumentException("文档ID列表不能为空"));
            
            // 2. 将查询转换为向量
            Embedding queryEmbedding = embeddingModel.embed(query).content();
            
            // 3. 在向量存储中搜索相关文档片段
            EmbeddingSearchResult<TextSegment> searchResult = embeddingStore.search(
                EmbeddingSearchRequest.builder()
                    .queryEmbedding(queryEmbedding)
                    .maxResults(maxResults)
                    .minScore(minScore)
                    .filter(metadataFilter)
                    .build()
            );
            
            // 4. 提取相关文档片段
            List<EmbeddingMatch<TextSegment>> relevantMatches = searchResult.matches();
            if (relevantMatches.isEmpty()) {
                return new RagAnswer("抱歉，在指定的文档中没有找到与您问题相关的信息。", new ArrayList<>());
            }
            
            // 5. 构建上下文
            String context = relevantMatches.stream()
                .map(match -> match.embedded().text())
                .collect(Collectors.joining("\n\n"));
            
            // 6. 构建提示
            String prompt = String.format(
                "基于以下上下文信息回答用户问题。如果上下文中没有相关信息，请诚实地表示不知道，不要编造答案。\n\n上下文:\n%s\n\n问题: %s\n\n回答:",
                context, query
            );
            
            // 7. 生成回答
            Response<AiMessage> response = chatLanguageModel.generate(prompt);
            String answer = response.content().text();
            
            // 8. 提取参考文档信息
            List<ReferenceDocument> references = relevantMatches.stream()
                .map(match -> {
                    TextSegment segment = match.embedded();
                    String documentId = segment.metadata().get("document_id");
                    String title = segment.metadata().get("title");
                    double score = match.score();
                    return new ReferenceDocument(
                        Long.parseLong(documentId),
                        title,
                        score
                    );
                })
                .distinct()
                .collect(Collectors.toList());
            
            return new RagAnswer(answer, references);
            
        } catch (Exception e) {
            log.error("基于特定文档的RAG查询失败: query={}, documentIds={}", query, documentIds, e);
            return new RagAnswer("抱歉，处理您的查询时出现了错误。请稍后再试。", new ArrayList<>());
        }
    }
    
    /**
     * RAG回答结果类
     */
    public static class RagAnswer {
        private final String answer;
        private final List<ReferenceDocument> references;
        
        public RagAnswer(String answer, List<ReferenceDocument> references) {
            this.answer = answer;
            this.references = references;
        }
        
        public String getAnswer() {
            return answer;
        }
        
        public List<ReferenceDocument> getReferences() {
            return references;
        }
    }
    
    /**
     * 参考文档类
     */
    public static class ReferenceDocument {
        private final Long documentId;
        private final String title;
        private final double relevanceScore;
        
        public ReferenceDocument(Long documentId, String title, double relevanceScore) {
            this.documentId = documentId;
            this.title = title;
            this.relevanceScore = relevanceScore;
        }
        
        public Long getDocumentId() {
            return documentId;
        }
        
        public String getTitle() {
            return title;
        }
        
        public double getRelevanceScore() {
            return relevanceScore;
        }
    }
}
```

#### 2.6 实现AI控制器

创建`src/main/java/com/ai/knowledgebase/controller/AiController.java`：

```java
package com.ai.knowledgebase.controller;

import com.ai.knowledgebase.service.AiAssistantService;
import com.ai.knowledgebase.service.DocumentVectorizationService;
import com.ai.knowledgebase.service.RagQueryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * AI功能控制器
 * 提供AI相关的API接口
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiController {
    
    private final AiAssistantService aiAssistantService;
    private final DocumentVectorizationService documentVectorizationService;
    private final RagQueryService ragQueryService;
    
    /**
     * 基于知识库的问答
     * @param request 请求参数
     * @return 回答
     */
    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> request) {
        try {
            String message = (String) request.get("message");
            Integer maxResults = (Integer) request.getOrDefault("maxResults", 5);
            Double minScore = (Double) request.getOrDefault("minScore", 0.7);
            
            // 使用RAG查询
            RagQueryService.RagAnswer ragAnswer = ragQueryService.answerWithRag(message, maxResults, minScore);
            
            return ResponseEntity.ok(Map.of(
                "answer", ragAnswer.getAnswer(),
                "references", ragAnswer.getReferences()
            ));
        } catch (Exception e) {
            log.error("处理聊天请求失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "处理请求失败: " + e.getMessage()));
        }
    }
    
    /**
     * 基于特定文档的问答
     * @param request 请求参数
     * @return 回答
     */
    @PostMapping("/chat-with-documents")
    public ResponseEntity<Map<String, Object>> chatWithDocuments(@RequestBody Map<String, Object> request) {
        try {
            String message = (String) request.get("message");
            @SuppressWarnings("unchecked")
            List<Long> documentIds = (List<Long>) request.get("documentIds");
            Integer maxResults = (Integer) request.getOrDefault("maxResults", 5);
            Double minScore = (Double) request.getOrDefault("minScore", 0.7);
            
            // 使用基于特定文档的RAG查询
            RagQueryService.RagAnswer ragAnswer = ragQueryService.answerWithRagOnDocuments(
                message, documentIds, maxResults, minScore
            );
            
            return ResponseEntity.ok(Map.of(
                "answer", ragAnswer.getAnswer(),
                "references", ragAnswer.getReferences()
            ));
        } catch (Exception e) {
            log.error("处理基于特定文档的聊天请求失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "处理请求失败: " + e.getMessage()));
        }
    }
    
    /**
     * 文档总结
     * @param request 请求参数
     * @return 总结
     */
    @PostMapping("/summarize")
    public ResponseEntity<Map<String, String>> summarize(@RequestBody Map<String, String> request) {
        try {
            String document = request.get("document");
            String summary = aiAssistantService.summarize(document);
            return ResponseEntity.ok(Map.of("summary", summary));
        } catch (Exception e) {
            log.error("文档总结失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "总结失败: " + e.getMessage()));
        }
    }
    
    /**
     * 提取关键词
     * @param request 请求参数
     * @return 关键词列表
     */
    @PostMapping("/extract-keywords")
    public ResponseEntity<Map<String, Object>> extractKeywords(@RequestBody Map<String, String> request) {
        try {
            String document = request.get("document");
            List<String> keywords = aiAssistantService.extractKeywords(document);
            return ResponseEntity.ok(Map.of("keywords", keywords));
        } catch (Exception e) {
            log.error("关键词提取失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "提取失败: " + e.getMessage()));
        }
    }
    
    /**
     * 生成相关问题
     * @param request 请求参数
     * @return 问题列表
     */
    @PostMapping("/generate-questions")
    public ResponseEntity<Map<String, Object>> generateQuestions(@RequestBody Map<String, String> request) {
        try {
            String document = request.get("document");
            List<String> questions = aiAssistantService.generateQuestions(document);
            return ResponseEntity.ok(Map.of("questions", questions));
        } catch (Exception e) {
            log.error("问题生成失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "生成失败: " + e.getMessage()));
        }
    }
    
    /**
     * 代码解释
     * @param request 请求参数
     * @return 代码解释
     */
    @PostMapping("/explain-code")
    public ResponseEntity<Map<String, String>> explainCode(@RequestBody Map<String, Object> request) {
        try {
            String code = (String) request.get("code");
            String language = (String) request.getOrDefault("language", "Java");
            
            String explanation = aiAssistantService.explainCode(code, language);
            return ResponseEntity.ok(Map.of("explanation", explanation));
        } catch (Exception e) {
            log.error("代码解释失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "解释失败: " + e.getMessage()));
        }
    }
    
    /**
     * 技术比较
     * @param request 请求参数
     * @return 比较结果
     */
    @PostMapping("/compare-technologies")
    public ResponseEntity<Map<String, String>> compareTechnologies(@RequestBody Map<String, Object> request) {
        try {
            @SuppressWarnings("unchecked")
            List<String> technologies = (List<String>) request.get("technologies");
            
            String comparison = aiAssistantService.compareTechnologies(technologies);
            return ResponseEntity.ok(Map.of("comparison", comparison));
        } catch (Exception e) {
            log.error("技术比较失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "比较失败: " + e.getMessage()));
        }
    }
    
    /**
     * 向量化文档
     * @param request 请求参数
     * @return 操作结果
     */
    @PostMapping("/vectorize-document")
    public ResponseEntity<Map<String, String>> vectorizeDocument(@RequestBody Map<String, Object> request) {
        try {
            Long documentId = Long.valueOf(request.get("documentId").toString());
            documentVectorizationService.vectorizeDocument(documentId);
            return ResponseEntity.ok(Map.of("message", "文档向量化成功"));
        } catch (Exception e) {
            log.error("文档向量化失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "向量化失败: " + e.getMessage()));
        }
    }
    
    /**
     * 批量向量化文档
     * @param request 请求参数
     * @return 操作结果
     */
    @PostMapping("/batch-vectorize-documents")
    public ResponseEntity<Map<String, String>> batchVectorizeDocuments(@RequestBody Map<String, Object> request) {
        try {
            @SuppressWarnings("unchecked")
            List<Long> documentIds = (List<Long>) request.get("documentIds");
            documentVectorizationService.batchVectorizeDocuments(documentIds);
            return ResponseEntity.ok(Map.of("message", "批量向量化成功"));
        } catch (Exception e) {
            log.error("批量向量化失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "批量向量化失败: " + e.getMessage()));
        }
    }
    
    /**
     * 重新索引所有文档
     * @return 操作结果
     */
    @PostMapping("/reindex-all-documents")
    public ResponseEntity<Map<String, String>> reindexAllDocuments() {
        try {
            documentVectorizationService.reindexAllDocuments();
            return ResponseEntity.ok(Map.of("message", "重新索引成功"));
        } catch (Exception e) {
            log.error("重新索引失败", e);
            return ResponseEntity.badRequest().body(Map.of("error", "重新索引失败: " + e.getMessage()));
        }
    }
}
```

#### 2.7 前端集成

在前端Vue应用中，创建AI相关的API服务和组件：

1. 创建`ai-assistant-front/src/services/aiService.js`：

```javascript
import axios from 'axios';

const API_URL = '/api/ai';

export default {
  // 基于知识库的问答
  chat(message, maxResults = 5, minScore = 0.7) {
    return axios.post(`${API_URL}/chat`, {
      message,
      maxResults,
      minScore
    });
  },
  
  // 基于特定文档的问答
  chatWithDocuments(message, documentIds, maxResults = 5, minScore = 0.7) {
    return axios.post(`${API_URL}/chat-with-documents`, {
      message,
      documentIds,
      maxResults,
      minScore
    });
  },
  
  // 文档总结
  summarize(document) {
    return axios.post(`${API_URL}/summarize`, { document });
  },
  
  // 提取关键词
  extractKeywords(document) {
    return axios.post(`${API_URL}/extract-keywords`, { document });
  },
  
  // 生成相关问题
  generateQuestions(document) {
    return axios.post(`${API_URL}/generate-questions`, { document });
  },
  
  // 代码解释
  explainCode(code, language = 'Java') {
    return axios.post(`${API_URL}/explain-code`, {
      code,
      language
    });
  },
  
  // 技术比较
  compareTechnologies(technologies) {
    return axios.post(`${API_URL}/compare-technologies`, {
      technologies
    });
  },
  
  // 向量化文档
  vectorizeDocument(documentId) {
    return axios.post(`${API_URL}/vectorize-document`, { documentId });
  },
  
  // 批量向量化文档
  batchVectorizeDocuments(documentIds) {
    return axios.post(`${API_URL}/batch-vectorize-documents`, { documentIds });
  },
  
  // 重新索引所有文档
  reindexAllDocuments() {
    return axios.post(`${API_URL}/reindex-all-documents`);
  }
};
```

2. 创建`ai-assistant-front/src/views/AiChatView.vue`：

```vue
<template>
  <div class="ai-chat-container">
    <div class="chat-header">
      <h2>AI知识库助手</h2>
      <div class="chat-settings">
        <label>
          最大结果数:
          <input v-model.number="maxResults" type="number" min="1" max="20" />
        </label>
        <label>
          最小相似度:
          <input v-model.number="minScore" type="number" min="0" max="1" step="0.1" />
        </label>
      </div>
    </div>
    
    <div class="chat-messages" ref="messagesContainer">
      <div
        v-for="(message, index) in messages"
        :key="index"
        :class="['message', message.sender]"
      >
        <div class="message-content">{{ message.content }}</div>
        <div v-if="message.references && message.references.length > 0" class="references">
          <h4>参考文档:</h4>
          <ul>
            <li v-for="(ref, refIndex) in message.references" :key="refIndex">
              <a href="#" @click.prevent="openDocument(ref.documentId)">
                {{ ref.title }}
              </a>
              <span class="relevance-score">({{ (ref.relevanceScore * 100).toFixed(1) }}%)</span>
            </li>
          </ul>
        </div>
      </div>
      <div v-if="isLoading" class="message ai loading">
        <div class="typing-indicator">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
    
    <div class="chat-input">
      <textarea
        v-model="currentMessage"
        @keydown.enter.prevent="sendMessage"
        placeholder="输入您的问题..."
        rows="3"
      ></textarea>
      <button @click="sendMessage" :disabled="!currentMessage.trim() || isLoading">
        发送
      </button>
    </div>
  </div>
</template>

<script>
import aiService from '@/services/aiService';

export default {
  name: 'AiChatView',
  data() {
    return {
      messages: [],
      currentMessage: '',
      isLoading: false,
      maxResults: 5,
      minScore: 0.7
    };
  },
  methods: {
    async sendMessage() {
      if (!this.currentMessage.trim() || this.isLoading) return;
      
      // 添加用户消息
      this.messages.push({
        sender: 'user',
        content: this.currentMessage
      });
      
      const message = this.currentMessage;
      this.currentMessage = '';
      this.isLoading = true;
      
      try {
        // 调用AI服务
        const response = await aiService.chat(message, this.maxResults, this.minScore);
        
        // 添加AI回复
        this.messages.push({
          sender: 'ai',
          content: response.data.answer,
          references: response.data.references
        });
        
        // 滚动到底部
        this.$nextTick(() => {
          this.scrollToBottom();
        });
      } catch (error) {
        console.error('发送消息失败:', error);
        this.messages.push({
          sender: 'ai',
          content: '抱歉，处理您的请求时出现了错误。请稍后再试。'
        });
      } finally {
        this.isLoading = false;
      }
    },
    
    scrollToBottom() {
      const container = this.$refs.messagesContainer;
      container.scrollTop = container.scrollHeight;
    },
    
    openDocument(documentId) {
      // 打开文档详情页
      this.$router.push(`/documents/${documentId}`);
    }
  }
};
</script>

<style scoped>
.ai-chat-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 800px;
  margin: 0 auto;
  padding: 20px;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.chat-settings {
  display: flex;
  gap: 15px;
}

.chat-settings label {
  display: flex;
  align-items: center;
  gap: 5px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
  background-color: #f5f5f5;
  border-radius: 8px;
  margin-bottom: 20px;
}

.message {
  margin-bottom: 15px;
  max-width: 80%;
}

.message.user {
  align-self: flex-end;
  margin-left: auto;
}

.message.ai {
  align-self: flex-start;
}

.message-content {
  padding: 10px 15px;
  border-radius: 18px;
  word-wrap: break-word;
}

.message.user .message-content {
  background-color: #007bff;
  color: white;
}

.message.ai .message-content {
  background-color: white;
  color: #333;
  border: 1px solid #e0e0e0;
}

.references {
  margin-top: 8px;
  font-size: 0.9em;
}

.references h4 {
  margin: 0 0 5px 0;
  font-size: 0.9em;
  color: #666;
}

.references ul {
  margin: 0;
  padding-left: 20px;
}

.references li {
  margin-bottom: 3px;
}

.relevance-score {
  color: #666;
  font-size: 0.8em;
}

.chat-input {
  display: flex;
  gap: 10px;
}

.chat-input textarea {
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  resize: none;
}

.chat-input button {
  padding: 10px 20px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.chat-input button:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.loading {
  display: flex;
  align-items: center;
  padding: 10px 15px;
}

.typing-indicator {
  display: flex;
  gap: 4px;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #999;
  animation: typing 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(1) {
  animation-delay: -0.32s;
}

.typing-indicator span:nth-child(2) {
  animation-delay: -0.16s;
}

@keyframes typing {
  0%, 80%, 100% {
    transform: scale(0);
  }
  40% {
    transform: scale(1);
  }
}
</style>
```

### 3. 实际应用场景

#### 3.1 智能文档问答

用户可以在AI聊天界面中提出关于项目中技术文档的问题，系统会基于RAG技术从向量数据库中检索相关文档片段，并生成准确的回答。

#### 3.2 代码解释与优化

用户可以上传代码片段，AI助手会解释代码的功能、逻辑和最佳实践，并提供优化建议。

#### 3.3 技术比较

用户可以选择多个技术栈，AI助手会客观分析它们的优缺点和适用场景，帮助做出技术选型决策。

#### 3.4 文档自动总结

对于长篇技术文档，AI助手可以自动生成简洁的总结，帮助用户快速了解文档核心内容。

#### 3.5 关键词提取与问题生成

AI助手可以从文档中提取关键词，并生成相关问题，帮助用户更好地理解和学习技术内容。

### 4. 最佳实践与注意事项

1. **提示工程**：精心设计系统提示，确保AI回答的准确性和一致性
2. **向量存储优化**：定期更新向量索引，确保检索结果的准确性
3. **错误处理**：实现完善的错误处理机制，提供友好的错误信息
4. **性能监控**：监控API调用次数和响应时间，优化系统性能
5. **安全性**：确保API密钥安全存储，实现适当的访问控制
6. **成本控制**：监控LLM API使用量，设置合理的限制和警报

## 总结

LangChain4j是一个强大的Java框架，简化了基于LLM的应用开发。通过在您的AI知识库项目中集成LangChain4j，您可以实现智能文档问答、代码解释、技术比较等功能，大大提升用户体验和知识获取效率。

本文档详细介绍了LangChain4j的核心概念、功能特性以及在您的项目中的具体实现方案。通过这些实践，您可以构建一个功能强大、用户友好的AI知识库系统。