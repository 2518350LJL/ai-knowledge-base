package com.kb.demo.performance

import io.gatling.core.Predef._
import io.gatling.http.Predef._
import scala.concurrent.duration._

/**
 * AI 知识库性能测试场景
 * 
 * 测试场景：
 * 1. 向量检索性能测试
 * 2. 问答接口 QPS 测试
 * 3. 文档上传并发测试
 * 
 * 运行命令：mvn gatling:test
 */
class AiKnowledgeBaseSimulation extends Simulation {

  // 配置基础 URL
  val baseUrl = System.getProperty("baseUrl", "http://localhost:8080")
  
  // HTTP 配置
  val httpProtocol = http
    .baseUrl(baseUrl)
    .acceptHeader("application/json")
    .acceptEncodingHeader("gzip, deflate")
    .userAgentHeader("Gatling Performance Test")

  // ========== 场景1：向量检索性能测试 ==========
  val vectorSearchScenario = scenario("向量检索性能测试")
    .exec(http("搜索-Spring Boot")
      .get("/api/vector-search")
      .queryParam("query", "Spring Boot")
      .queryParam("maxResults", "10")
      .check(status.is(200))
      .check(jsonPath("$").exists)
    )
    .pause(1)
    .exec(http("搜索-Java编程")
      .get("/api/vector-search")
      .queryParam("query", "Java编程")
      .queryParam("maxResults", "10")
      .check(status.is(200))
    )
    .pause(1)
    .exec(http("搜索-人工智能")
      .get("/api/vector-search")
      .queryParam("query", "人工智能")
      .queryParam("maxResults", "5")
      .check(status.is(200))
    )

  // ========== 场景2：问答接口 QPS 测试 ==========
  val chatScenario = scenario("问答接口 QPS 测试")
    .exec(http("问答-什么是Spring Boot")
      .post("/api/chat/stream")
      .body(StringBody("""{"question": "什么是Spring Boot？", "sessionId": "test-session-1", "modelName": "deepseek"}"""))
      .asJson
      .check(status.is(200))
    )
    .pause(2)
    .exec(http("问答-Java特性")
      .post("/api/chat/stream")
      .body(StringBody("""{"question": "Java有哪些核心特性？", "sessionId": "test-session-2", "modelName": "qwen"}"""))
      .asJson
      .check(status.is(200))
    )

  // ========== 场景3：文档列表查询测试 ==========
  val documentListScenario = scenario("文档列表查询测试")
    .exec(http("获取文档列表")
      .get("/api/documents")
      .queryParam("page", "0")
      .queryParam("size", "20")
      .check(status.is(200))
    )
    .pause(1)
    .exec(http("获取文档详情")
      .get("/api/documents/1")
      .check(status.in(200, 404)) // 允许404（文档可能不存在）
    )

  // ========== 场景4：Dashboard 统计查询测试 ==========
  val dashboardScenario = scenario("Dashboard 统计查询测试")
    .exec(http("获取缓存统计")
      .get("/api/analytics/cache-stats")
      .check(status.is(200))
    )
    .pause(1)
    .exec(http("获取评分统计")
      .get("/api/analytics/evaluation-stats")
      .check(status.is(200))
    )

  // ========== 负载模拟策略 ==========
  
  // 策略1：逐步增加用户（模拟真实流量）
  val rampUpUsers = rampUsers(50).during(30.seconds)
  
  // 策略2：恒定用户并发
  val constantUsers = constantUsersPerSec(10).during(60.seconds)
  
  // 策略3：峰值压力测试
  val peakLoad = atOnceUsers(100)

  // ========== 执行测试场景 ==========
  setUp(
    // 向量检索：50个用户在30秒内逐步增加
    vectorSearchScenario.inject(rampUpUsers).protocols(httpProtocol),
    
    // 文档列表：恒定10个用户/秒，持续60秒
    documentListScenario.inject(constantUsers).protocols(httpProtocol),
    
    // Dashboard：瞬间100个并发用户
    dashboardScenario.inject(peakLoad).protocols(httpProtocol)
  ).assertions(
    // 断言：全局成功率 > 95%
    global.successfulRequests.percent.gt(95),
    
    // 断言：P95 响应时间 < 2000ms
    global.responseTime.percentile3.lt(2000),
    
    // 断言：最大响应时间 < 5000ms
    global.responseTime.max.lt(5000)
  )
}
