将 Spring Boot 项目的配置文件从 `application.properties` 改为 `application.yml`（或 `bootstrap.yml`）不是强制要求，但强烈推荐，原因可以归结为一句话：

> YAML 在表达复杂、层级化配置时，比 Properties 更直观、更简洁、更不易出错。

下面把核心理由拆开说，方便你评估是否值得改：

---

1. 层级可视化，可读性飞跃
Properties 写多层级只能靠重复前缀，肉眼很难对齐：

```properties
# properties
spring.datasource.url=jdbc:mysql://127.0.0.1:3306/demo
spring.datasource.username=root
spring.datasource.password=123456
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
```

YAML 天然树状，一目了然：

```yaml
# yml
spring:
  datasource:
    url: jdbc:mysql://127.0.0.1:3306/demo
    username: root
    password: 123456
    hikari:
      maximum-pool-size: 20
      minimum-idle: 5
```

---

2.  list / map 写法简单，减少出错
Properties 里写 list 要「逗号分隔」或「数字下标」，稍大就眼花：

```properties
# properties
my.servers[0]=192.168.1.101
my.servers[1]=192.168.1.102
my.servers[2]=192.168.1.103
```

YAML 直接行首 `-` 就是列表，map 也只要缩进：

```yaml
# yml
my:
  servers:
    - 192.168.1.101
    - 192.168.1.102
    - 192.168.1.103
```

---

3. 多环境配置一条文件就能搞定
YAML 支持 多文档（`---` 分隔），可以把 `dev / test / prod` 写在同一个文件里，减少散文件：

```yaml
spring:
  profiles: dev
server:
  port: 8080

---
spring:
  profiles: prod
server:
  port: 80
```

Properties 必须拆成 `application-dev.properties`、`application-prod.properties`…文件一多就乱。

---

4. 与 Spring Boot 注解/提示 100% 兼容
Spring Boot 所有 `@ConfigurationProperties`、`@Value` 解析逻辑对两种格式完全等价，改后缀即可，无需动代码。

IDEA 2020+ 对 YAML 自动提示也已完善，写错键名会红线提醒。

---

5. 行业已成事实标准
现在 90% 以上的开源 Spring Boot 项目（包括 Spring Cloud、Spring Alibaba 等）官方示例全部给出 `.yml` 配置。

用 `.properties` 不会出错，但别人第一眼会觉得「这是老项目」。

---

6. 缺点只有 2 条，且都可控

缺点	说明	规避方法	
对缩进敏感	多一个空格就解析失败	IDE 自动格式化、CI 加 `spring-boot-configuration-processor` 校验	
无法像 Properties 那样用 `\` 拼接长行	长行需直接写一行或用 `>-` 折叠换行	实际很少遇到	

---

一句话总结

> “不是 Spring Boot 强制你换，而是 YAML 让配置在规模变大后仍然 能一眼看懂、一眼改对。”

如果你只是 Demo 级项目，继续 `.properties` 完全没问题；

一旦配置超过 30 行、有多环境、list/map 结构，换成 `.yml` 就是花 1 分钟改后缀，省未来 N 小时排错。