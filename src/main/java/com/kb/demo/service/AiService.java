package com.kb.demo.service;

import com.kb.demo.config.ModelConfig;
import com.kb.demo.entity.Document;
import com.kb.demo.repository.DocumentRepository;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.chat.StreamingChatLanguageModel;
import dev.langchain4j.model.output.Response;
import dev.langchain4j.model.StreamingResponseHandler;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * AI服务类
 * 提供AI问答功能，支持多种模型和流式响应
 * @author LiJingLin
 */
@Service
public class AiService {

    private static final Logger logger = LoggerFactory.getLogger(AiService.class);
    
    @Autowired
    private ModelFactory modelFactory;
    
    @Autowired
    private ModelConfig modelConfig;
    
    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private RedisTemplate<String, String> redisTemplate;
    
    @Autowired
    private VectorSearchService vectorSearchService;

    public Map<String, Object> askQuestion(String question, String sessionId) {
        return askQuestion(question, sessionId, modelConfig.getDefaultModel());
    }
    
    public Map<String, Object> askQuestion(String question, String sessionId, String modelName) {
        // 生成缓存键
        String cacheKey = "ai:answer:" + sessionId + ":" + question.hashCode() + ":" + modelName;
        
        // 尝试从缓存获取答案
        String cachedAnswer = redisTemplate.opsForValue().get(cacheKey);
        if (cachedAnswer != null) {
            return Map.of("answer", cachedAnswer, "fromCache", true, "model", modelName);
        }
        
        // 使用向量检索获取相关文档
        List<Document> relevantDocuments = vectorSearchService.searchDocuments(question);
        
        // 如果向量检索结果不足，补充获取知识库中的所有文档
        if (relevantDocuments.size() < 3) {
            List<Document> allDocuments = documentRepository.findAll();
            for (Document doc : allDocuments) {
                if (!relevantDocuments.contains(doc)) {
                    relevantDocuments.add(doc);
                    if (relevantDocuments.size() >= 5) { // 限制最多5个文档
                        break;
                    }
                }
            }
        }
        
        // 构建上下文
        String context = relevantDocuments.stream()
                .map(doc -> "标题: " + doc.getTitle() + "\n内容: " + doc.getContent())
                .collect(Collectors.joining("\n\n"));
        
        // 构建提示词
        String prompt = "请根据以下知识库内容回答问题。如果知识库中没有相关信息，请基于你的知识回答。\n\n" +
                "知识库内容:\n" + context + "\n\n" +
                "问题: " + question;
        
        // 获取指定模型
        ChatLanguageModel model = modelFactory.createModel(modelName);
        
        // 调用模型生成答案
        String answer = model.generate(prompt);
        
        // 将答案存入缓存，有效期5分钟
        redisTemplate.opsForValue().set(cacheKey, answer, 5, TimeUnit.MINUTES);
        
        return Map.of("answer", answer, "fromCache", false, "model", modelName);
    }

    public void askQuestionStream(String question, String sessionId, SseEmitter emitter) throws IOException {
        askQuestionStream(question, sessionId, emitter, modelConfig.getDefaultModel());
    }
    
    public void askQuestionStream(String question, String sessionId, SseEmitter emitter, String modelName) throws IOException {
        logger.info("开始处理流式请求 - 问题: {}, 会话ID: {}, 模型: {}", question, sessionId, modelName);
        
        // 生成缓存键
        String cacheKey = "ai:answer:" + sessionId + ":" + question.hashCode() + ":" + modelName;
        logger.debug("缓存键: {}", cacheKey);
        
        // 尝试从缓存获取答案
        String cachedAnswer = redisTemplate.opsForValue().get(cacheKey);
        if (cachedAnswer != null) {
            logger.info("从缓存获取答案");
            // 如果有缓存，逐个字符发送
            for (int i = 0; i < cachedAnswer.length(); i++) {
                String charToSend = String.valueOf(cachedAnswer.charAt(i));
                emitter.send(SseEmitter.event()
                        .name("message")
                        .data(charToSend));
                try {
                    Thread.sleep(30); // 模拟打字效果
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            emitter.send(SseEmitter.event()
                    .name("metadata")
                    .data(Map.of("fromCache", true, "model", modelName)));
            emitter.complete();
            return;
        }
        
        // 获取知识库中的所有文档
        List<Document> relevantDocuments = vectorSearchService.searchDocuments(question);
        logger.info("从向量检索获取到 {} 个相关文档", relevantDocuments.size());
        
        // 如果向量检索结果不足，补充获取知识库中的所有文档
        if (relevantDocuments.size() < 3) {
            List<Document> allDocuments = documentRepository.findAll();
            logger.info("从数据库获取到 {} 个文档", allDocuments.size());
            for (Document doc : allDocuments) {
                if (!relevantDocuments.contains(doc)) {
                    relevantDocuments.add(doc);
                    if (relevantDocuments.size() >= 5) { // 限制最多5个文档
                        break;
                    }
                }
            }
        }
        
        // 构建上下文
        String context = relevantDocuments.stream()
                .map(doc -> "标题: " + doc.getTitle() + "\n内容: " + doc.getContent())
                .collect(Collectors.joining("\n\n"));
        
        // 构建提示词
        String prompt = "请根据以下知识库内容回答问题。如果知识库中没有相关信息，请基于你的知识回答。\n\n" +
                "知识库内容:\n" + context + "\n\n" +
                "问题: " + question;
        logger.debug("构建的提示词: {}", prompt);
        
        // 获取指定流式模型
        logger.info("开始创建流式模型: {}", modelName);
        StreamingChatLanguageModel model = modelFactory.createStreamingModel(modelName);
        logger.info("流式模型创建成功: {}", modelName);
        
        // 使用流式API生成答案
        logger.info("开始调用流式模型生成答案");
        StringBuilder fullAnswer = new StringBuilder();
        
        // 使用流式API生成答案
        model.generate(prompt, new StreamingResponseHandler<AiMessage>() {
            @Override
            public void onNext(String token) {
                try {
                    fullAnswer.append(token);
                    emitter.send(SseEmitter.event()
                            .name("message")
                            .data(token));
                } catch (IOException e) {
                    logger.error("发送流式数据失败", e);
                }
            }
            
            @Override
            public void onComplete(Response<AiMessage> response) {
                try {
                    // 将完整答案存入缓存，有效期5分钟
                    redisTemplate.opsForValue().set(cacheKey, fullAnswer.toString(), 5, TimeUnit.MINUTES);
                    logger.debug("答案已存入缓存");
                    
                    emitter.send(SseEmitter.event()
                            .name("metadata")
                            .data(Map.of("fromCache", false, "model", modelName)));
                    emitter.complete();
                    logger.info("流式请求处理完成");
                } catch (IOException e) {
                    logger.error("完成流式请求失败", e);
                    emitter.completeWithError(e);
                }
            }
            
            @Override
            public void onError(Throwable error) {
                logger.error("流式模型生成答案出错", error);
                emitter.completeWithError(error);
            }
        });
    }

    public void clearSessionCache(String sessionId) {
        // 清除会话相关的所有缓存
        String pattern = "ai:answer:" + sessionId + ":*";
        redisTemplate.delete(redisTemplate.keys(pattern));
    }
    
    public void clearAllCache() {
        // 清除所有AI相关的缓存
        String pattern = "ai:answer:*";
        redisTemplate.delete(redisTemplate.keys(pattern));
    }
    
    // 获取可用的模型列表
    public Map<String, Object> getAvailableModels() {
        return Map.of(
            "models", List.of("qwen", "deepseek", "kimi", "ollama"),
            "default", modelConfig.getDefaultModel()
        );
    }
}