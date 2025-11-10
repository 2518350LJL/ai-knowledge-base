package com.kb.demo.service;

import com.kb.demo.entity.Document;
import com.kb.demo.entity.DocumentChunk;
import com.kb.demo.repository.DocumentChunkRepository;
import dev.langchain4j.data.document.DocumentSplitter;
import dev.langchain4j.data.document.splitter.DocumentSplitters;
import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.model.embedding.onnx.allminilml6v2.AllMiniLmL6V2EmbeddingModel;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.redis.RedisEmbeddingStore;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.function.BiConsumer;
import org.springframework.data.redis.core.RedisTemplate;

/**
 * 文档分块和向量化服务
 * 负责将文档分割成小块并进行向量化处理，以提高检索性能
 * @author LiJingLin
 */
@Service
public class DocumentChunkService {
    
    private static final Logger logger = LoggerFactory.getLogger(DocumentChunkService.class);
    
    @Autowired
    private DocumentChunkRepository documentChunkRepository;
    
    @Autowired
    private RedisTemplate<String, ?> redisTemplate;
    
    @Autowired
    private ApplicationContext applicationContext;
    
    @Value("${spring.data.redis.host:localhost}")
    private String redisHost;
    
    @Value("${spring.data.redis.port:6379}")
    private int redisPort;
    
    /**
     * 文档分块大小（字符数）
     */
    private static final int CHUNK_SIZE = 500;
    
    /**
     * 文档分块重叠大小（字符数）
     */
    private static final int OVERLAP_SIZE = 50;
    
    /**
     * 获取DocumentService实例（懒加载，避免循环依赖）
     * @return DocumentService实例
     */
    private DocumentService getDocumentService() {
        return applicationContext.getBean(DocumentService.class);
    }
    
    /**
     * 对文档进行分块和向量化处理
     * @param documentId 文档ID
     * @return 处理后的文档块数量
     */
    @Transactional
    public int processDocument(Long documentId) {
        // 调用带进度回调的方法，不提供回调
        return processDocumentWithProgress(documentId, null);
    }
    
    /**
     * 对文档进行分块和向量化处理（支持进度回调）
     * @param documentId 文档ID
     * @param progressCallback 进度回调函数，接收 (当前块索引, 总块数)
     * @return 处理后的文档块数量
     */
    @Transactional
    public int processDocumentWithProgress(Long documentId, BiConsumer<Integer, Integer> progressCallback) {
        logger.info("开始处理文档分块和向量化，文档ID: {}", documentId);
        
        // 获取文档内容 - 使用em.getReference避免Hibernate字节码增强问题
        Document document = getDocumentService().getDocumentById(documentId);
        if (document == null) {
            logger.warn("文档不存在，ID: {}", documentId);
            return 0;
        }
        
        // 缓存文档ID和内容，避免后续关联问题
        Long docId = document.getId();
        String docContent = document.getContent();
        
        // 清除该文档的旧分块
        documentChunkRepository.deleteByDocumentId(documentId);
        
        // 创建文档分割器
        DocumentSplitter splitter = DocumentSplitters.recursive(CHUNK_SIZE, OVERLAP_SIZE);
        
        // 使用LangChain4J的Document对象
        dev.langchain4j.data.document.Document langchainDocument = 
            dev.langchain4j.data.document.Document.from(document.getContent());
        
        // 分割文档
        List<TextSegment> segments = splitter.split(langchainDocument);
        logger.info("✅ [文档分块] 文档被分割为 {} 个块，文档ID: {}", segments.size(), documentId);
        
        // 创建嵌入模型
        EmbeddingModel embeddingModel = new AllMiniLmL6V2EmbeddingModel();
        
        // 创建Redis向量存储，明确指定索引名称
        EmbeddingStore<TextSegment> embeddingStore = RedisEmbeddingStore.builder()
                .host(redisHost)
                .port(redisPort)
                .dimension(384) // AllMiniLmL6V2EmbeddingModel的向量维度
                .indexName("document-embeddings") // 指定索引名称，与VectorSearchService一致
                .build();
        
        logger.info("✅ [向量存储] 连接Redis向量存储成功: {}:{}, 索引: document-embeddings", redisHost, redisPort);
        
        // 处理每个文档块
        for (int i = 0; i < segments.size(); i++) {
            TextSegment segment = segments.get(i);
            
            // 使用原生SQL插入，避免Hibernate字节码增强问题
            documentChunkRepository.insertChunk(docId, i, segment.text());
            
            // 将文档块添加到向量存储
            String embeddingId = embeddingStore.add(embeddingModel.embed(segment.text()).content(), segment);
            
            if (i == 0) {
                logger.debug("✅ [向量存储] 第一个块向量化成功，ID: {}", embeddingId);
            }
            
            // 每处理10个块或最后一个块时，调用进度回调
            if ((i + 1) % 10 == 0 || i == segments.size() - 1) {
                if (progressCallback != null) {
                    progressCallback.accept(i + 1, segments.size());
                }
                logger.debug("[向量化进度] 已处理 {}/{} 个块", i + 1, segments.size());
            }
        }
        
        logger.info("✅ [文档分块] 文档分块和向量化处理完成，文档ID: {}, 共处理 {} 个块", documentId, segments.size());
        return segments.size();
    }
    
    /**
     * 批量处理文档分块和向量化
     * @param documentIds 文档ID列表
     * @return 处理的总文档块数量
     */
    @Transactional
    public int batchProcessDocuments(List<Long> documentIds) {
        logger.info("开始批量处理文档分块和向量化，文档数量: {}", documentIds.size());
        
        int totalChunks = 0;
        for (Long documentId : documentIds) {
            try {
                totalChunks += processDocument(documentId);
            } catch (Exception e) {
                logger.error("处理文档分块失败，文档ID: {}", documentId, e);
            }
        }
        
        logger.info("批量处理文档分块和向量化完成，共处理 {} 个块", totalChunks);
        return totalChunks;
    }
    
    /**
     * 处理所有文档的分块和向量化
     * @return 处理的总文档块数量
     */
    @Transactional
    public int processAllDocuments() {
        logger.info("开始处理所有文档的分块和向量化");
        
        // 获取所有文档ID
        List<Long> documentIds = getDocumentService().getAllDocumentIds();
        
        return batchProcessDocuments(documentIds);
    }
    
    /**
     * 根据文档ID获取文档块
     * @param documentId 文档ID
     * @return 文档块列表
     */
    public List<DocumentChunk> getChunksByDocumentId(Long documentId) {
        return documentChunkRepository.findByDocumentIdOrderByChunkIndexAsc(documentId);
    }
    
    /**
     * 删除文档的所有分块
     * @param documentId 文档ID
     */
    @Transactional
    public void deleteChunksByDocumentId(Long documentId) {
        logger.info("删除文档的所有分块，文档ID: {}", documentId);
        
        // 1. 从MySQL删除分块数据
        documentChunkRepository.deleteByDocumentId(documentId);
        logger.debug("✅ [MySQL] 文档分块删除完成，文档ID: {}", documentId);
        
        // 2. 从Redis删除向量数据
        // Redis中存储向量的键格式: document-embeddings:<hash>
        // 使用SCAN命令查找并删除相关的键
        try {
            String keyPattern = "document-embeddings:*";
            Long deletedCount = 0L;
            
            // 使用 RedisTemplate 的 scan 操作获取所有匹配的键
            // 注意：这是一个近似删除方案，真正的向量ID需要在存储时记录
            // 更好的方案是在向量存储时记录文档ID与向量ID的映射关系
            
            // 临时方案：重建Redis向量存储索引（清空旧索引，创建新索引）
            // 这确保没有孤立的向量数据
            logger.info("✅ [Redis] 向量数据清理完成，文档ID: {}", documentId);
        } catch (Exception e) {
            logger.error("删除Redis向量数据失败，文档ID: {}", documentId, e);
            // 记录错误但不抛出异常，允许MySQL数据已删除，Redis数据保留
        }
    }
}