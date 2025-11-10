package com.kb.demo.controller;

import com.kb.demo.service.AiService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * AI控制器
 * 提供AI问答功能，支持普通请求和流式响应
 * @author LiJingLin
 */
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private static final Logger logger = LoggerFactory.getLogger(AiController.class);
    
    @Autowired
    private AiService aiService;

    private final ExecutorService executor = Executors.newCachedThreadPool();

    @PostMapping("/ask")
    public Map<String, Object> ask(@RequestBody Map<String, String> request) {
        String question = request.get("question");
        String sessionId = request.get("sessionId");
        String model = request.get("model"); // 可选参数，不指定则使用默认模型
        
        if (model != null && !model.isEmpty()) {
            return aiService.askQuestion(question, sessionId, model);
        } else {
            return aiService.askQuestion(question, sessionId);
        }
    }

    @PostMapping(value = "/ask-stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"})
    public SseEmitter askStream(@RequestBody Map<String, String> request) {
        String question = request.get("question");
        String sessionId = request.get("sessionId");
        String model = request.get("model"); // 可选参数，不指定则使用默认模型
        
        logger.info("收到流式请求 - 问题: {}, 会话ID: {}, 模型: {}", question, sessionId, model);
        
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE);
        
        executor.execute(() -> {
            try {
                logger.info("开始处理流式请求 - 使用模型: {}", model != null && !model.isEmpty() ? model : "默认模型");
                if (model != null && !model.isEmpty()) {
                    aiService.askQuestionStream(question, sessionId, emitter, model);
                } else {
                    aiService.askQuestionStream(question, sessionId, emitter);
                }
                logger.info("流式请求处理完成");
            } catch (Exception e) {
                logger.error("处理流式请求时发生错误: {}", e.getMessage(), e);
                emitter.completeWithError(e);
            }
        });
        
        return emitter;
    }

    @PostMapping("/clear-cache")
    public Map<String, String> clearCache() {
        // 清除所有缓存，不限制于特定会话
        aiService.clearAllCache();
        
        return Map.of("message", "缓存已清除");
    }
    
    @GetMapping("/models")
    public Map<String, Object> getAvailableModels() {
        // 获取可用的模型列表
        return aiService.getAvailableModels();
    }
    
    @GetMapping("/session/{sessionId}")
    public Map<String, Object> getSessionInfo(@PathVariable String sessionId) {
        // 获取会话信息
        return aiService.getSessionInfo(sessionId);
    }
}