# AI 知识库问答系统（RAG + LangChain4J）

>用 Java 全家桶 + LangChain4J 把“问答”做成能写进简历的企业级项目——从 GraalVM 原生镜像到 K8s GitOps，一套打通。

---

## 🧩 技术栈总览（开发初期即定版）

| 层级 | 技术选型 | 版本 | 作用 | 备注 |
| --- | --- | --- | --- | --- |
| **容器化** | Docker | ≥ 28.x | 镜像打包、本地联调 | 含 compose 一键起 |
| **编排** | Kubernetes | 1.32 | 生产集群、弹性伸缩 | kind 本地 + 云厂商 ACK |
| **包管理** | Helm | 3.15 | K8s 模板化发布 | 后续 GitOps 直接装 |
| **CI/CD** | GitHub Actions | 最新 | 构建→镜像→K8s 滚动 | 白嫖 2000 min/月 |
| **Git 平台** | Gitee | 最新 | 国内仓库+绿格子 | 可换 GitLab |
| **OS** | Windows 11 | 24H2 | 开发机 | 全线工具已验证 |
| **JVM** | GraalVM | 21.0.8+12.1 | AOT 原生镜像 | 启动 < 50 ms，内存 ↓ 60% |
| **构建** | Maven | 3.9.11 | 依赖+native 插件 | 与 GraalVM 官方配套 |
| **框架** | Spring Boot | 3.4.10 | 微服务底座 | 自带 native 支持 |
| **Web** | Spring Web | 6.2 | REST 接口 | 虚拟线程已开启 |
| **数据** | Spring Data JPA | 6.2 | ORM + 仓库 | 只负责结构化数据 |
| **缓存** | Spring Data Redis | 6.2 | 热点缓存、会话 | 纯 Redis，Stack 后续加 |
| **搜索** | Elasticsearch Java Client | 8.11 | 全文/向量检索 | LangChain4J 自动对接 |
| **AI 编排** | LangChain4J | 0.34.0 | RAG/Agent/记忆 | 15+ 模型/向量库热插拔 |
| **Embedding** | all-MiniLM-L6-v2 | 0.34.0 | 向量生成 | 本地 CPU 可跑 |
| 模型 | OpenAI GPT-3.5/4 | 最新 | 对话生成 | 可换 Qwen/DeepSeek/Ollama（无需翻墙） |
| **安全** | Spring Security | 6.2 | JWT + 角色 | 后续加 OAuth2 |
| **校验** | Spring Validation | 6.2 | 参数校验 | 统一异常返回 |
| **原生镜像** | Spring Boot GraalVM Plugin | 3.4.10 | 编译 60 M 可执行文件 | 容器镜像 < 100 M |
| **虚拟线程** | Project Loom | JDK 21 | 1 M 并发，内存省 90% | 默认开启 |
| **前端** | Vue 3 | 3.5.22 | 组合式 API | Vite 热更新 |
| **前端构建** | Vite | 7.1.7 | 秒级热重载 | 代理已配好 |
| **前端语言** | TypeScript | 5.9 | 类型安全 | Volar 语言服务器 |
| **状态** | Pinia | 3.0.3 | 全局 Store | 替代 Vuex |
| **UI** | Naive UI | 2.43.1 | 组件库 | 与 Vue3 完美契合 |
| **CSS** | Tailwind CSS | 4.1.14 | 原子类 | 无自定义样式 |
| **请求** | Axios | 1.12.2 | HTTP 客户端 | 已封装拦截器 |
| **图标** | @vicons/ionicons5 | 0.13.0 | 图标库 | 按需引入 |
| **图标** | @vicons/ionicons5 | 最新 | 图标库 | 按需引入 |
| **代码规范** | ESLint + Prettier | 最新 | 保存即格式化 | 已配好 |
| **构建** | pnpm | 9.15.9 | 快 3 倍、省磁盘 | 全局工具已装 |
| **数据库** | MySQL | 8.0 | 关系数据 | Docker 一键起 |
| **缓存/向量** | Redis | 7.x | 向量检索、会话 | LangChain4J 已对接 |
| **搜索引擎** | Elasticsearch | 7.17 | 全文/向量混合检索 | 后续换 ES 8 无感 |
| **OLAP** | Apache Doris | 2.0.3 | 万亿级明细分析 | 离线报表场景 |
| **向量扩展** | PGVector | 0.2 | PostgreSQL 向量字段 | 后续可选 |
| **Dev 工具** | Spring DevTools | 最新 | 热部署 | 开发阶段开启 |
| **测试** | JUnit 5 + Mockito | 5.11 | 单元+集成 | Testcontainers 已配 |
| **测试容器** | Testcontainers | 1.20 | 真实数据库测试 | CI 同样跑 |
| **监控** | Spring Boot Actuator | 3.4.0 | 健康/指标 | Prometheus 端点已开 |
| **链路追踪** | SkyWalking | 10.0 | 分布式追踪 | 后续上 |
| **Dashboard** | Grafana | 10.x | 可视化 | 后续上 |
| **网关** | Spring Cloud Gateway | 4.1 | 路由/限流 | 微服务阶段加 |
| **注册中心** | Nacos | 2.3 | 服务发现 | 后续加 |
| **安全网关** | Sentinel | 1.8 | 流控/熔断 | 后续加 |
| **链路** | Spring Cloud OpenFeign | 4.1 | HTTP 调用 | 后续加 |
| **消息** | Spring AMQP (RabbitMQ) | 3.1 | 异步解耦 | 后续加 |
| **任务** | Quartz | 2.3 | 分布式调度 | 后续加 |
| **存储** | MinIO | 2024 | S3 兼容对象存储 | 文件/图片场景 |
| **网关** | Spring Cloud Gateway | 4.1 | 路由/限流 | 微服务阶段加 |
| **注册中心** | Nacos | 2.3 | 服务发现 | 后续加 |
| **安全网关** | Sentinel | 1.8 | 流控/熔断 | 后续加 |
| **链路** | Spring Cloud OpenFeign | 4.1 | HTTP 调用 | 后续加 |
| **消息** | Spring AMQP (RabbitMQ) | 3.1 | 异步解耦 | 后续加 |
| **任务** | Quartz | 2.3 | 分布式调度 | 后续加 |
| **存储** | MinIO | 2024 | S3 兼容对象存储 | 文件/图片场景 |

---

## 🤖 模型配置

| 模型 | 配置 | 备注 |
| --- | --- | --- |
| OpenAI | `open-ai` | 默认模型 |
| 通义千问 | `dashscope` | 阿里云大模型 |
| DeepSeek | `deepseek` | 深度求索大模型 |
| Kimi | `kimi` | 月之暗面大模型 |
| Ollama | `ollama` | 本地部署模型 |

---

## 📦 依赖坐标（Maven）

```xml
<!--  Spring Boot 基座        -->
<parent>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-parent</artifactId>
  <version>3.4.10</version>
</parent>

<!--  Web 层                 -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-web</artifactId>
</dependency>

<!--  校验                   -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-validation</artifactId>
</dependency>

<!--  安全                   -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-security</artifactId>
</dependency>

<!--  数据                   -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-jpa</artifactId>
</dependency>
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-data-redis</artifactId>
</dependency>
<dependency>
  <groupId>mysql</groupId>
  <artifactId>mysql-connector-j</artifactId>
</dependency>

<!--  AI 编排               -->
<dependency>
  <groupId>dev.langchain4j</groupId>
  <artifactId>langchain4j-open-ai</artifactId>
  <version>0.34.0</version>
</dependency>
<dependency>
  <groupId>dev.langchain4j</groupId>
  <artifactId>langchain4j-dashscope</artifactId>
  <version>0.34.0</version>
</dependency>
<dependency>
  <groupId>dev.langchain4j</groupId>
  <artifactId>langchain4j-ollama</artifactId>
  <version>0.34.0</version>
</dependency>
<dependency>
  <groupId>dev.langchain4j</groupId>
  <artifactId>langchain4j-embeddings-all-minilm-l6-v2</artifactId>
  <version>0.34.0</version>
</dependency>
<dependency>
  <groupId>dev.langchain4j</groupId>
  <artifactId>langchain4j-redis</artifactId>
  <version>0.34.0</version>
</dependency>

<!--  原生镜像               -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>

<!--  配置处理               -->
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-configuration-processor</artifactId>
  <optional>true</optional>
</dependency>

<!--  环境变量处理           -->
<dependency>
  <groupId>io.github.cdimascio</groupId>
  <artifactId>dotenv-java</artifactId>
  <version>3.0.0</version>
</dependency>
<build>
  <plugins>
    <plugin>
      <groupId>org.hibernate.orm.tooling</groupId>
      <artifactId>hibernate-enhance-maven-plugin</artifactId>
      <version>${hibernate.version}</version>
      <executions>
        <execution>
          <id>enhance</id>
          <goals>
            <goal>enhance</goal>
          </goals>
          <configuration>
            <enableLazyInitialization>true</enableLazyInitialization>
            <enableDirtyTracking>true</enableDirtyTracking>
            <enableAssociationManagement>true</enableAssociationManagement>
          </configuration>
        </execution>
      </executions>
    </plugin>
    <plugin>
      <groupId>org.graalvm.buildtools</groupId>
      <artifactId>native-maven-plugin</artifactId>
    </plugin>
    <plugin>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-maven-plugin</artifactId>
      <configuration>
        <image>
          <builder>paketobuildpacks/builder:tiny</builder>
          <env>
            <BP_NATIVE_IMAGE>true</BP_NATIVE_IMAGE>
          </env>
        </image>
      </configuration>
    </plugin>
  </plugins>
</build>
```

---

## 🖥 前端技术栈锁定

| 类别 | 包 | 版本 | 用途 |
| --- | --- | --- | --- |
| 构建工具 | pnpm | 9.15.9 | 依赖管理 |
| 框架 | vue | 3.5.22 | 组合式 API |
| 路由 | vue-router | 4.5.1 | SPA 路由 |
| 状态 | pinia | 3.0.3 | 全局 Store |
| UI 组件 | naive-ui | 2.43.1 | 组件库 |
| CSS 原子 | tailwindcss | 4.1.14 | 零自定义样式 |
| 图标 | @vicons/ionicons5 | 0.13.0 | 图标按需 |
| HTTP | axios | 1.12.2 | 请求拦截 |
| 代码规范 | eslint + prettier | 最新 | 保存即格式化 |
| 语言服务器 | @vue/language-server | 1.6.5 | VSCode 提示 |

**前端初始化命令（锁定版本）**：
```bash
pnpm create vue@latest ai-assistant-front --typescript --router --pinia --eslint --prettier
cd ai-assistant-front
pnpm add naive-ui tailwindcss @vicons/ionicons5 axios
pnpm add -D @vue/language-server
```

---

## 🗄 数据库 & 中间件锁定版本

| 组件 | 版本 | 容器镜像 | 端口 | 备注 |
| --- | --- | --- | --- | --- |
| MySQL | 8.0 | `mysql:8.0` | 3307 | 关系数据 |
| Redis | 7-alpine | `redis:7-alpine` | 6379 | 缓存 + 向量 |
| Elasticsearch | 7.17.0 | `elastic/elasticsearch:7.17.0` | 9200 | 全文/向量 |
| Doris | 2.0.3-fe | `apache/doris:2.0.3-fe` | 8030/9030 | OLAP 报表 |
| MinIO | 2024 | `minio/minio:RELEASE.2024-02-17T01-15-57Z` | 9000/9001 | 对象存储 |

**一键起全套**（docker-compose.yml 已含）：
```bash
docker compose up -d
```

---

## 🔐 环境变量（开发阶段默认值）

| 变量 | 示例值 | 说明 |
| --- | --- | --- |
| `OPENAI_API_KEY` | sk-xxx | 调用 OpenAI |
| `DASHSCOPE_API_KEY` | sk-xxx | 调用通义千问 |
| `DEEPSEEK_API_KEY` | sk-xxx | 调用 DeepSeek |
| `KIMI_API_KEY` | sk-xxx | 调用 Kimi |
| `DB_HOST` | localhost | 数据库地址 |
| `DB_PORT` | 3307 | 数据库端口 |
| `REDIS_HOST` | localhost | Redis 地址 |
| `REDIS_PORT` | 6379 | Redis 端口 |
| `ES_HOST` | localhost:9200 | Elasticsearch 地址 |

---

## 📏 代码规范（IDE 已配置）

- Java：Google Java Format + Save Action
- Vue：ESLint + Prettier（保存即格式化）
- 提交信息：`feat: 新增问答接口` / `fix: 修复向量检索空指针`
- 分支模型：main → feature → PR → squash merge

---

## 🚀 性能基线（开发机实测）

| 指标 | 数值 | 环境 |
| --- | --- | --- |
| 启动时间 | < 50 ms | GraalVM 原生镜像 |
| 内存占用 | < 80 MB | 容器限制 128 M |
| 并发 QPS | 200+ | 虚拟线程 + Redis 缓存 |
| 镜像大小 | 60 M | 原生可执行文件 |
| 前端构建 | < 3 s | Vite + pnpm |

---

## 📌 后续迭代路线（已规划）

| 阶段 | 目标 | 技术点 |
| --- | --- | --- |
| V1.0 | 单模型问答 | LangChain4J + Redis 向量 |
| V1.1 | 流式输出 | Server-Sent Events |
| V1.2 | 多模型切换 | Qwen/Claude/Ollama |
| V1.3 | PDF 上传解析 | Apache Tika + 分块 |
| V1.4 | 权限体系 | Spring Security + JWT |
| V1.5 | 网关+注册 | Spring Cloud Gateway + Nacos |
| V2.0 | K8s GitOps | Helm + ArgoCD + SkyWalking |

---

## 📞 联系方式 & 贡献

- 项目地址（Gitee）：`https://gitee.com/lijinglin/ai-knowledge-base`
- 提交 PR → 自动 CI → 镜像构建 → K8s 滚动发布
- Issue 模板：Bug/Feature/Question 已内置

---

> **记住：技术栈一旦锁定，后续任何组件升级必须先更新本 README 并全体 Review！**