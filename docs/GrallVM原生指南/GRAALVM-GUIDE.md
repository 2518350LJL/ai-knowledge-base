# GraalVM 原生镜像 & 虚拟线程使用指南

## 📋 目录

- [功能概述](#功能概述)
- [虚拟线程配置](#虚拟线程配置)
- [GraalVM 原生镜像](#graalvm-原生镜像)
- [构建步骤](#构建步骤)
- [性能对比](#性能对比)
- [常见问题](#常见问题)

---

## 🚀 功能概述

本项目已完整实现以下两大高性能特性：

### ✅ 虚拟线程（Virtual Threads - Project Loom）

**已实现内容：**
- ✅ Spring Boot 虚拟线程自动配置（`spring.threads.virtual.enabled=true`）
- ✅ 自定义虚拟线程执行器（`VirtualThreadConfig.java`）
- ✅ 异步任务自动使用虚拟线程
- ✅ 完整的虚拟线程监控工具

**性能优势：**
- 内存占用：**~1KB/线程**（传统线程 ~1MB）
- 并发能力：**百万级线程**
- 启动时间：**无额外开销**

### ✅ GraalVM 原生镜像（Native Image）

**已实现内容：**
- ✅ Maven 原生镜像插件完整配置
- ✅ 反射配置（`reflect-config.json`）
- ✅ 资源配置（`resource-config.json`）
- ✅ JNI 配置（`jni-config.json`）
- ✅ 原生镜像属性（`native-image.properties`）
- ✅ Dockerfile 多阶段构建
- ✅ Windows 构建脚本（`build-native.cmd`）
- ✅ 环境配置脚本（`setup-graalvm-env.cmd`）

**性能优势：**
- 启动时间：**<100ms**（传统 JVM ~3-5s）
- 内存占用：**~50-100MB**（传统 JVM ~200-500MB）
- CPU 开销：**更低**（AOT 编译）

---

## 🧵 虚拟线程配置

### 配置文件

#### `application.yml`
```yaml
spring:
  threads:
    virtual:
      enabled: true  # 启用虚拟线程
```

#### `VirtualThreadConfig.java`
自动配置虚拟线程执行器，替换传统线程池。

### 使用示例

```java
@Service
public class MyService {
    
    @Async  // 自动使用虚拟线程
    public CompletableFuture<String> asyncTask() {
        // 任务逻辑
        return CompletableFuture.completedFuture("完成");
    }
    
    // 手动创建虚拟线程
    public void manualVirtualThread() {
        Thread.startVirtualThread(() -> {
            System.out.println("虚拟线程执行中...");
        });
    }
}
```

### 验证虚拟线程

启动应用后，查看日志：

```
✓ 虚拟线程执行器已启用 - 支持高并发场景
  └─ 线程模式: JDK 21+ Virtual Threads (Project Loom)
  └─ 内存优势: ~1KB/线程 (传统线程 ~1MB/线程)
  └─ 并发能力: 百万级
```

---

## 🏗️ GraalVM 原生镜像

### 前置要求

1. **安装 GraalVM JDK 21**
   - 下载地址: https://www.graalvm.org/downloads/
   - 你的路径: `C:\graalvm\graalvm-jdk-21.0.8+12.1`

2. **安装 Native Image**
   ```cmd
   gu install native-image
   ```

3. **Windows 需要 Visual Studio Build Tools**
   - 下载: https://visualstudio.microsoft.com/downloads/
   - 安装 "Desktop development with C++"

---

## 🔨 构建步骤

### 方式一：一键构建（推荐）

#### 1. 配置 GraalVM 环境
```cmd
setup-graalvm-env.cmd
```

此脚本会：
- ✅ 检查 GraalVM 安装
- ✅ 配置环境变量（JAVA_HOME, PATH）
- ✅ 验证 native-image 工具
- ✅ 自动安装 Native Image（如果缺失）

#### 2. 构建原生镜像
```cmd
build-native.cmd
```

构建过程：
- [1/4] 检查环境
- [2/4] 清理旧构建
- [3/4] 编译 Java 代码
- [4/4] 构建原生镜像（**5-10 分钟**）

#### 3. 运行原生镜像
```cmd
target\ai-knowledge-base.exe
```

### 方式二：手动构建

```cmd
# 1. 设置环境变量
set JAVA_HOME=C:\graalvm\graalvm-jdk-21.0.8+12.1
set PATH=%JAVA_HOME%\bin;%PATH%

# 2. 清理并编译
mvn clean package -DskipTests

# 3. 构建原生镜像
mvn -Pnative native:compile -DskipTests

# 4. 运行
target\ai-knowledge-base.exe
```

### 方式三：Docker 构建

```cmd
# 构建原生镜像容器
docker build -f Dockerfile.native -t ai-knowledge-base:native .

# 运行容器
docker run -p 8080:8080 \
  -e DB_HOST=host.docker.internal \
  -e REDIS_HOST=host.docker.internal \
  ai-knowledge-base:native
```

---

## 📊 性能对比

### 启动时间对比

| 模式 | 启动时间 | 说明 |
|------|---------|------|
| 传统 JVM | 3-5 秒 | 需要 JIT 预热 |
| **GraalVM 原生镜像** | **<100ms** | AOT 编译 |

### 内存占用对比

| 模式 | 初始内存 | 峰值内存 |
|------|---------|---------|
| 传统 JVM | 200-300 MB | 500-1000 MB |
| **GraalVM 原生镜像** | **50-100 MB** | **150-200 MB** |

### 并发能力对比（虚拟线程）

| 线程类型 | 每线程内存 | 最大并发 |
|---------|-----------|---------|
| 平台线程 | ~1 MB | ~数千 |
| **虚拟线程** | **~1 KB** | **~百万** |

---

## ❓ 常见问题

### 1. 构建失败：内存不足

**问题：**
```
Error: Image build request failed with exit status 137
```

**解决方案：**
- 增加可用内存（建议 8GB+）
- 配置 Maven 内存：
  ```cmd
  set MAVEN_OPTS=-Xmx4g
  ```

### 2. 反射相关错误

**问题：**
```
ClassNotFoundException or NoSuchMethodException at runtime
```

**解决方案：**
编辑 `src/main/resources/META-INF/native-image/.../reflect-config.json`，添加缺失的类：

```json
{
  "name": "com.your.Class",
  "allDeclaredFields": true,
  "allDeclaredMethods": true,
  "allDeclaredConstructors": true
}
```

### 3. 某些库不支持原生镜像

**常见不支持的库：**
- `cglib`（动态代理）
- `javassist`（字节码生成）
- 部分 `JNI` 依赖

**解决方案：**
- 使用替代库
- 添加 `--initialize-at-build-time` 配置
- 提供 JNI 配置

### 4. 虚拟线程未启用

**验证方法：**
```java
System.out.println(Thread.currentThread().isVirtual());  // 应该返回 true
```

**检查配置：**
- ✅ `application.yml` 中 `spring.threads.virtual.enabled=true`
- ✅ 使用 JDK 21+
- ✅ `@Async` 方法在 Spring 管理的 Bean 中

### 5. Docker 构建超时

**问题：**
Docker 构建原生镜像时间过长（>30分钟）

**解决方案：**
- 增加 Docker 内存限制（8GB+）
- 使用本地 Maven 缓存：
  ```dockerfile
  VOLUME /root/.m2
  ```
- 使用分层构建（已配置）

### 6. Windows 构建工具问题

**问题：**
```
Could not find Visual Studio
```

**解决方案：**
1. 安装 Visual Studio Build Tools
2. 或安装完整版 Visual Studio
3. 在 "Developer Command Prompt for VS" 中运行构建

---

## 📈 监控与调优

### 虚拟线程监控

```java
@RestController
public class ThreadMonitorController {
    
    @Autowired
    private VirtualThreadConfig.VirtualThreadInfo threadInfo;
    
    @GetMapping("/api/thread-stats")
    public String getThreadStats() {
        return threadInfo.getStats();
    }
}
```

### 原生镜像性能分析

```cmd
# 启用性能分析
target\ai-knowledge-base.exe --verbose:gc
```

---

## 🎯 最佳实践

### 1. 虚拟线程适用场景
✅ **适合：**
- 高并发 I/O 密集型任务
- 大量阻塞操作（网络请求、文件读写）
- 需要大量并发连接的场景

❌ **不适合：**
- CPU 密集型任务
- 使用 `synchronized` 的代码（会固定到平台线程）
- 需要 `ThreadLocal` 的场景

### 2. 原生镜像适用场景
✅ **适合：**
- 微服务、Serverless
- 容器化部署
- 快速启动需求
- 低内存环境

❌ **不适合：**
- 依赖大量反射的框架
- 动态代理密集使用
- 频繁类加载

---

## 📚 参考资料

- [GraalVM 官方文档](https://www.graalvm.org/latest/docs/)
- [Spring Boot 虚拟线程](https://spring.io/blog/2023/09/09/all-together-now-spring-boot-3-2-graalvm-native-images-java-21-and-virtual)
- [Project Loom](https://openjdk.org/projects/loom/)
- [Native Image 兼容性](https://www.graalvm.org/native-image/libraries-and-frameworks/)

---

## 🆘 获取帮助

遇到问题？
1. 检查日志输出
2. 查看本文档的 [常见问题](#常见问题)
3. 提交 Issue 并附上：
   - 错误日志
   - 系统信息（`java -version`, `native-image --version`）
   - 构建命令
