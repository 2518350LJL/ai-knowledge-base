# Redis缓存与向量存储详解

## 目录
1. [Redis缓存概述](#redis缓存概述)
2. [Spring Data Redis详解](#spring-data-redis详解)
3. [Redis缓存全生命周期](#redis缓存全生命周期)
4. [向量存储概述](#向量存储概述)
5. [All MiniLM L6 V2向量模型详解](#all-minilm-l6-v2向量模型详解)
6. [向量存储实现原理](#向量存储实现原理)
7. [代码实现示例](#代码实现示例)
8. [最佳实践与性能优化](#最佳实践与性能优化)

## Redis缓存概述

### 什么是Redis

Redis（Remote Dictionary Server）是一个开源的、基于内存的、键值对存储数据库，通常用作数据库、缓存和消息代理。Redis支持多种数据结构，如字符串、哈希、列表、集合、有序集合等。

### Redis缓存特点

1. **高性能**：基于内存操作，读写速度极快
2. **丰富的数据结构**：支持多种数据类型，适用于不同场景
3. **持久化**：支持RDB和AOF两种持久化方式
4. **高可用**：支持主从复制、哨兵模式和集群模式
5. **原子性操作**：所有操作都是原子性的
6. **发布/订阅**：支持消息发布/订阅模式

### Redis数据类型及应用场景

| 数据类型 | 特点 | 应用场景 |
|---------|------|---------|
| String | 简单键值对 | 缓存、计数器、分布式锁 |
| Hash | 键值对集合 | 存储对象、用户信息 |
| List | 有序字符串集合 | 消息队列、最新列表 |
| Set | 无序不重复集合 | 标签、共同好友 |
| Sorted Set | 有序不重复集合 | 排行榜、权重队列 |
| HyperLogLog | 基数统计 | UV统计、独立访客 |
| Bitmap | 位图 | 用户签到、在线状态 |
| Geo | 地理位置信息 | 附近的人、位置服务 |

## Spring Data Redis详解

### 什么是Spring Data Redis

Spring Data Redis是Spring Data项目的一部分，它提供了与Redis集成的简单抽象。它通过RedisTemplate和StringRedisTemplate等类，简化了Redis操作，并提供了与Spring生态系统的无缝集成。

### Spring Data Redis核心组件

1. **RedisTemplate**：提供Redis操作的模板类
2. **StringRedisTemplate**：专门处理字符串的模板类
3. **RedisConnectionFactory**：Redis连接工厂
4. **RedisConnection**：Redis连接接口
5. **RedisSerializer**：Redis序列化接口

### Spring Data Redis配置

```java
@Configuration
@EnableCaching
public class RedisConfig {
    
    @Bean
    public LettuceConnectionFactory redisConnectionFactory() {
        return new LettuceConnectionFactory(
            new RedisStandaloneConfiguration("localhost", 6379));
    }
    
    @Bean
    public RedisTemplate<String, Object> redisTemplate(
            RedisConnectionFactory redisConnectionFactory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(redisConnectionFactory);
        
        // 使用Jackson2JsonRedisSerializer来序列化和反序列化redis的value值
        Jackson2JsonRedisSerializer<Object> serializer = new Jackson2JsonRedisSerializer<>(Object.class);
        ObjectMapper mapper = new ObjectMapper();
        mapper.setVisibility(PropertyAccessor.ALL, JsonAutoDetect.Visibility.ANY);
        mapper.activateDefaultTyping(LazyLoadingAwareJavassistProxyFactory.class, ObjectMapper.DefaultTyping.NON_FINAL);
        serializer.setObjectMapper(mapper);
        
        template.setValueSerializer(serializer);
        template.setKeySerializer(new StringRedisSerializer());
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(serializer);
        template.afterPropertiesSet();
        
        return template;
    }
    
    @Bean
    public CacheManager cacheManager(RedisConnectionFactory redisConnectionFactory) {
        RedisCacheConfiguration config = RedisCacheConfiguration.defaultCacheConfig()
            .entryTtl(Duration.ofMinutes(30)) // 设置缓存过期时间
            .serializeKeysWith(RedisSerializationContext.SerializationPair
                .fromSerializer(new StringRedisSerializer()))
            .serializeValuesWith(RedisSerializationContext.SerializationPair
                .fromSerializer(new GenericJackson2JsonRedisSerializer()));
        
        return RedisCacheManager.builder(redisConnectionFactory)
            .cacheDefaults(config)
            .build();
    }
}
```

### Spring Data Redis操作示例

```java
@Service
public class UserService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    @Autowired
    private UserRepository userRepository;
    
    // 使用注解缓存
    @Cacheable(value = "users", key = "#id")
    public User findById(String id) {
        return userRepository.findById(id).orElse(null);
    }
    
    // 手动缓存操作
    public User getUserById(String id) {
        String key = "user:" + id;
        
        // 先从缓存中获取
        User cachedUser = (User) redisTemplate.opsForValue().get(key);
        if (cachedUser != null) {
            return cachedUser;
        }
        
        // 缓存中没有，从数据库获取
        User user = userRepository.findById(id).orElse(null);
        if (user != null) {
            // 存入缓存，设置过期时间
            redisTemplate.opsForValue().set(key, user, 30, TimeUnit.MINUTES);
        }
        
        return user;
    }
    
    // 更新用户并更新缓存
    @CachePut(value = "users", key = "#user.id")
    public User updateUser(User user) {
        return userRepository.save(user);
    }
    
    // 删除用户并清除缓存
    @CacheEvict(value = "users", key = "#id")
    public void deleteUser(String id) {
        userRepository.deleteById(id);
    }
    
    // 批量操作
    public Map<String, User> getUsersByIds(List<String> ids) {
        List<String> keys = ids.stream().map(id -> "user:" + id).collect(Collectors.toList());
        List<Object> cachedUsers = redisTemplate.opsForValue().multiGet(keys);
        
        Map<String, User> result = new HashMap<>();
        List<String> uncachedIds = new ArrayList<>();
        
        for (int i = 0; i < ids.size(); i++) {
            if (cachedUsers.get(i) != null) {
                result.put(ids.get(i), (User) cachedUsers.get(i));
            } else {
                uncachedIds.add(ids.get(i));
            }
        }
        
        // 从数据库获取未缓存的用户
        if (!uncachedIds.isEmpty()) {
            List<User> dbUsers = userRepository.findAllById(uncachedIds);
            Map<String, User> dbUserMap = dbUsers.stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
            
            // 批量存入缓存
            Map<String, Object> cacheMap = new HashMap<>();
            dbUserMap.forEach((id, user) -> {
                cacheMap.put("user:" + id, user);
                result.put(id, user);
            });
            
            redisTemplate.opsForValue().multiSet(cacheMap);
            
            // 设置过期时间
            cacheMap.keySet().forEach(key -> 
                redisTemplate.expire(key, 30, TimeUnit.MINUTES));
        }
        
        return result;
    }
}
```

## Redis缓存全生命周期

### 缓存生命周期阶段

1. **缓存加载**：首次访问数据时，从数据源加载并存入缓存
2. **缓存命中**：后续访问时，直接从缓存返回数据
3. **缓存更新**：数据变更时，同步更新缓存
4. **缓存失效**：缓存过期或被主动清除
5. **缓存淘汰**：内存不足时，根据策略淘汰部分缓存

### 缓存策略

#### 缓存加载策略

```java
// 1. Cache-Aside（旁路缓存）
public Product getProduct(String id) {
    // 先查缓存
    Product product = redisTemplate.opsForValue().get("product:" + id);
    if (product != null) {
        return product;
    }
    
    // 缓存不存在，查数据库
    product = productRepository.findById(id).orElse(null);
    if (product != null) {
        // 写入缓存
        redisTemplate.opsForValue().set("product:" + id, product, 30, TimeUnit.MINUTES);
    }
    return product;
}

// 2. Write-Through（写穿透）
public void updateProduct(Product product) {
    // 先更新数据库
    productRepository.save(product);
    // 再更新缓存
    redisTemplate.opsForValue().set("product:" + product.getId(), product, 30, TimeUnit.MINUTES);
}

// 3. Write-Behind（写回）
@Async
public void updateProductAsync(Product product) {
    // 先更新缓存
    redisTemplate.opsForValue().set("product:" + product.getId(), product, 30, TimeUnit.MINUTES);
    // 异步更新数据库
    productRepository.save(product);
}
```

#### 缓存失效策略

```java
@Service
public class CacheService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    // 1. TTL过期
    public void setWithTTL(String key, Object value, long timeout, TimeUnit unit) {
        redisTemplate.opsForValue().set(key, value, timeout, unit);
    }
    
    // 2. 主动删除
    public void delete(String key) {
        redisTemplate.delete(key);
    }
    
    // 3. 批量删除
    public void deleteByPattern(String pattern) {
        Set<String> keys = redisTemplate.keys(pattern);
        if (!keys.isEmpty()) {
            redisTemplate.delete(keys);
        }
    }
    
    // 4. 延迟双删（解决缓存一致性问题）
    @Transactional
    public void updateWithDelayedDoubleDelete(String key, Object newValue) {
        // 第一次删除
        redisTemplate.delete(key);
        
        // 更新数据库
        // ... 数据库更新逻辑
        
        // 延迟删除（防止脏数据）
        CompletableFuture.delayedExecutor(1, TimeUnit.SECONDS).execute(() -> {
            redisTemplate.delete(key);
        });
    }
}
```

#### 缓存淘汰策略

Redis支持多种内存淘汰策略：

- **noeviction**：不淘汰，内存不足时返回错误
- **allkeys-lru**：从所有键中淘汰最近最少使用的键
- **volatile-lru**：从设置了过期时间的键中淘汰最近最少使用的键
- **allkeys-lfu**：从所有键中淘汰最不经常使用的键
- **volatile-lfu**：从设置了过期时间的键中淘汰最不经常使用的键
- **allkeys-random**：从所有键中随机淘汰
- **volatile-random**：从设置了过期时间的键中随机淘汰
- **volatile-ttl**：淘汰即将过期的键

```java
// Redis配置示例
@Configuration
public class RedisConfig {
    
    @Bean
    public LettuceConnectionFactory redisConnectionFactory() {
        RedisStandaloneConfiguration config = new RedisStandaloneConfiguration();
        config.setHostName("localhost");
        config.setPort(6379);
        config.setDatabase(0);
        
        LettuceClientConfiguration clientConfig = LettuceClientConfiguration.builder()
            .commandTimeout(Duration.ofSeconds(2))
            .shutdownTimeout(Duration.ZERO)
            .build();
            
        LettuceConnectionFactory factory = new LettuceConnectionFactory(config, clientConfig);
        
        // 设置内存淘汰策略
        factory.getStandaloneConfiguration().setDatabase(0);
        
        return factory;
    }
}
```

## 向量存储概述

### 什么是向量存储

向量存储（Vector Store）是一种专门用于存储和检索高维向量数据的数据库系统。它通过高效的向量相似度计算，支持快速的近似最近邻搜索（Approximate Nearest Neighbor, ANN），广泛应用于机器学习、推荐系统、图像检索等领域。

### 向量存储特点

1. **高维向量支持**：支持存储和检索高维向量数据
2. **相似度搜索**：基于向量相似度进行快速检索
3. **索引优化**：使用专门的索引结构加速搜索
4. **元数据支持**：支持向量与元数据的关联存储
5. **水平扩展**：支持分布式部署和水平扩展

### 向量相似度计算

常用的向量相似度计算方法：

1. **余弦相似度**：衡量向量方向的一致性
2. **欧氏距离**：衡量向量在空间中的直线距离
3. **曼哈顿距离**：衡量向量在坐标轴上的距离之和
4. **点积**：衡量向量的方向和大小关系

```java
public class VectorSimilarity {
    
    // 余弦相似度
    public static double cosineSimilarity(float[] vectorA, float[] vectorB) {
        if (vectorA.length != vectorB.length) {
            throw new IllegalArgumentException("向量维度不匹配");
        }
        
        double dotProduct = 0.0;
        double normA = 0.0;
        double normB = 0.0;
        
        for (int i = 0; i < vectorA.length; i++) {
            dotProduct += vectorA[i] * vectorB[i];
            normA += Math.pow(vectorA[i], 2);
            normB += Math.pow(vectorB[i], 2);
        }
        
        if (normA == 0 || normB == 0) {
            return 0.0;
        }
        
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
    
    // 欧氏距离
    public static double euclideanDistance(float[] vectorA, float[] vectorB) {
        if (vectorA.length != vectorB.length) {
            throw new IllegalArgumentException("向量维度不匹配");
        }
        
        double sum = 0.0;
        for (int i = 0; i < vectorA.length; i++) {
            sum += Math.pow(vectorA[i] - vectorB[i], 2);
        }
        
        return Math.sqrt(sum);
    }
    
    // 曼哈顿距离
    public static double manhattanDistance(float[] vectorA, float[] vectorB) {
        if (vectorA.length != vectorB.length) {
            throw new IllegalArgumentException("向量维度不匹配");
        }
        
        double sum = 0.0;
        for (int i = 0; i < vectorA.length; i++) {
            sum += Math.abs(vectorA[i] - vectorB[i]);
        }
        
        return sum;
    }
}
```

## All MiniLM L6 V2向量模型详解

### 什么是All MiniLM L6 V2

All MiniLM L6 V2是一个轻量级的、多语言支持的句子嵌入模型，基于Microsoft的MiniLM架构。它专门用于将文本转换为384维的向量表示，适用于文本相似度计算、语义搜索、聚类等任务。

### 模型特点

1. **轻量级设计**：只有6层Transformer层，参数量较小
2. **多语言支持**：支持多种语言的文本处理
3. **高效性能**：在保持较好性能的同时，推理速度较快
4. **384维输出**：生成384维的向量表示，平衡了表达能力和计算效率

### 模型架构

```
输入文本 → Tokenization → Embedding → Transformer Layers (6层) → Pooling → 384维向量
```

### 模型工作原理

1. **分词**：将输入文本转换为token序列
2. **嵌入**：将token转换为向量表示
3. **Transformer处理**：通过6层Transformer层处理token序列
4. **池化**：将token序列转换为句子级别的向量表示
5. **归一化**：对输出向量进行归一化处理

### 模型使用示例

```java
// 使用Hugging Face Transformers Java库
public class MiniLMModel {
    
    private final Pipeline pipeline;
    
    public MiniLMModel() {
        // 初始化模型
        Map<String, Object> options = new HashMap<>();
        options.put("model", "sentence-transformers/all-MiniLM-L6-v2");
        options.put("tokenizer", "sentence-transformers/all-MiniLM-L6-v2");
        
        this.pipeline = new Pipeline(options);
    }
    
    public float[] encode(String text) {
        // 将文本编码为向量
        Map<String, Object> inputs = new HashMap<>();
        inputs.put("inputs", text);
        
        Map<String, Object> outputs = pipeline.process(inputs);
        
        // 提取向量表示
        List<Double> embeddings = (List<Double>) outputs.get("embeddings");
        float[] vector = new float[embeddings.size()];
        for (int i = 0; i < embeddings.size(); i++) {
            vector[i] = embeddings.get(i).floatValue();
        }
        
        return vector;
    }
    
    public List<float[]> batchEncode(List<String> texts) {
        // 批量编码文本
        Map<String, Object> inputs = new HashMap<>();
        inputs.put("inputs", texts);
        
        Map<String, Object> outputs = pipeline.process(inputs);
        
        // 提取向量表示
        List<List<Double>> batchEmbeddings = (List<List<Double>>) outputs.get("embeddings");
        List<float[]> vectors = new ArrayList<>();
        
        for (List<Double> embeddings : batchEmbeddings) {
            float[] vector = new float[embeddings.size()];
            for (int i = 0; i < embeddings.size(); i++) {
                vector[i] = embeddings.get(i).floatValue();
            }
            vectors.add(vector);
        }
        
        return vectors;
    }
}
```

## 向量存储实现原理

### 向量索引结构

常用的向量索引结构：

1. **IVF（Inverted File）**：倒排索引，将向量空间划分为多个区域
2. **HNSW（Hierarchical Navigable Small World）**：分层导航小世界图
3. **LSH（Locality Sensitive Hashing）**：局部敏感哈希
4. **PQ（Product Quantization）**：乘积量化
5. **Tree-based索引**：如KD树、球树等

### Redis向量存储实现

Redis可以通过以下方式实现向量存储：

1. **Hash存储**：使用Hash存储向量和元数据
2. **Sorted Set存储**：使用Sorted Set存储向量索引
3. **RedisSearch模块**：使用RedisSearch的向量搜索功能
4. **RediSearch模块**：使用RediSearch的FT.SEARCH命令

```java
@Service
public class VectorStoreService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    private final MiniLMModel model = new MiniLMModel();
    
    // 存储向量和元数据
    public void storeDocument(String id, String content, Map<String, Object> metadata) {
        // 将文本编码为向量
        float[] vector = model.encode(content);
        
        // 存储元数据
        String metadataKey = "doc:meta:" + id;
        redisTemplate.opsForHash().putAll(metadataKey, metadata);
        
        // 存储向量
        String vectorKey = "doc:vector:" + id;
        redisTemplate.opsForHash().putAll(vectorKey, vectorToMap(vector));
        
        // 设置过期时间
        redisTemplate.expire(metadataKey, 30, TimeUnit.DAYS);
        redisTemplate.expire(vectorKey, 30, TimeUnit.DAYS);
    }
    
    // 向量相似度搜索
    public List<DocumentSearchResult> searchSimilar(String query, int topK) {
        // 将查询文本编码为向量
        float[] queryVector = model.encode(query);
        
        // 获取所有文档向量
        Set<String> vectorKeys = redisTemplate.keys("doc:vector:*");
        List<DocumentSearchResult> results = new ArrayList<>();
        
        for (String vectorKey : vectorKeys) {
            Map<Object, Object> vectorMap = redisTemplate.opsForHash().entries(vectorKey);
            float[] docVector = mapToVector(vectorMap);
            
            // 计算相似度
            double similarity = VectorSimilarity.cosineSimilarity(queryVector, docVector);
            
            // 获取文档ID
            String docId = vectorKey.substring("doc:vector:".length());
            
            // 获取元数据
            String metadataKey = "doc:meta:" + docId;
            Map<Object, Object> metadata = redisTemplate.opsForHash().entries(metadataKey);
            
            // 创建搜索结果
            DocumentSearchResult result = new DocumentSearchResult();
            result.setId(docId);
            result.setMetadata(metadata);
            result.setScore(similarity);
            
            results.add(result);
        }
        
        // 按相似度排序并返回前K个结果
        return results.stream()
            .sorted((a, b) -> Double.compare(b.getScore(), a.getScore()))
            .limit(topK)
            .collect(Collectors.toList());
    }
    
    // 使用RedisSearch进行向量搜索
    public List<DocumentSearchResult> searchWithRedisSearch(String query, int topK) {
        float[] queryVector = model.encode(query);
        
        // 构建RedisSearch查询
        String vectorStr = Arrays.stream(queryVector)
            .mapToObj(String::valueOf)
            .collect(Collectors.joining(","));
        
        // 执行向量搜索
        SearchCommand searchCommand = new SearchCommand();
        searchCommand.setIndexName("doc-index");
        searchCommand.setQuery("*=>[KNN 10 @vector $query_vector]");
        searchCommand.setParams(Collections.singletonMap("query_vector", vectorStr));
        
        // 处理搜索结果
        SearchResult searchResult = redisTemplate.execute(searchCommand);
        
        // 转换为DocumentSearchResult列表
        List<DocumentSearchResult> results = new ArrayList<>();
        for (Document doc : searchResult.getDocuments()) {
            DocumentSearchResult result = new DocumentSearchResult();
            result.setId(doc.getId());
            result.setScore(doc.getScore());
            result.setMetadata(doc.getProperties());
            results.add(result);
        }
        
        return results;
    }
    
    // 辅助方法：向量转Map
    private Map<String, String> vectorToMap(float[] vector) {
        Map<String, String> map = new HashMap<>();
        for (int i = 0; i < vector.length; i++) {
            map.put(String.valueOf(i), String.valueOf(vector[i]));
        }
        return map;
    }
    
    // 辅助方法：Map转向量
    private float[] mapToVector(Map<Object, Object> map) {
        float[] vector = new float[map.size()];
        for (Map.Entry<Object, Object> entry : map.entrySet()) {
            int index = Integer.parseInt(entry.getKey().toString());
            vector[index] = Float.parseFloat(entry.getValue().toString());
        }
        return vector;
    }
}
```

## 代码实现示例

### 完整的向量存储服务实现

```java
@Service
@Transactional
public class DocumentVectorService {
    
    private final DocumentRepository documentRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final MiniLMModel vectorModel;
    
    public DocumentVectorService(DocumentRepository documentRepository,
                               RedisTemplate<String, Object> redisTemplate) {
        this.documentRepository = documentRepository;
        this.redisTemplate = redisTemplate;
        this.vectorModel = new MiniLMModel();
    }
    
    // 保存文档并创建向量索引
    public Document saveDocument(Document document) {
        // 保存到数据库
        Document savedDocument = documentRepository.save(document);
        
        // 异步创建向量索引
        CompletableFuture.runAsync(() -> {
            try {
                createVectorIndex(savedDocument);
            } catch (Exception e) {
                log.error("创建向量索引失败", e);
            }
        });
        
        return savedDocument;
    }
    
    // 创建向量索引
    private void createVectorIndex(Document document) {
        // 编码文档内容为向量
        float[] vector = vectorModel.encode(document.getContent());
        
        // 存储向量
        String vectorKey = "doc:vector:" + document.getId();
        Map<String, String> vectorMap = new HashMap<>();
        for (int i = 0; i < vector.length; i++) {
            vectorMap.put(String.valueOf(i), String.valueOf(vector[i]));
        }
        redisTemplate.opsForHash().putAll(vectorKey, vectorMap);
        redisTemplate.expire(vectorKey, 30, TimeUnit.DAYS);
        
        // 存储元数据
        String metadataKey = "doc:meta:" + document.getId();
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("title", document.getTitle());
        metadata.put("category", document.getCategory());
        metadata.put("tags", document.getTags());
        metadata.put("createdAt", document.getCreatedAt());
        metadata.put("updatedAt", document.getUpdatedAt());
        redisTemplate.opsForHash().putAll(metadataKey, metadata);
        redisTemplate.expire(metadataKey, 30, TimeUnit.DAYS);
    }
    
    // 向量相似度搜索
    public List<DocumentSearchResult> searchByVector(String query, int topK, String category) {
        // 编码查询文本为向量
        float[] queryVector = vectorModel.encode(query);
        
        // 获取候选文档
        Set<String> candidateKeys = getCandidateDocuments(category);
        
        // 计算相似度
        List<DocumentSearchResult> results = new ArrayList<>();
        for (String vectorKey : candidateKeys) {
            // 获取文档向量
            Map<Object, Object> vectorMap = redisTemplate.opsForHash().entries(vectorKey);
            float[] docVector = mapToVector(vectorMap);
            
            // 计算余弦相似度
            double similarity = VectorSimilarity.cosineSimilarity(queryVector, docVector);
            
            // 获取文档ID
            String docId = vectorKey.substring("doc:vector:".length());
            
            // 获取元数据
            String metadataKey = "doc:meta:" + docId;
            Map<Object, Object> metadata = redisTemplate.opsForHash().entries(metadataKey);
            
            // 创建搜索结果
            DocumentSearchResult result = new DocumentSearchResult();
            result.setId(docId);
            result.setTitle((String) metadata.get("title"));
            result.setCategory((String) metadata.get("category"));
            result.setTags((List<String>) metadata.get("tags"));
            result.setScore(similarity);
            
            results.add(result);
        }
        
        // 按相似度排序并返回前K个结果
        return results.stream()
            .sorted((a, b) -> Double.compare(b.getScore(), a.getScore()))
            .limit(topK)
            .collect(Collectors.toList());
    }
    
    // 获取候选文档
    private Set<String> getCandidateDocuments(String category) {
        if (category == null || category.isEmpty()) {
            return redisTemplate.keys("doc:vector:*");
        }
        
        // 根据类别筛选
        Set<String> allVectorKeys = redisTemplate.keys("doc:vector:*");
        Set<String> filteredKeys = new HashSet<>();
        
        for (String vectorKey : allVectorKeys) {
            String docId = vectorKey.substring("doc:vector:".length());
            String metadataKey = "doc:meta:" + docId;
            
            String docCategory = (String) redisTemplate.opsForHash().get(metadataKey, "category");
            if (category.equals(docCategory)) {
                filteredKeys.add(vectorKey);
            }
        }
        
        return filteredKeys;
    }
    
    // 更新文档
    public Document updateDocument(String id, Document updatedDocument) {
        // 更新数据库
        Optional<Document> existingDocOpt = documentRepository.findById(id);
        if (existingDocOpt.isEmpty()) {
            throw new DocumentNotFoundException("文档不存在: " + id);
        }
        
        Document existingDoc = existingDocOpt.get();
        existingDoc.setTitle(updatedDocument.getTitle());
        existingDoc.setContent(updatedDocument.getContent());
        existingDoc.setCategory(updatedDocument.getCategory());
        existingDoc.setTags(updatedDocument.getTags());
        existingDoc.setUpdatedAt(LocalDateTime.now());
        
        Document savedDocument = documentRepository.save(existingDoc);
        
        // 更新向量索引
        CompletableFuture.runAsync(() -> {
            try {
                createVectorIndex(savedDocument);
            } catch (Exception e) {
                log.error("更新向量索引失败", e);
            }
        });
        
        return savedDocument;
    }
    
    // 删除文档
    public void deleteDocument(String id) {
        // 删除数据库记录
        documentRepository.deleteById(id);
        
        // 删除向量索引
        String vectorKey = "doc:vector:" + id;
        String metadataKey = "doc:meta:" + id;
        redisTemplate.delete(Arrays.asList(vectorKey, metadataKey));
    }
    
    // 批量创建向量索引
    @Async
    public void batchCreateVectorIndex() {
        List<Document> documents = documentRepository.findAll();
        
        for (Document document : documents) {
            try {
                createVectorIndex(document);
            } catch (Exception e) {
                log.error("批量创建向量索引失败，文档ID: {}", document.getId(), e);
            }
        }
    }
    
    // 辅助方法：Map转向量
    private float[] mapToVector(Map<Object, Object> map) {
        float[] vector = new float[map.size()];
        for (Map.Entry<Object, Object> entry : map.entrySet()) {
            int index = Integer.parseInt(entry.getKey().toString());
            vector[index] = Float.parseFloat(entry.getValue().toString());
        }
        return vector;
    }
}
```

### RedisSearch向量搜索实现

```java
@Service
public class RedisSearchVectorService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    private final MiniLMModel vectorModel = new MiniLMModel();
    
    // 创建向量索引
    public void createVectorIndex() {
        // 创建索引定义
        IndexDefinition indexDefinition = IndexDefinition.builder()
            .on(IndexType.HASH)
            .prefix("doc:")
            .withFields(
                Field.tag("title").sortable(),
                Field.tag("category").sortable(),
                Field.text("content"),
                Field.vector("vector", 384, VectorAlgo.HNSW, Map.of(
                    "TYPE", "FLOAT32",
                    "DIM", 384,
                    "DISTANCE_METRIC", "COSINE"
                ))
            )
            .build();
        
        // 创建索引
        redisTemplate.execute((RedisCallback<Void>) connection -> {
            Jedis jedis = (Jedis) connection.getNativeConnection();
            jedis.ftCreate("doc-index", IndexOptions.defaultOptions(), indexDefinition);
            return null;
        });
    }
    
    // 添加文档到索引
    public void addDocumentToIndex(String id, String title, String content, String category, float[] vector) {
        String key = "doc:" + id;
        
        Map<String, Object> fields = new HashMap<>();
        fields.put("title", title);
        fields.put("content", content);
        fields.put("category", category);
        fields.put("vector", vector);
        
        redisTemplate.opsForHash().putAll(key, fields);
    }
    
    // 向量搜索
    public List<DocumentSearchResult> searchByVector(String query, int topK, String category) {
        // 编码查询文本为向量
        float[] queryVector = vectorModel.encode(query);
        
        // 构建查询
        StringBuilder queryBuilder = new StringBuilder("*=>[KNN ");
        queryBuilder.append(topK);
        queryBuilder.append(" @vector $query_vector");
        
        if (category != null && !category.isEmpty()) {
            queryBuilder.append(" @category:{").append(category).append("}");
        }
        queryBuilder.append("]");
        
        // 构建参数
        Map<String, Object> params = new HashMap<>();
        params.put("query_vector", vectorToBytes(queryVector));
        
        // 执行搜索
        SearchResult searchResult = redisTemplate.execute((RedisCallback<SearchResult>) connection -> {
            Jedis jedis = (Jedis) connection.getNativeConnection();
            return jedis.ftSearch("doc-index", queryBuilder.toString(), params);
        });
        
        // 转换结果
        List<DocumentSearchResult> results = new ArrayList<>();
        for (Document doc : searchResult.getDocuments()) {
            DocumentSearchResult result = new DocumentSearchResult();
            result.setId(doc.getId());
            result.setTitle((String) doc.get("title"));
            result.setCategory((String) doc.get("category"));
            result.setScore(doc.getScore());
            results.add(result);
        }
        
        return results;
    }
    
    // 辅助方法：向量转字节数组
    private byte[] vectorToBytes(float[] vector) {
        ByteBuffer buffer = ByteBuffer.allocate(vector.length * 4);
        for (float v : vector) {
            buffer.putFloat(v);
        }
        return buffer.array();
    }
}
```

## 最佳实践与性能优化

### Redis缓存最佳实践

1. **合理设置过期时间**：根据数据更新频率设置合适的TTL
2. **使用合适的数据结构**：根据场景选择最合适的数据类型
3. **避免大key**：将大对象拆分为多个小对象
4. **使用管道**：批量操作时使用管道提高性能
5. **监控内存使用**：定期监控Redis内存使用情况

```java
@Service
public class OptimizedCacheService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    // 使用管道批量操作
    public void batchSet(Map<String, Object> keyValuePairs, long timeout, TimeUnit unit) {
        redisTemplate.executePipelined((RedisCallback<Object>) connection -> {
            for (Map.Entry<String, Object> entry : keyValuePairs.entrySet()) {
                connection.set(entry.getKey().getBytes(), 
                              SerializationUtils.serialize(entry.getValue()),
                              Expiration.seconds(unit.toSeconds(timeout)), 
                              RedisStringCommands.SetOption.UPSERT);
            }
            return null;
        });
    }
    
    // 使用Lua脚本保证原子性
    public boolean distributedLock(String lockKey, String requestId, long expireTime) {
        String luaScript = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
        
        Long result = redisTemplate.execute(
            (RedisCallback<Long>) connection -> 
                connection.eval(luaScript.getBytes(), 
                              ReturnType.INTEGER, 
                              1, 
                              lockKey.getBytes(), 
                              requestId.getBytes()));
        
        return result != null && result == 1;
    }
    
    // 使用布隆过滤器防止缓存穿透
    public boolean mightContain(String key) {
        return redisTemplate.opsForValue().getBit("bloom:filter", key.hashCode());
    }
    
    // 使用缓存预热
    @PostConstruct
    public void warmUpCache() {
        List<Document> documents = documentRepository.findAll();
        
        redisTemplate.executePipelined((RedisCallback<Object>) connection -> {
            for (Document doc : documents) {
                String key = "doc:" + doc.getId();
                connection.set(key.getBytes(), 
                              SerializationUtils.serialize(doc), 
                              Expiration.hours(1), 
                              RedisStringCommands.SetOption.UPSERT);
            }
            return null;
        });
    }
}
```

### 向量存储最佳实践

1. **批量处理**：批量编码和存储向量提高效率
2. **异步处理**：使用异步方式创建向量索引
3. **增量更新**：只更新变更的文档向量
4. **分区存储**：按类别或时间分区存储向量
5. **定期维护**：定期清理无效向量索引

```java
@Service
public class OptimizedVectorService {
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    private final MiniLMModel vectorModel = new MiniLMModel();
    private final ExecutorService executorService = Executors.newFixedThreadPool(10);
    
    // 批量编码
    public Map<String, float[]> batchEncode(Map<String, String> textMap) {
        Map<String, float[]> vectorMap = new HashMap<>();
        
        List<CompletableFuture<Void>> futures = new ArrayList<>();
        
        for (Map.Entry<String, String> entry : textMap.entrySet()) {
            String id = entry.getKey();
            String text = entry.getValue();
            
            CompletableFuture<Void> future = CompletableFuture.runAsync(() -> {
                float[] vector = vectorModel.encode(text);
                synchronized (vectorMap) {
                    vectorMap.put(id, vector);
                }
            }, executorService);
            
            futures.add(future);
        }
        
        // 等待所有任务完成
        CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();
        
        return vectorMap;
    }
    
    // 分区存储
    public void storeVectorByPartition(String id, float[] vector, String partition) {
        String key = String.format("vector:%s:%s", partition, id);
        redisTemplate.opsForHash().putAll(key, vectorToMap(vector));
        redisTemplate.expire(key, 30, TimeUnit.DAYS);
    }
    
    // 增量更新
    @EventListener
    public void handleDocumentUpdateEvent(DocumentUpdateEvent event) {
        String id = event.getDocumentId();
        String content = event.getContent();
        String partition = event.getPartition();
        
        CompletableFuture.runAsync(() -> {
            try {
                float[] vector = vectorModel.encode(content);
                storeVectorByPartition(id, vector, partition);
            } catch (Exception e) {
                log.error("增量更新向量失败", e);
            }
        }, executorService);
    }
    
    // 定期维护
    @Scheduled(cron = "0 0 2 * * ?") // 每天凌晨2点执行
    public void maintainVectorIndex() {
        // 清理孤立向量
        Set<String> allVectorKeys = redisTemplate.keys("vector:*");
        
        for (String vectorKey : allVectorKeys) {
            String docId = extractDocId(vectorKey);
            
            // 检查文档是否存在
            if (!documentRepository.existsById(docId)) {
                redisTemplate.delete(vectorKey);
            }
        }
    }
    
    // 辅助方法
    private Map<String, String> vectorToMap(float[] vector) {
        Map<String, String> map = new HashMap<>();
        for (int i = 0; i < vector.length; i++) {
            map.put(String.valueOf(i), String.valueOf(vector[i]));
        }
        return map;
    }
    
    private String extractDocId(String vectorKey) {
        // 从key中提取文档ID
        String[] parts = vectorKey.split(":");
        return parts[parts.length - 1];
    }
}
```

## 总结

Redis缓存和向量存储是现代应用中不可或缺的技术组件。Redis提供了高性能的缓存解决方案，而向量存储则为AI应用提供了强大的语义搜索能力。

通过结合Spring Data Redis和All MiniLM L6 V2向量模型，我们可以构建高效的文本检索系统，实现基于语义的相似度搜索。在实际应用中，需要根据业务需求选择合适的缓存策略、向量索引结构和优化方案，以达到最佳性能。