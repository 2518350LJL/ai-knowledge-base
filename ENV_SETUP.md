# 环境变量配置说明

## 重要提示
为了保护隐私和API密钥安全，`.env`文件已被添加到`.gitignore`中，不会被推送到远程仓库。

## 配置步骤

1. 复制环境变量模板文件：
   ```bash
   cp .env.template .env
   ```

2. 编辑`.env`文件，填入您的实际API密钥：
   - `DASHSCOPE_API_KEY`: 阿里云DashScope（通义千问）API密钥
   - `DEEPSEEK_API_KEY`: DeepSeek API密钥  
   - `KIMI_API_KEY`: Kimi（月之暗面）API密钥
   - `DB_HOST`, `DB_PORT`: 数据库配置
   - `REDIS_HOST`, `REDIS_PORT`: Redis配置
   - `ES_HOST`: Elasticsearch配置

3. 获取API密钥的方式：
   - **DashScope**: 访问 [阿里云DashScope控制台](https://dashscope.aliyun.com/) 注册并获取
   - **DeepSeek**: 访问 [DeepSeek控制台](https://platform.deepseek.com/) 注册并获取
   - **Kimi**: 访问 [Kimi控制台](https://kimi.moonshot.cn/) 注册并获取

## 安全提醒
- 请勿将包含真实API密钥的`.env`文件提交到版本控制系统
- 定期轮换API密钥以确保安全
- 在生产环境中使用环境变量而非`.env`文件