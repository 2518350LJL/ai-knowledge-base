package com.kb.demo.performance;

import com.kb.demo.entity.Document;
import com.kb.demo.service.ResponseEvaluationService;
import org.openjdk.jmh.annotations.*;
import org.openjdk.jmh.runner.Runner;
import org.openjdk.jmh.runner.options.Options;
import org.openjdk.jmh.runner.options.OptionsBuilder;

import java.util.concurrent.TimeUnit;

/**
 * JMH 微基准测试 - 核心服务性能测试
 * 
 * 运行方式：
 * 1. 编译：mvn clean compile test-compile
 * 2. 运行：java -cp target/classes:target/test-classes org.openjdk.jmh.Main
 * 
 * 测试指标：
 * - Throughput（吞吐量）：每秒操作数
 * - AverageTime（平均耗时）：平均每次操作耗时
 * - SampleTime（采样耗时）：P50/P95/P99 响应时间
 */
@BenchmarkMode({Mode.Throughput, Mode.AverageTime})
@OutputTimeUnit(TimeUnit.MILLISECONDS)
@State(Scope.Benchmark)
@Warmup(iterations = 2, time = 1)
@Measurement(iterations = 5, time = 1)
@Fork(1)
public class ServiceBenchmark {

    private ResponseEvaluationService evaluationService;
    private String testQuestion;
    private String testAnswer;

    @Setup
    public void setup() {
        // 模拟服务初始化（不需要真实 Spring 容器）
        evaluationService = new ResponseEvaluationService();
        
        testQuestion = "什么是 Spring Boot？";
        testAnswer = "Spring Boot 是一个基于 Spring 框架的开源 Java 框架，" +
                "它简化了 Spring 应用的初始搭建和开发过程。" +
                "Spring Boot 提供了自动配置、嵌入式服务器、生产就绪特性等功能，" +
                "使开发者能够快速构建独立的、生产级的应用程序。";
    }

    /**
     * 基准测试：评分服务性能
     * 测试评分算法的执行效率
     */
    @Benchmark
    public void testEvaluationService() {
        evaluationService.evaluateAnswer(
                "test-session",
                testQuestion,
                testAnswer,
                "qwen",
                1000L,
                3
        );
    }

    /**
     * 基准测试：文档对象创建性能
     */
    @Benchmark
    public Document testDocumentCreation() {
        Document doc = new Document();
        doc.setTitle("测试文档");
        doc.setContent("这是一个测试文档的内容，用于性能基准测试。");
        return doc;
    }

    /**
     * 基准测试：字符串操作性能
     * 模拟文本处理场景
     */
    @Benchmark
    public int testStringProcessing() {
        String text = testAnswer;
        String[] sentences = text.split("[。！？\\.!?]");
        int count = 0;
        for (String sentence : sentences) {
            if (sentence.length() > 10) {
                count++;
            }
        }
        return count;
    }

    /**
     * 主函数 - 运行所有基准测试
     */
    public static void main(String[] args) throws Exception {
        Options opt = new OptionsBuilder()
                .include(ServiceBenchmark.class.getSimpleName())
                .forks(1)
                .build();

        new Runner(opt).run();
    }
}
