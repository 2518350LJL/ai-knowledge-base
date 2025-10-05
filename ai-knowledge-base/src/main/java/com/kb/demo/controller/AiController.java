package com.kb.demo.controller;

import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.dashscope.QwenChatModel;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final ChatLanguageModel model = QwenChatModel.builder()
            .apiKey(System.getenv("DASHSCOPE_API_KEY"))
            .modelName("qwen-turbo")
            .build();

    @PostMapping("/ask")
    public Map<String, String> ask(@RequestBody String question) {
        return Map.of("answer", model.generate(question));
    }
}