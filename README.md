# 网文评阅系统

> 纯前端、无服务器、本地 JSON 假数据  
> Vue 2.6.14 + 原生 Ajax + localStorage 模拟持久化

## 🚀 快速开始

1. **直接双击 `web/login.html`** 即可运行
2. 用管理员账号 `admin / 123456` 进入后台
3. 用普通账号 `alice / 123456` 体验用户端

## 📁 目录结构

src/PracticalTraining
├── css/style.css # 全局样式
├── js/
│ ├── vue.min.js # Vue 2.6.14 生产版
│ ├── utils.js # 工具函数
│ ├── api.js # Ajax 模拟接口
│ ├── auth.js # 登录/注册/权限
│ └── dataManager.js # 统一数据管理
├── data/
│ ├── user.json # 用户假数据
│ ├── novels.json # 小说假数据
│ ├── collections.json # 收藏假数据
│ └── reviews.json # 评价假数据
├── web/
│ ├── index.html # 首页（已登录）
│ ├── login.html # 登录（入口）
│ ├── register.html # 注册
│ ├── user/
│ │ ├── profile.html # 个人信息
│ │ ├── collections.html # 收藏列表
│ │ └── novels.html # 小说详情
│ └── admin/
│ ├── dashboard.html # 后台首页
│ ├── users.html # 用户管理
│ └── novels.html # 小说管理

## ✨ 功能清单

| 角色   | 功能                              |
|------|---------------------------------|
| 普通用户 | 注册/登录、查看小说、收藏/取消收藏、评分/评论、查看个人信息 |
| 管理员  | 登录后进入后台、增删改查用户、增删改查小说           |

## 🧪 本地测试

- 所有数据保存在浏览器 `localStorage`，**刷新不丢**
- 手机端 375px 下可正常使用
- 无服务器依赖，双击即可跑

## 🎮 账号

- 管理员：`admin / 123456`
- 普通用户：`alice / 123456`、`bob / 123456`

## 📝 技术栈

- Vue 2.6.14
- 原生 Ajax + localStorage
- 响应式 CSS Grid / Flex

## 🛠️ 扩展提示

- 图片资源放在 `resources/images/`
- 所有路径均为相对路径，可直接部署到 GitHub Pages