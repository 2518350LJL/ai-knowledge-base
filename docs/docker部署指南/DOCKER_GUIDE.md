# Docker 部署指南

## 📦 快速开始

### 方式一：使用脚本（推荐）

#### Windows 环境
```bash
# 1. 构建镜像
docker-build.cmd
# 选择: 1-JVM版本 / 2-Native版本 / 3-构建所有

# 2. 启动服务
docker-start.cmd
# 选择: 1-仅中间件 / 2-完整开发环境 / 3-生产环境
```

### 方式二：手动命令

#### 1. 构建镜像

**JVM 版本（快速构建，5-10分钟）：**
```bash
docker build -t ai-knowledge-base:jvm-latest -f Dockerfile .
```

**GraalVM 原生镜像（性能最优，15-20分钟）：**
```bash
docker build -t ai-knowledge-base:native-latest -f Dockerfile.native .
```

#### 2. 启动服务

**开发环境（仅中间件）：**
```bash
docker-compose up -d mysql redis elasticsearch
```

**开发环境（完整）：**
```bash
docker-compose up -d
```

**生产环境：**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 🔍 服务访问

### 开发环境
- **应用后端**: http://localhost:8080
- **健康检查**: http://localhost:8080/actuator/health
- **MySQL**: localhost:3307（用户名: root，密码: root）
- **Redis**: localhost:6379
- **RedisInsight**: http://localhost:8001
- **Elasticsearch**: http://localhost:9200

### 生产环境
- **Nginx**: http://localhost（或 https://localhost）
- **应用后端**: http://localhost:8080（双实例）
- **MySQL**: localhost:3306
- **Redis**: localhost:6379
- **Elasticsearch**: http://localhost:9200

## 📊 监控与管理

### 查看服务状态
```bash
docker-compose ps
```

### 查看日志
```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f app
docker-compose logs -f mysql
docker-compose logs -f redis
```

### 重启服务
```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart app
```

### 停止服务
```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷（谨慎使用）
docker-compose down -v
```

## 🎯 性能对比

### JVM 版本
- **镜像体积**: ~250MB
- **启动时间**: ~30-60秒
- **内存占用**: ~512MB-1GB
- **适用场景**: 开发环境、快速迭代

### GraalVM 原生镜像版本
- **镜像体积**: <100MB
- **启动时间**: <50ms
- **内存占用**: <100MB
- **适用场景**: 生产环境、高性能场景

## 🛠️ 故障排查

### 应用无法启动
1. 检查中间件是否就绪：
```bash
docker-compose ps
```

2. 查看应用日志：
```bash
docker-compose logs app
```

3. 检查健康状态：
```bash
curl http://localhost:8080/actuator/health
```

### MySQL 连接失败
1. 确认 MySQL 容器运行中
2. 检查端口映射：`docker-compose ps mysql`
3. 测试连接：
```bash
docker exec -it kb-mysql mysql -uroot -proot ai_knowledge_base
```

### Redis 连接失败
1. 测试 Redis 连接：
```bash
docker exec -it kb-redis redis-cli ping
```

## 🔒 生产环境配置

### 环境变量配置
生产环境建议在 `.env` 文件中配置敏感信息：

```bash
# MySQL
MYSQL_ROOT_PASSWORD=YourStrongPassword123!

# Redis
REDIS_PASSWORD=YourRedisPassword123!

# JWT
JWT_SECRET=your-very-long-secret-key-minimum-256-bits-for-production

# AI 模型密钥
DASHSCOPE_API_KEY=sk-xxx
DEEPSEEK_API_KEY=sk-xxx
KIMI_API_KEY=sk-xxx
```

### SSL/HTTPS 配置
1. 将 SSL 证书放入 `nginx/ssl/` 目录
2. 修改 `nginx/nginx.conf`，取消注释 HTTPS 配置
3. 重启 Nginx：
```bash
docker-compose -f docker-compose.prod.yml restart nginx
```

## 📈 资源限制

### 开发环境推荐配置
- **CPU**: 4核心
- **内存**: 8GB
- **磁盘**: 20GB

### 生产环境推荐配置
- **CPU**: 8核心
- **内存**: 16GB
- **磁盘**: 50GB

## 🚀 CI/CD 集成

### GitHub Actions 示例
```yaml
- name: Build and Push Docker Image
  run: |
    docker build -t your-registry/ai-kb:${{ github.sha }} .
    docker push your-registry/ai-kb:${{ github.sha }}
```

## 📝 最佳实践

1. **开发环境**使用 JVM 版本，支持热重载
2. **生产环境**使用 GraalVM 原生镜像，性能最优
3. **定期备份**数据库和 Redis 数据
4. **监控资源**使用情况，及时调整资源限制
5. **日志轮转**避免日志文件过大
6. **定期更新**基础镜像和依赖版本
