# Spring Security + JWT 认证授权系统

> 完整的前后端分离认证方案 | 基于 RBAC 的权限控制

---

## 📋 目录

1. [系统架构](#系统架构)
2. [核心技术](#核心技术)
3. [权限体系设计](#权限体系设计)
4. [实现细节](#实现细节)
5. [API 接口](#api-接口)
6. [前端集成](#前端集成)
7. [面试必备](#面试必备)
8. [测试验证](#测试验证)

---

## 系统架构

### 认证流程图

```
┌─────────┐      ┌─────────┐      ┌─────────┐
│  前端   │─────▶│  后端   │─────▶│  数据库 │
│ (Vue3)  │      │(Spring) │      │ (MySQL) │
└─────────┘      └─────────┘      └─────────┘
     │                │
     │  1.登录请求    │
     │───────────────▶│
     │                │  2.验证用户
     │                │─────────────▶
     │                │◀─────────────
     │  3.返回Token   │
     │◀───────────────│
     │                │
     │  4.携带Token   │
     │───────────────▶│
     │                │  5.验证Token
     │                │  6.检查权限
     │  7.返回数据    │
     │◀───────────────│
```

### 技术架构

```
前端层
├── Vue 3 + TypeScript
├── Pinia (状态管理)
├── Vue Router (路由守卫)
└── Axios (请求拦截)

后端层
├── Spring Security (安全框架)
├── JWT (JJWT 0.12.3)
├── BCrypt (密码加密)
└── JPA (用户数据持久化)

数据库
├── users (用户表)
├── roles (角色表)
├── permissions (权限表)
├── user_roles (用户-角色关联)
└── role_permissions (角色-权限关联)
```

---

## 核心技术

### 1. JWT (JSON Web Token)

#### 什么是 JWT？

JWT 是一种**无状态**的认证方案，token 包含三部分：

```
eyJhbGci...（Header）.eyJzdWI...（Payload）.sTPljM...（Signature）
```

- **Header**：算法类型（HS512）
- **Payload**：用户信息（username、过期时间）
- **Signature**：签名（防篡改）

#### JWT vs Session

| 对比项 | JWT | Session |
|--------|-----|---------|
| 状态 | 无状态 | 有状态 |
| 存储 | 客户端 | 服务端 |
| 扩展性 | 高（适合分布式） | 低（需共享 Session） |
| 安全性 | 需防 XSS | 需防 CSRF |
| 注销 | 需黑名单或短过期 | 直接删除 Session |

#### Token 类型

```yaml
Access Token:
  - 用途: 访问受保护资源
  - 有效期: 24 小时 (86400000 ms)
  - 存储: localStorage

Refresh Token:
  - 用途: 刷新 Access Token
  - 有效期: 7 天 (604800000 ms)
  - 存储: localStorage (生产环境建议 httpOnly Cookie)
```

---

### 2. Spring Security

#### 核心组件

```java
SecurityFilterChain           // 安全过滤链
  └── JwtAuthenticationFilter // JWT 认证过滤器
  └── AuthenticationProvider  // 认证提供者
  └── UserDetailsService      // 用户详情服务
  └── PasswordEncoder         // 密码编码器 (BCrypt)
```

#### 认证流程

```
1. 用户发送登录请求（username + password）
2. AuthenticationManager 调用 DaoAuthenticationProvider
3. 加载 UserDetails 并验证密码
4. 生成 JWT Token 返回给前端
5. 前端携带 Token 访问受保护接口
6. JwtAuthenticationFilter 验证 Token
7. 设置 SecurityContext
8. @PreAuthorize 检查权限
9. 返回数据或拒绝访问
```

---

## 权限体系设计

### RBAC 模型 (Role-Based Access Control)

```
User (用户)
  ├── 拥有多个 Role (角色)
  └── Role 拥有多个 Permission (权限)
      └── Permission 定义具体操作
```

### 角色定义

| 角色 | 描述 | 权限列表 |
|------|------|----------|
| **ADMIN** | 管理员 | 所有权限（6个） |
| **USER** | 普通用户 | 文档读写、问答、Dashboard（4个） |
| **GUEST** | 访客 | 文档只读、问答（2个） |

### 权限列表

| 权限代码 | 描述 | 应用场景 |
|----------|------|----------|
| `document:read` | 读取文档 | 查看文档列表、详情 |
| `document:write` | 编辑文档 | 创建、修改文档 |
| `document:delete` | 删除文档 | 删除文档及相关数据 |
| `qa:ask` | AI 问答 | 提问、查看回答 |
| `dashboard:view` | 查看面板 | 访问数据分析 Dashboard |
| `admin:manage` | 管理功能 | 系统管理、用户管理 |

### 权限矩阵

|  | ADMIN | USER | GUEST |
|---|:---:|:---:|:---:|
| 读取文档 | ✅ | ✅ | ✅ |
| 编辑文档 | ✅ | ✅ | ❌ |
| 删除文档 | ✅ | ❌ | ❌ |
| AI 问答 | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ❌ |
| 管理功能 | ✅ | ❌ | ❌ |

### 数据库设计

```sql
-- 用户表
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    nickname VARCHAR(100),
    enabled BOOLEAN DEFAULT TRUE,
    account_non_expired BOOLEAN DEFAULT TRUE,
    account_non_locked BOOLEAN DEFAULT TRUE,
    credentials_non_expired BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    last_login_at TIMESTAMP
);

-- 角色表
CREATE TABLE roles (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) UNIQUE NOT NULL,
    description VARCHAR(200),
    created_at TIMESTAMP
);

-- 权限表
CREATE TABLE permissions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) UNIQUE NOT NULL,
    description VARCHAR(200),
    created_at TIMESTAMP
);

-- 用户-角色关联表
CREATE TABLE user_roles (
    user_id BIGINT,
    role_id BIGINT,
    PRIMARY KEY (user_id, role_id)
);

-- 角色-权限关联表
CREATE TABLE role_permissions (
    role_id BIGINT,
    permission_id BIGINT,
    PRIMARY KEY (role_id, permission_id)
);
```

---

## 实现细节

### 1. JWT 工具类

```java
@Component
public class JwtTokenProvider {
    @Value("${jwt.secret}")
    private String secret;
    
    @Value("${jwt.expiration}")
    private Long expiration;
    
    // 生成 Token
    public String generateToken(UserDetails userDetails) {
        return Jwts.builder()
            .subject(userDetails.getUsername())
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + expiration))
            .signWith(getSigningKey())
            .compact();
    }
    
    // 验证 Token
    public Boolean validateToken(String token, UserDetails userDetails) {
        final String username = extractUsername(token);
        return (username.equals(userDetails.getUsername()) 
                && !isTokenExpired(token));
    }
    
    // 提取用户名
    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }
}
```

### 2. JWT 认证过滤器

```java
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    @Autowired
    private JwtTokenProvider tokenProvider;
    
    @Autowired
    private UserDetailsService userDetailsService;
    
    @Override
    protected void doFilterInternal(HttpServletRequest request, 
                                   HttpServletResponse response, 
                                   FilterChain filterChain) {
        // 1. 从请求头提取 JWT
        String jwt = getJwtFromRequest(request);
        
        if (StringUtils.hasText(jwt)) {
            // 2. 提取用户名
            String username = tokenProvider.extractUsername(jwt);
            
            // 3. 加载用户详情
            UserDetails userDetails = userDetailsService
                .loadUserByUsername(username);
            
            // 4. 验证 Token
            if (tokenProvider.validateToken(jwt, userDetails)) {
                // 5. 设置认证信息到 SecurityContext
                UsernamePasswordAuthenticationToken authentication = 
                    new UsernamePasswordAuthenticationToken(
                        userDetails, null, userDetails.getAuthorities()
                    );
                SecurityContextHolder.getContext()
                    .setAuthentication(authentication);
            }
        }
        
        filterChain.doFilter(request, response);
    }
    
    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) 
            && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
```

### 3. Security 配置

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {
    
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .authorizeHttpRequests(auth -> auth
                // 公开接口
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                // 其他接口需要认证
                .anyRequest().authenticated()
            )
            .sessionManagement(session -> 
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthFilter, 
                UsernamePasswordAuthenticationFilter.class);
        
        return http.build();
    }
    
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

### 4. 权限注解使用

```java
@RestController
@RequestMapping("/api/documents")
public class DocumentController {
    
    // 需要 document:read 权限
    @GetMapping
    @PreAuthorize("hasAuthority('document:read')")
    public ResponseEntity<Page<Document>> getAllDocuments() {
        // ...
    }
    
    // 需要 document:write 权限
    @PostMapping
    @PreAuthorize("hasAuthority('document:write')")
    public ResponseEntity<Document> createDocument(@RequestBody Document doc) {
        // ...
    }
    
    // 需要 document:delete 权限或 ADMIN 角色
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('document:delete') or hasRole('ADMIN')")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id) {
        // ...
    }
}
```

### 5. 自动初始化角色权限

```java
@Component
public class RolePermissionInitializer implements CommandLineRunner {
    
    @Override
    public void run(String... args) {
        // 创建权限
        Permission docRead = createPermission("document:read", "读取文档");
        Permission docWrite = createPermission("document:write", "编辑文档");
        // ...
        
        // 创建角色
        Role admin = createRole("ADMIN", "管理员", 
            Set.of(docRead, docWrite, docDelete, qaAsk, dashView, adminManage));
        Role user = createRole("USER", "普通用户", 
            Set.of(docRead, docWrite, qaAsk, dashView));
        Role guest = createRole("GUEST", "访客", 
            Set.of(docRead, qaAsk));
        
        // 创建默认管理员
        createDefaultAdmin();
    }
}
```

---

## API 接口

### 认证接口

#### 1. 用户登录

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

**响应：**
```json
{
  "accessToken": "eyJhbGci...",
  "refreshToken": "eyJhbGci...",
  "tokenType": "Bearer",
  "expiresIn": 86400000,
  "username": "admin",
  "email": "admin@example.com"
}
```

#### 2. 用户注册

```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "testuser",
  "password": "123456",
  "email": "test@example.com",
  "nickname": "测试用户",
  "phone": "13800138000"
}
```

**响应：**
```json
{
  "success": true,
  "message": "注册成功",
  "username": "testuser",
  "email": "test@example.com"
}
```

#### 3. 刷新 Token

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGci..."
}
```

**响应：**
```json
{
  "accessToken": "eyJhbGci...",
  "refreshToken": "eyJhbGci...",
  "tokenType": "Bearer",
  "expiresIn": 86400000,
  "username": "admin",
  "email": "admin@example.com"
}
```

### 受保护接口示例

```http
GET /api/documents
Authorization: Bearer eyJhbGci...
```

---

## 前端集成

### 1. Pinia Store (Token 管理)

```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/services/api'

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(localStorage.getItem('accessToken'))
  const refreshToken = ref(localStorage.getItem('refreshToken'))
  const username = ref(localStorage.getItem('username'))
  
  const isAuthenticated = computed(() => !!accessToken.value)
  
  const login = async (username: string, password: string) => {
    const response = await authApi.login(username, password)
    const data = response.data
    
    accessToken.value = data.accessToken
    refreshToken.value = data.refreshToken
    username.value = data.username
    
    localStorage.setItem('accessToken', data.accessToken)
    localStorage.setItem('refreshToken', data.refreshToken)
    localStorage.setItem('username', data.username)
  }
  
  const logout = () => {
    accessToken.value = null
    refreshToken.value = null
    username.value = null
    
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('username')
  }
  
  return { accessToken, isAuthenticated, login, logout }
})
```

### 2. Axios 请求拦截器

```typescript
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
})

// 自动添加 Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 处理 401 错误（Token 过期）
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // 尝试刷新 Token 或跳转登录
      const authStore = useAuthStore()
      authStore.logout()
      router.push('/login')
    }
    return Promise.reject(error)
  }
)
```

### 3. 路由守卫

```typescript
import { createRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  routes: [
    {
      path: '/login',
      component: LoginView,
      meta: { requiresAuth: false }
    },
    {
      path: '/',
      component: HomeView,
      meta: { requiresAuth: true }
    }
  ]
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
})
```

---

## 面试必备

### 1. 项目如何实现权限控制？

**回答模板：**

> "我的项目采用 **Spring Security + JWT** 实现了完整的 RBAC 权限体系：
> 
> **认证流程**：
> 1. 用户登录后返回 JWT AccessToken（24小时）和 RefreshToken（7天）
> 2. 前端每次请求携带 Token，后端通过 `JwtAuthenticationFilter` 验证并设置 SecurityContext
> 
> **权限模型**：
> 1. 设计了 3 个角色（ADMIN/USER/GUEST）和 6 个细粒度权限
> 2. 采用多对多关系存储（users ↔ roles ↔ permissions）
> 3. 使用 `@PreAuthorize` 注解进行方法级权限控制
> 
> **安全措施**：
> 1. 密码使用 BCrypt 加密
> 2. JWT 密钥 256 位，使用 HS512 算法
> 3. 禁用 CSRF（因为使用无状态 JWT）
> 4. 配置 CORS 允许前端跨域
> 5. 通过 `CommandLineRunner` 自动创建默认角色权限
> 
> **前端集成**：
> 1. Pinia 管理认证状态
> 2. Axios 拦截器自动添加 Authorization 头
> 3. 路由守卫拦截未登录访问
> 4. Token 存储在 localStorage（生产环境建议 httpOnly Cookie）"

---

### 2. JWT 的优缺点是什么？

**优点：**
- ✅ **无状态**：不需要服务端存储 Session，适合分布式系统
- ✅ **跨域支持**：可在多个域名间共享认证
- ✅ **移动端友好**：适合 APP、小程序
- ✅ **性能好**：减少数据库查询

**缺点：**
- ❌ **无法主动失效**：Token 签发后无法撤销，只能等待过期
- ❌ **Token 体积大**：比 Session ID 大，增加网络开销
- ❌ **安全性风险**：Token 泄露后在有效期内可被滥用

**解决方案：**
- 设置较短的过期时间
- 使用 Refresh Token 机制
- 敏感操作二次验证
- 维护 Token 黑名单（Redis）

---

### 3. 如何防止 Token 被盗用？

**防护措施：**

1. **HTTPS**：防止中间人攻击窃取 Token
2. **HttpOnly Cookie**：防止 XSS 攻击读取 Token（前端无法访问）
3. **SameSite Cookie**：防止 CSRF 攻击
4. **短期有效**：Access Token 设置短过期时间（如 15 分钟）
5. **Refresh Token 轮换**：每次刷新都生成新的 Refresh Token
6. **IP 白名单**：限制 Token 使用的 IP 范围
7. **设备指纹**：绑定 Token 到特定设备
8. **异常检测**：检测异常登录行为（如异地登录）

---

### 4. @PreAuthorize 和 @Secured 的区别？

| 注解 | SpEL 支持 | 角色前缀 | 复杂表达式 |
|------|----------|----------|------------|
| `@PreAuthorize` | ✅ 支持 | 自动添加 ROLE_ | ✅ 支持 |
| `@Secured` | ❌ 不支持 | 手动添加 ROLE_ | ❌ 不支持 |

**示例：**

```java
// @PreAuthorize（推荐）
@PreAuthorize("hasAuthority('document:write') or hasRole('ADMIN')")
@PreAuthorize("hasAnyAuthority('document:read', 'document:write')")
@PreAuthorize("#username == authentication.name")

// @Secured（不推荐）
@Secured("ROLE_ADMIN")
@Secured({"ROLE_USER", "ROLE_ADMIN"})
```

---

### 5. 如何实现单点登录（SSO）？

**基于 JWT 的 SSO 实现：**

```
┌─────────┐      ┌─────────┐      ┌─────────┐
│ 系统A   │      │ 认证中心 │      │ 系统B   │
└─────────┘      └─────────┘      └─────────┘
     │                │                │
     │ 1.跳转登录     │                │
     │───────────────▶│                │
     │                │ 2.登录成功     │
     │ 3.返回Token    │                │
     │◀───────────────│                │
     │                │                │
     │                │ 4.访问系统B    │
     │                │◀───────────────│
     │                │ 5.验证Token    │
     │                │───────────────▶│
```

**关键点：**
1. 统一认证中心签发 JWT
2. 多个系统共享相同的 JWT 密钥
3. Token 中包含用户身份和权限
4. 各系统独立验证 Token

---

### 6. 密码加密为什么用 BCrypt 而不是 MD5？

**BCrypt 优势：**

- ✅ **自动加盐**：每次加密结果不同，防止彩虹表攻击
- ✅ **慢哈希**：计算耗时，防止暴力破解
- ✅ **可调节复杂度**：可随硬件升级调整加密强度

**MD5 缺陷：**

- ❌ **固定输出**：相同密码哈希值相同
- ❌ **速度快**：容易暴力破解
- ❌ **已被破解**：存在碰撞攻击

**示例：**

```java
// BCrypt 加密
String password = "admin123";
String hashed = new BCryptPasswordEncoder().encode(password);
// 结果：$2a$10$8Z.../（每次不同）

// BCrypt 验证
boolean matches = new BCryptPasswordEncoder()
    .matches("admin123", hashed); // true
```

---

## 测试验证

### 1. 测试登录

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### 2. 测试受保护接口

```bash
# 获取 Token
TOKEN="eyJhbGci..."

# 访问受保护接口
curl http://localhost:8080/api/documents \
  -H "Authorization: Bearer $TOKEN"
```

### 3. 测试权限控制

```bash
# 使用 USER 角色的 Token 尝试删除文档（应该失败）
curl -X DELETE http://localhost:8080/api/documents/1 \
  -H "Authorization: Bearer $USER_TOKEN"

# 返回 403 Forbidden
```

---

## 配置参考

### application.yml

```yaml
# JWT 配置
jwt:
  secret: ai-knowledge-base-secret-key-minimum-256-bits-required-for-hs256-algorithm
  expiration: 86400000  # 24小时（毫秒）
  refresh-expiration: 604800000  # 7天（毫秒）

# JPA 配置
spring:
  jpa:
    hibernate:
      ddl-auto: update  # 自动创建/更新表
    show-sql: true
```

---

## 总结

### 技术亮点

1. ✅ **完整的 RBAC 权限模型**（3 角色 + 6 权限）
2. ✅ **JWT 无状态认证**（Access Token + Refresh Token）
3. ✅ **BCrypt 密码加密**（自动加盐 + 慢哈希）
4. ✅ **细粒度权限控制**（`@PreAuthorize` 方法级）
5. ✅ **自动初始化数据**（CommandLineRunner）
6. ✅ **前后端分离**（Vue3 + Pinia + 路由守卫）
7. ✅ **CORS 跨域配置**
8. ✅ **XSS/CSRF 防护**

### 面试加分项

- 💡 能清晰讲解 JWT 工作原理和优缺点
- 💡 能说明 RBAC 模型设计思路
- 💡 能对比 JWT 与 Session 的区别
- 💡 能解释 BCrypt 比 MD5 更安全的原因
- 💡 能演示完整的认证授权流程
- 💡 能说明如何防止 Token 被盗用
- 💡 能实现前后端完整集成

---

## 默认账户

```
管理员账户：
  用户名：admin
  密码：admin123
  角色：ADMIN
  权限：所有权限
```

---

**文档版本**：v1.0  
**最后更新**：2025-11-15  
**适用项目**：AI Knowledge Base
