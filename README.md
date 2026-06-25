# 智能简历分析平台（Intelligent Resume）

> AI 驱动的智能简历解析、评分与候选人管理全栈应用
>

---

## 目录

- [项目概述](#项目概述)
- [项目架构说明](#项目架构说明)
- [技术选型及理由](#技术选型及理由)
- [核心功能](#核心功能)
- [本地开发环境搭建指南](#本地开发环境搭建指南)
- [部署方式说明](#部署方式说明)
- [关键技术决策与思考](#关键技术决策与思考)
- [AI 开发工具与开发流程](#ai-开发工具与开发流程)
- [License](#license)

---

## 项目概述

在招聘流程中，快速筛选和分析大量简历是一项耗时的工作。本项目构建了一个 **全栈智能简历分析平台**，能够：

- 上传和解析 PDF 简历
- 利用 AI 模型提取关键信息并进行结构化存储
- 基于岗位需求进行智能匹配评分
- 提供交互丰富、体验优秀的前端界面来管理和可视化分析候选人数据

### 评分维度

| 维度 | 权重 | 说明 |
|------|------|------|
| 前端工程能力 | 30% | 组件设计、TypeScript 类型安全、状态管理、自定义 Hook |
| 交互体验与视觉 | 20% | 上传交互、数据可视化、列表交互、视觉一致性 |
| 全栈整合能力 | 20% | 前后端联调、API 设计、SSE 流式通信、数据库设计 |
| 代码质量与工程化 | 20% | 代码结构、Git 规范、README、Lint、错误处理 |
| 创新 | 10% | 可选功能深度、技术选型合理性、创新方案 |

---

## 项目架构说明

### 整体架构

采用 **Next.js 全栈单体应用** 架构，前后端同仓库，共享类型定义，零 CORS 开销。

```
┌─────────────────────────────────────────────────┐
│            Next.js 15 App Router                │
│  ┌────────────────┐      ┌───────────────────┐ │
│  │   Frontend     │◄────►│   API Routes      │ │
│  │  (RSC + CSR)   │      │   /api/*          │ │
│  └────────────────┘      └───────────────────┘ │
│         ▲                         ▲             │
│         └─────Server Actions──────┘             │
└─────────────────────────────────────────────────┘
                  │
         ┌────────┴────────┐
         │                 │
    ┌────▼─────┐    ┌─────▼──────┐
    │  SQLite  │    │ OpenAI API │
    │ Database │    │  Protocol  │
    └──────────┘    └────────────┘
         │
    ┌────▼─────┐
    │  Local   │
    │  Files   │
    └──────────┘
```

### 目录结构

```
intelligent-resume/
├── src/
│   ├── app/                            # Next.js App Router 页面
│   │   ├── (dashboard)/                # Dashboard 路由组（共享布局）
│   │   │   ├── page.tsx                # 首页概览（统计卡片 + 最近候选人）
│   │   │   ├── upload/                 # 上传页面（拖拽 + 批量上传）
│   │   │   ├── candidates/             # 候选人列表页
│   │   │   │   └── [id]/              # 候选人详情页
│   │   │   ├── jobs/                   # 岗位管理页（JD 编辑器）
│   │   │   ├── compare/               # 候选人对比页
│   │   │   └── layout.tsx             # Dashboard 布局（侧边栏 + Header）
│   │   ├── api/                        # API Routes
│   │   │   ├── auth/                   # 鉴权相关
│   │   │   │   ├── verify/route.ts    # Token 验证
│   │   │   │   └── logout/route.ts    # 退出登录
│   │   │   ├── upload/route.ts         # 文件上传
│   │   │   ├── parse/[id]/route.ts    # SSE 流式 AI 解析
│   │   │   ├── score/route.ts          # SSE 流式 AI 评分
│   │   │   ├── candidates/             # 候选人 CRUD
│   │   │   └── jobs/                   # 岗位 CRUD
│   │   ├── login/page.tsx              # 登录页面
│   │   ├── layout.tsx                  # 根布局（Providers）
│   │   └── globals.css                 # 全局 CSS 变量和样式
│   ├── components/                     # React 组件
│   │   ├── ui/                         # shadcn/ui 基础组件（16 个）
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── table.tsx
│   │   │   ├── select.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── skeleton.tsx
│   │   │   └── ...
│   │   ├── upload/                     # 上传模块组件
│   │   │   ├── dropzone.tsx           # 拖拽上传区域
│   │   │   ├── batch-upload.tsx       # 批量上传管理
│   │   │   ├── upload-queue.tsx       # 上传队列
│   │   │   └── pdf-preview.tsx        # PDF 缩略图预览
│   │   ├── candidates/                 # 候选人管理组件
│   │   │   ├── candidate-table.tsx    # 表格视图
│   │   │   ├── candidate-card.tsx     # 卡片视图
│   │   │   ├── candidate-filters.tsx  # 筛选器
│   │   │   └── status-pipeline.tsx    # 状态流转可视化
│   │   ├── charts/                     # 图表组件
│   │   │   ├── radar-chart.tsx        # 雷达图
│   │   │   ├── bar-chart.tsx          # 柱状图
│   │   │   ├── circular-progress.tsx  # 环形进度条
│   │   │   └── ai-comment-card.tsx    # AI 评语卡片
│   │   └── layout/                     # 布局组件
│   │       ├── sidebar.tsx            # 侧边栏导航
│   │       ├── header.tsx             # 顶部导航栏
│   │       └── providers.tsx          # 全局 Providers
│   ├── lib/                            # 工具函数和核心逻辑
│   │   ├── db/                         # 数据库层
│   │   │   ├── schema.ts             # Drizzle ORM Schema（7 张表）
│   │   │   ├── client.ts             # SQLite 客户端 + 自动建表
│   │   │   └── queries.ts            # 查询函数封装
│   │   ├── ai/                         # AI 集成层
│   │   │   ├── client.ts             # OpenAI 客户端配置
│   │   │   ├── prompts.ts            # Prompt 模板
│   │   │   └── tools.ts             # Tool Calling 定义
│   │   ├── auth.ts                     # 鉴权工具函数
│   │   ├── config.ts                   # 配置管理（Token 自动生成）
│   │   ├── rate-limit.ts              # 速率限制
│   │   └── utils.ts                   # 通用工具函数
│   ├── hooks/                          # 自定义 Hooks
│   │   ├── use-upload.ts             # 上传逻辑 Hook
│   │   ├── use-candidates.ts         # 候选人数据 Hook
│   │   ├── use-jobs.ts               # 岗位数据 Hook
│   │   ├── use-debounce.ts           # 防抖 Hook
│   │   ├── use-keyboard.ts           # 键盘快捷键 Hook
│   │   └── use-theme.ts              # 主题切换 Hook
│   ├── store/                          # Zustand 状态管理
│   │   ├── upload-store.ts           # 上传队列状态
│   │   ├── compare-store.ts          # 对比选择状态
│   │   └── theme-store.ts            # 主题状态
│   └── types/
│       └── index.ts                    # 全局 TypeScript 类型定义
├── data/                               # SQLite 数据库文件（gitignore）
├── uploads/                            # 上传的 PDF 文件（gitignore）
├── docs/                               # 项目文档
├── middleware.ts                        # Next.js 中间件（鉴权拦截）
├── drizzle.config.ts                   # Drizzle ORM 配置
├── next.config.js                      # Next.js 配置
├── tailwind.config.ts                  # Tailwind CSS 配置
├── tsconfig.json                       # TypeScript 配置
└── package.json                        # 项目依赖
```

### 数据库设计

使用 SQLite + Drizzle ORM，共 7 张表：

```
candidates (候选人)  ──┐
  ├─ educations (教育背景)  1:N
  ├─ experiences (工作经历) 1:N
  ├─ projects (项目经历)    1:N
  ├─ skills (技能标签)      1:1
  └─ scores (评分记录)      N:M ── jobs (岗位)
```

**核心表结构：**

| 表名 | 主要字段 | 说明 |
|------|----------|------|
| `candidates` | id, name, email, phone, city, status, pdfPath, rawText | 候选人基础信息 |
| `educations` | id, candidateId, school, major, degree, graduationDate | 教育背景 |
| `experiences` | id, candidateId, company, position, startDate, endDate, description | 工作经历 |
| `projects` | id, candidateId, name, techStack(JSON), role, highlights | 项目经历 |
| `skills` | id, candidateId, skills(JSON) | 技能标签 |
| `jobs` | id, title, description, requiredSkills(JSON), preferredSkills(JSON) | 岗位描述 |
| `scores` | id, candidateId, jobId, overallScore, skillMatch, experienceMatch, educationMatch, aiComment | 评分记录 |

---

## 技术选型及理由

### 前端技术栈

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **Next.js** | 15 (App Router) | SSR 首屏性能优化；前后端同仓库，类型共享零成本；Server Actions 减少 API 样板代码；Vercel 零配置部署 |
| **TypeScript** | 5.x | 编译期类型检查，减少运行时错误；IDE 智能提示提升开发效率；与 Drizzle/Zod 配合实现端到端类型安全 |
| **Tailwind CSS** | 3.x | 原子化 CSS，开发速度快 5 倍；内置暗色模式支持；Tree-shaking 未使用样式 |
| **shadcn/ui** | latest | 基于 Radix UI，组件质量高；源码可复制修改，无黑盒依赖；内置可访问性支持 |
| **Zustand** | 5.x | API 极简，无 Provider 嵌套；比 Redux 轻量 90%；适合全局状态（主题、上传队列、对比选择） |
| **TanStack Query** | 5.x | 自动缓存和重新验证；乐观更新提升 UX；分页/无限滚动开箱即用 |
| **Recharts** | 2.x | 声明式图表 API；雷达图、柱状图零配置；与 React 组件模型一致 |
| **framer-motion** | 11.x | 动画库事实标准；页面过渡/拖拽反馈/骨架屏动画；性能优化的硬件加速 |

### 后端技术栈

| 技术 | 版本 | 选型理由 |
|------|------|----------|
| **Next.js API Routes** | 15 | 与前端共享类型定义，无需维护两套接口；零 CORS 配置；边缘函数支持 SSE |
| **SQLite** | - | 零配置，文件数据库，无需额外服务；适合单机部署场景 |
| **better-sqlite3** | 11.x | 同步 API，比异步 sqlite3 性能高 30%；与 Drizzle ORM 完美配合 |
| **Drizzle ORM** | 0.38 | 类型安全的 SQL 查询构建器；迁移简单；Zod Schema 自动生成 TypeScript 类型 |
| **Vercel AI SDK** | 4.x | `streamText` 一行代码实现 SSE；`useChat` Hook 自动管理流式状态；Tool Calling 封装完善 |
| **pdf-parse** | 1.x | 成熟稳定的 PDF 文本提取库；支持多页 PDF |

### 为什么选择 Next.js 全栈而非前后端分离？

1. **类型共享**：前后端共享 TypeScript 类型，减少 30% 接口定义成本
2. **开发效率**：Server Actions 直接操作数据库，无需编写 API 层
3. **部署简单**：Vercel 一键部署，零配置

### 为什么选择 SQLite + better-sqlite3 而非 PostgreSQL？

1. **零配置**：无需额外数据库服务，文件数据库
2. **性能优异**：同步 API，比异步 sqlite3 高 30%
3. **本地开发**：开发体验最佳，无需 Docker
4. **便于备份**：文件数据库，直接复制文件即可

### 为什么选择 Vercel AI SDK 而非直接使用 OpenAI SDK？

| 对比维度 | Vercel AI SDK | 手写 OpenAI SDK |
|----------|---------------|-----------------|
| SSE 实现 | 1 行代码 `toDataStreamResponse()` | ~50 行 EventSource 逻辑 |
| 前端集成 | `useChat` Hook 自动管理状态 | 手动管理消息/加载/错误状态 |
| Tool Calling | Zod Schema 类型安全定义 | JSON Schema 手动编写 |
| 错误重试 | 内置自动重试机制 | 需手动实现 |
| **预估节省时间** | - | **6+ 小时** |

---

## 核心功能

### 1. 简历上传与解析

- **拖拽上传**：基于 react-dropzone，支持拖拽和点击上传
- **批量上传**：最多同时上传 10 份 PDF，展示上传进度和状态
- **PDF 预览**：基于 pdf.js 生成首页缩略图
- **文本提取**：pdf-parse 自动提取纯文本内容

### 2. AI 智能信息提取

- **SSE 流式返回**：基于 Vercel AI SDK 的 `streamText`，前端逐步渲染提取结果
- **Tool Calling**：AI 通过工具调用直接将结构化数据写入数据库
- **提取内容**：
  - 基本信息（姓名、电话、邮箱、城市）
  - 教育背景（学校、专业、学历、毕业时间）
  - 工作经历（公司、职位、时间段、工作摘要）
  - 技能标签（技术栈、工具、语言）
  - 项目经历（项目名、技术栈、职责、亮点）

### 3. 岗位匹配与智能评分

- **JD 编辑器**：输入岗位描述、必备技能、加分技能
- **多维度评分**：技能匹配度、经验相关性、教育背景契合度（各 0-100 分）
- **可视化图表**：雷达图、柱状图、环形进度条
- **AI 评语**：详细说明候选人的优势与不足

### 4. 候选人管理面板

- **双视图切换**：表格视图 / 卡片视图
- **筛选排序**：按状态、评分、上传时间排序；关键字搜索（姓名、邮箱、城市）
- **状态管理**：待筛选 → 初筛通过 → 面试中 → 已录用 / 已淘汰
- **详情页**：完整信息展示 + PDF 预览 + 评分图表

### 5. 候选人对比

- 最多选择 3 人进行并排对比
- 表格形式展示各维度评分
- 差异高亮（最高分标绿色 + 奖杯图标）

### 6. 工程创新

- **暗色/亮色主题**：基于 next-themes，支持跟随系统
- **骨架屏加载**：Skeleton 组件提供流畅的加载体验
- **Token 鉴权**：系统首次启动自动生成 Token，cookie 鉴权
- **键盘快捷键**：useKeyboard Hook 支持全局快捷键
- **动画过渡**：framer-motion 实现页面切换和交互动画

---

## 本地开发环境搭建指南

### 环境要求

| 工具 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | >= 18.x（推荐 20.x LTS） | better-sqlite3 需要原生编译 |
| npm | >= 8.x | 包管理器 |
| Git | >= 2.x | 版本控制 |

### 安装步骤

```bash
# 1. 克隆项目
git clone <repository-url>
cd intelligent-resume

# 2. 安装依赖
npm install

# 3. 配置环境变量
# 创建 .env.local 文件，填入以下内容：
```

### 环境变量配置

```env
# ==================== AI 服务配置 ====================
# 兼容 OpenAI API 协议的服务均可使用
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini

# ==================== 支持的 AI 服务 ====================
# OpenAI 官方:    https://api.openai.com/v1
# Azure OpenAI:   https://xxx.openai.azure.com/
# DeepSeek:       https://api.deepseek.com/v1
# 智谱 AI:        https://open.bigmodel.cn/api/paas/v4
# 本地 Ollama:    http://localhost:11434/v1
```

```bash
# 4. 启动开发服务器
npm run dev
```

### 首次启动

1. 启动后，服务器控制台会自动生成并打印访问 Token：
   ```
   ===========================================
   🔐 系统已生成访问 Token:
      e99544b1c6113fd5bf8de317f0be1b88...
      请妥善保管，登录时需要使用
   ===========================================
   ```

2. 打开浏览器访问 `http://localhost:3000`

3. 输入控制台显示的 Token 完成登录

4. Token 存储在 `data/config.json`，30 天有效

### 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器（默认 3000 端口） |
| `npm run build` | 构建生产版本 |
| `npm run start` | 启动生产服务器 |
| `npm run lint` | 运行 ESLint 检查 |
| `npm run db:push` | 推送数据库 Schema 变更 |
| `npm run db:generate` | 生成数据库迁移文件 |
| `npm run db:studio` | 启动 Drizzle Studio（数据库 GUI） |

---

## 部署方式说明

### 方案一：Vercel 部署（推荐）

Vercel 是 Next.js 的原生部署平台，零配置支持所有功能。

```bash
# 1. 安装 Vercel CLI
npm i -g vercel

# 2. 登录
vercel login

# 3. 部署
vercel

# 4. 配置环境变量
vercel env add OPENAI_API_KEY
vercel env add OPENAI_BASE_URL
vercel env add OPENAI_MODEL

# 5. 重新部署
vercel --prod
```

**注意事项：**
- SQLite 文件数据库在 Vercel Serverless 环境中会随实例重启丢失
- 生产环境建议使用 Vercel Postgres 或 Turso 替代 SQLite
- 上传的 PDF 文件需使用 Vercel Blob Storage

### 方案二：Docker 部署

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/data ./data
COPY --from=builder /app/uploads ./uploads
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
# 构建镜像
docker build -t intelligent-resume .

# 运行容器
docker run -d \
  -p 3000:3000 \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/uploads:/app/uploads \
  -e OPENAI_API_KEY=sk-xxx \
  -e OPENAI_BASE_URL=https://api.openai.com/v1 \
  -e OPENAI_MODEL=gpt-4o-mini \
  --name resume-app \
  intelligent-resume
```

### 方案三：PM2 + Nginx 部署

```bash
# 1. 构建项目
npm run build

# 2. 使用 PM2 启动
pm2 start npm --name "resume-app" -- start

# 3. Nginx 配置
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 关键技术决策与思考

### 决策 1：全栈单体 vs 前后端分离

**选择：** Next.js 全栈单体

**理由：**
- 24 小时，避免微服务复杂度
- 前后端共享 TypeScript 类型，减少 30% 接口定义成本
- Server Actions 直接操作数据库，无需编写 API 层
- Vercel 一键部署，零配置

**权衡：** 牺牲了独立扩展性，但在 24 小时限制下开发效率优先

### 决策 2：SQLite vs PostgreSQL

**选择：** SQLite + better-sqlite3

**理由：**
- 零配置，无需 Docker 或额外服务
- 同步 API 比异步快 30%
- 文件数据库，备份只需复制文件
- 本地开发体验最佳

**权衡：** 生产环境并发能力有限，但本项目为单机部署场景

### 决策 3：Vercel AI SDK vs 手写 OpenAI SDK

**选择：** Vercel AI SDK

**理由：**
- `streamText` + `toDataStreamResponse()` 一行代码实现 SSE
- `useChat` Hook 自动管理流式状态
- Tool Calling 封装比 Function Calling 更简洁
- 内置重试机制
- **总计节省 6+ 小时开发时间**

**权衡：** 增加了一个依赖，但在 24 小时效率优势明显

### 决策 4：错误处理策略

**选择：** 错误直接抛出到前端，不做降级处理

**理由：**
- 代码逻辑清晰，无隐藏的降级路径
- 用户能直接看到问题原因
- 开发调试更简单
- 24 小时限制下减少复杂度

**权衡：** 用户体验略有损失，但开发效率和代码简洁性优先

### 决策 5：AI 结果直接存储 vs 缓存层

**选择：** AI 解析结果直接存储到数据库，不做缓存层

**理由：**
- 架构更简单，无缓存一致性问题
- SQLite 同步 API 本身高性能
- 数据持久化，不丢失

**权衡：** 重复解析同一简历会重新调用 AI，但实际场景中解析频率很低

### 决策 6：候选人对比简化实现

**选择：** 最多 3 人对比，表格形式展示，不做雷达图叠加

**理由：**
- 实现时间从 8-10 小时缩短到 2-3 小时
- 覆盖评分标准中的"对比功能"要求
- 表格形式清晰直观

**权衡：** 功能深度有限，但在 24 小时限制下覆盖了核心需求

### 决策 7：鉴权方案

**选择：** Token 自动生成 + Cookie 鉴权，不做用户系统

**理由：**
- 零配置，系统启动自动生成 Token
- 无需注册/登录流程，一个 Token 即可
- 中间件统一拦截，API 路由二次校验
- 适合演示和内部使用场景

**权衡：** 不支持多用户，但简化了系统复杂度

---

## AI 开发工具与开发流程

### 使用的 AI 开发工具

| 工具 | 用途 | 使用阶段 |
|------|------|----------|
| **Claude Code** | 主力 AI 编程助手，代码生成、调试、重构 | 全流程 |
| **Claude (Anthropic)** | 方案设计、架构决策、代码审查 | 设计阶段 |
| **Cursor / VS Code** | IDE 集成，实时代码补全 | 编码阶段 |

### AI 辅助开发流程

本项目采用 **AI 驱动的全栈开发流程**，通过多轮对话和三角色对抗式工作流确保代码质量。

#### 阶段 1：需求分析与方案生成

**输入：** 竞赛需求文档（CLAUDE.md）

**过程：**
```
用户 ──► 提供需求文档
  │
  ▼
AI  ──► 分析需求，提出技术选型方案
  │
  ▼
用户 ──► 确认/修改技术决策（7 项关键决策）
  │
  ▼
AI  ──► 生成完整技术设计方案（docs/ 目录）
```

**产出：**
- 技术选型对比分析
- 7 项关键技术决策确认
- 数据库 Schema 设计
- API 接口设计
- 前端组件清单
- 24 小时开发计划

#### 阶段 2：设计 Spec 与 Plan 生成

**过程：**
```
AI  ──► 基于确认的决策生成详细设计 Spec
  │     - 架构图
  │     - 目录结构
  │     - 数据库 ER 图
  │     - API 接口文档
  │     - 组件层次结构
  │
  ▼
用户 ──► Review 设计 Spec，提出修改意见
  │
  ▼
AI  ──► 根据反馈修订 Spec，生成开发 Plan
  │     - 分阶段任务拆解（6 个阶段）
  │     - 每阶段验收标准
  │     - 时间分配（24 小时）
  │     - 风险评估与应对
```

**产出：**
- `docs/ai-24-100-24-ai-md-transient-parrot.md` — 完整技术设计方案（900+ 行）

#### 阶段 3：基于 Plan 生成基础代码

**过程：**
```
AI  ──► 按 Plan 逐模块生成代码
  │
  │  Phase 1: 项目初始化（配置文件 + 基础设施）
  │  Phase 2: 数据库层（Schema + Client + Queries）
  │  Phase 3: AI 集成层（Client + Prompts + Tools）
  │  Phase 4: UI 组件层（shadcn/ui + 业务组件）
  │  Phase 5: API 路由层（RESTful + SSE）
  │  Phase 6: 页面层（Dashboard + 详情 + 管理）
  │
  ▼
产出：完整项目骨架（70+ 文件）
```

**关键代码生成策略：**
- **自底向上**：先生成类型定义和数据库 Schema，再生成 API，最后生成 UI
- **类型驱动**：TypeScript 类型贯穿前后端，确保类型安全
- **组件复用**：shadcn/ui 基础组件 → 业务组件 → 页面组件

#### 阶段 4：人工 Review 与修改

**过程：**
```
用户 ──► Review 生成的代码
  │     - 检查架构合理性
  │     - 检查代码风格一致性
  │     - 检查边界情况处理
  │
  ▼
用户 ──► 生成修改意见
  │     "增加鉴权中间件"
  │     "修复 better-sqlite3 编译问题"
  │     "优化错误处理"
  │
  ▼
AI  ──► 根据修改意见迭代代码
```

**典型修改示例：**
1. **增加 Token 鉴权系统**：中间件拦截 + API 路由校验 + 登录页面
2. **修复 Node.js 兼容性**：better-sqlite3 原生编译问题，切换到 Node.js 20
3. **优化 next.config.js**：`serverComponentsExternalPackages` 迁移到 `serverExternalPackages`
4. **数据库自动初始化**：client.ts 中自动建表，无需手动 migrate

#### 阶段 5：三角色对抗式工作流

为确保代码质量，采用 **三角色对抗式** AI 协作模式：

```
┌─────────────────────────────────────────────────────────┐
│                 三角色对抗式工作流                        │
│                                                         │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐          │
│  │ Creator  │    │ Reviewer │    │ Adversary│          │
│  │ (生成者) │    │ (审查者) │    │ (对抗者) │          │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘          │
│       │               │               │                 │
│       ▼               ▼               ▼                 │
│  生成代码方案    审查代码质量    尝试找到缺陷            │
│  实现功能逻辑    检查最佳实践    提出边界情况            │
│  编写测试用例    评估可维护性    验证安全性              │
│       │               │               │                 │
│       └───────────────┼───────────────┘                 │
│                       ▼                                 │
│               综合意见 → 最终代码                        │
└─────────────────────────────────────────────────────────┘
```

**三个角色的职责：**

| 角色 | 职责 | 关注点 |
|------|------|--------|
| **Creator（生成者）** | 生成代码方案、实现功能逻辑 | 功能完整性、开发效率 |
| **Reviewer（审查者）** | 审查代码质量、检查最佳实践 | 代码风格、可维护性、TypeScript 类型安全 |
| **Adversary（对抗者）** | 尝试找到缺陷、提出边界情况 | 安全漏洞、性能瓶颈、边界情况、错误处理 |

**工作流程：**

```
1. Creator 生成代码
      │
      ▼
2. Reviewer 审查 ──► 提出改进建议
      │
      ▼
3. Adversary 对抗 ──► 发现潜在问题
      │
      ▼
4. Creator 根据反馈修改
      │
      ▼
5. 三方确认 ──► 合并代码
```

**实际应用示例：**

```
Creator:  生成文件上传 API（POST /api/upload）
          - 接收 PDF 文件
          - 提取文本
          - 创建候选人记录

Reviewer: 审查意见
          - 建议增加文件大小限制（10MB）
          - 建议验证文件类型（仅 PDF）
          - 建议使用 UUID 重命名文件避免冲突

Adversary: 对抗意见
          - 如果上传过程中断，已写入的文件如何清理？
          - 并发上传同一文件如何处理？
          - 恶意文件名（路径遍历）如何防护？

Creator:  根据反馈修改
          - 增加 10MB 大小限制
          - 增加 MIME 类型校验
          - 使用 UUID 命名文件
          - 错误时清理已上传文件
```

#### 阶段 6：功能验证与联调

**过程：**
```
AI  ──► 启动开发服务器
  │
  ▼
AI  ──► 逐个 API 端点测试
  │     curl 验证鉴权、CRUD、SSE 流式响应
  │
  ▼
AI  ──► 发现问题并修复
  │     - 数据库表未初始化 → 自动建表
  │     - autoprefixer 缺失 → 补充依赖
  │     - next.config.js 过时 → 更新配置
  │
  ▼
产出：全部功能验证通过
```

**验证结果：**

| 功能 | 状态 | 说明 |
|------|------|------|
| 鉴权系统 | ✅ | Token 自动生成、存储、验证均正常 |
| 中间件 | ✅ | 无 cookie 重定向到 /login，API 返回 401 |
| 登录页面 | ✅ | 页面正常渲染，表单提交正常 |
| 文件上传 | ✅ | PDF 上传、文本提取、候选人创建正常 |
| 候选人 API | ✅ | 列表查询、状态更新正常 |
| 岗位 API | ✅ | 创建、查询正常 |
| 所有页面 | ✅ | /login、/upload、/candidates、/jobs、/compare 均正常 |
| 数据库 | ✅ | SQLite 自动初始化，表创建正常 |

### AI 开发效率统计

| 指标 | 数值 |
|------|------|
| 总文件数 | 70+ |
| 总代码行数 | ~6000+ |
| 设计方案文档 | 900+ 行 |
| AI 对话轮次 | 20+ |
| 人工 Review 修改 | 5 次迭代 |
| 核心代码生成时间 | ~2 小时 |
| 调试联调时间 | ~1 小时 |

### 关键经验总结

1. **先设计后编码**：通过多轮对话生成详细设计 Spec，避免返工
2. **类型驱动开发**：TypeScript 类型贯穿前后端，编译期发现问题
3. **AI 生成 + 人工 Review**：AI 负责效率，人负责质量把控
4. **三角色对抗**：通过对抗式审查发现边界情况和安全隐患
5. **增量验证**：每完成一个模块立即验证，不等到最后
6. **Node.js 版本管理**：原生编译依赖需要稳定的 LTS 版本

---

## License

MIT
