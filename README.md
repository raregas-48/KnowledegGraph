# 信号与系统 — 交互式知识图谱

本项目是**知识图谱课程大作业**，要求选取一门课程，将其知识体系构建为结构化知识图谱。我选择了 **《信号与系统》**——该课程概念抽象、公式繁多、章节间依赖关系紧密，天然适合用知识图谱来梳理知识脉络。

系统基于 **FastAPI + Cytoscape.js + DeepSeek AI** 搭建，共收录 **143 个知识点**，覆盖信号与系统课程从绪论到滤波器的完整内容体系。支持图谱可视化、AI 智能问答、学习路径追溯、跨章节关联、闪卡复习、例题练习与文档解析等功能，旨在将零散的知识点串联成网，帮助理解和复习。

## 功能概览

| 模块 | 说明 |
|------|------|
| 📊 **知识图谱可视化** | 143 个知识点节点，力导向布局，按深度分层着色，支持拖拽避让、折叠展开 |
| 🤖 **AI 助教** | 接入 DeepSeek API，结合知识图谱上下文智能答疑，支持 Markdown + LaTeX 公式渲染 |
| 🗺️ **学习路径** | 选择目标知识点，自动追溯完整前置知识链并高亮展示 |
| 🔗 **跨章节关联** | 手动添加/批量生成知识点之间的前置、对比、扩展、相关等关系（90+ 条） |
| 🎴 **知识闪卡** | 正面知识点名 + 背面定义/公式/要点，3D 翻转动画，支持随机复习 |
| 📝 **例题** | 136 道配套例题（填空/选择/判断/计算/简答），Markdown + LaTeX 渲染，答案可展开 |
| 💡 **后续应用** | 143 个知识点的工程应用场景描述 |
| 📋 **解析文档** | 上传 PPT/PDF/Word/TXT，AI 自动匹配其中涉及的知识点并高亮 |
| 🔍 **层级筛选** | 按深度筛选显示章节层/节层/知识点层/细节层 |
| 🔍 **知识搜索** | 模糊搜索知识点，自动定位并高亮 |
| 📷 **导出 PNG** | 一键导出当前图谱为高清 PNG 图片 |
| ❤️ **支持作者** | 赞赏码弹窗 |

## 技术栈

| 层 | 技术 |
|----|------|
| 后端 | Python FastAPI, Uvicorn, Pydantic |
| 前端 | HTML/CSS/JS, Cytoscape.js, Marked.js, KaTeX |
| AI | DeepSeek API (OpenAI 兼容), AsyncOpenAI |
| 文档解析 | PyPDF2, python-pptx, python-docx |
| 环境管理 | python-dotenv (API 密钥安全隔离) |

## 快速启动

### 1. 环境准备

```bash
# 创建并激活虚拟环境
conda create -n Knowledge_Graph python=3.12
conda activate Knowledge_Graph
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 配置 API 密钥

```bash
# 复制模板文件
cp .env.example .env

# 编辑 .env，填入你的 DeepSeek API 密钥
# DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
```


### 4. 启动

```bash
python run.py
```

浏览器打开 **http://localhost:8000**

## 项目结构

```
big_work/
│
├── run.py                          # 启动入口
├── requirements.txt                # Python 依赖
├── README.md                       # 本文件
├── .env.example                    # API 密钥模板（可提交 Git）
├── .env                            # 实际密钥（不提交 Git）
├── .gitignore                      # Git 忽略规则
├── topictree.json                  # ★ 原始知识点数据（143 节点 DAG 结构）
│
├── backend/                        # Python 后端
│   ├── main.py                     # FastAPI 应用入口，路由注册，静态文件挂载
│   ├── config.py                   # 配置：路径、环境变量加载
│   │
│   ├── models/                     # Pydantic 数据模型
│   │   ├── node.py                 # KnowledgeNode, GraphEdge, GraphData
│   │   └── relation.py             # CrossRelation, RelationType 枚举
│   │
│   ├── services/                   # 业务逻辑
│   │   ├── graph_service.py        # ★ 核心：topictree.json → 图数据转换（节点去重 + 边生成）
│   │   ├── relation_service.py     # 跨章节关联 CRUD → custom_relations.json
│   │   ├── chat_service.py         # ★ AI 助教：AsyncOpenAI → DeepSeek，注入知识图谱上下文
│   │   ├── flashcard_service.py    # 闪卡 CRUD → flashcards.json
│   │   ├── learning_path.py        # ★ 学习路径：BFS 递归追溯前置知识链
│   │   ├── applications_service.py # 后续应用 → applications.json
│   │   ├── examples_service.py     # 例题 → examples.json
│   │   └── document_service.py     # 文档解析：文本提取 + AI 匹配
│   │
│   ├── routers/                    # API 路由
│   │   ├── graph.py                # GET /api/graph, /api/node/{id}, /api/search, /api/stats
│   │   ├── relations.py            # CRUD /api/relations
│   │   ├── chat.py                 # POST /api/chat (AI 对话)
│   │   ├── flashcard.py            # GET/POST/DELETE /api/flashcards
│   │   ├── learning_path.py        # GET /api/learning-path
│   │   ├── applications.py         # GET /api/applications/{id}
│   │   ├── examples.py             # GET /api/examples/{id}
│   │   └── document.py             # POST /api/analyze-document
│   │
│   └── data/                       # 持久化数据（JSON 文件）
│       ├── custom_relations.json   # 用户创建的跨章节关联
│       ├── flashcards.json         # 闪卡内容
│       ├── applications.json       # 应用场景描述
│       └── examples.json           # 例题数据
│
├── frontend/                       # 前端页面
│   ├── index.html                  # ★ 单页应用入口（工具栏 + 图谱 + 面板 + 弹窗）
│   │
│   ├── css/
│   │   └── style.css              # ★ 全局样式（浅色主题、面板、动画、响应式）
│   │
│   └── js/
│       ├── app.js                  # ★ 应用主入口：模块初始化、工具栏按钮、键盘快捷键
│       ├── api.js                  # 后端 API 封装（fetch 请求）
│       ├── graph-renderer.js       # ★ Cytoscape.js 初始化：样式、布局、PNG导出
│       ├── interactions.js         # ★ 用户交互：点击/拖拽/折叠/碰撞避让
│       ├── search.js               # 知识搜索：防抖输入 + 下拉结果 + 定位高亮
│       ├── detail-panel.js         # 右侧详情面板：基本信息/闪卡/应用/例题/跨关联
│       ├── chat.js                 # AI 助教聊天：消息/拖拽窗口/最大化/Markdown+KaTeX
│       ├── flashcard.js            # 知识闪卡：3D 翻转/编辑/随机复习
│       ├── learning-path.js        # 学习路径：搜索 → 图谱高亮前置链
│       ├── doc-analyzer.js         # 文档解析：上传 → AI分析 → 图谱匹配高亮
│       └── donate.js               # 打赏弹窗
│
├── populate_flashcards.py          # 批量填充脚本：104 张闪卡
├── populate_relations.py           # 批量填充脚本：90 条跨关联
├── populate_applications.py        # 批量填充脚本：105 个应用描述
├── populate_applications2.py       # 批量填充脚本：38 个应用描述（补充）
├── populate_examples.py            # 批量填充脚本：29 道例题
├── populate_examples2.py           # 批量填充脚本：107 道例题（补充）
│
├── demo展示.mp4                    # 系统功能演示视频
├── demo概览.png                    # 功能概览截图（图谱 + 面板 + AI对话）
└── 知识图谱结课汇报.pptx           # 课程结课汇报 PPT
```

## 数据流

```
topictree.json ──→ graph_service.py ──→ /api/graph ──→ Cytoscape.js 渲染
     │                    │
     │                    └──→ /api/node/{id} ──→ 详情面板
     │                    └──→ /api/search ──→ 搜索定位
     │                    └──→ /api/learning-path ──→ 学习路径
     │
custom_relations.json ──→ relation_service.py ──→ /api/relations ──→ 跨关联管理
flashcards.json ──→ flashcard_service.py ──→ /api/flashcards ──→ 闪卡
applications.json ──→ applications_service.py ──→ /api/applications ──→ 后续应用
examples.json ──→ examples_service.py ──→ /api/examples ──→ 例题

.env (API密钥) ──→ config.py ──→ chat_service.py ──→ DeepSeek API ──→ AI 助教
.env (API密钥) ──→ config.py ──→ document_service.py ──→ DeepSeek API ──→ 文档解析
```

## 使用指南

### 图谱操作
- **点击节点**：查看详情面板 + 高亮关联知识点
- **双击节点**：折叠/展开子树
- **拖拽节点**：松手后自动回弹 + 碰撞避让
- **滚轮**：缩放 (0.1x ~ 4x)
- **拖拽画布**：平移

### 快捷键
| 按键 | 功能 |
|------|------|
| `Ctrl+F` | 聚焦搜索框 |
| `Esc` | 关闭详情面板 / 筛选下拉 |
| `F` | 适配屏幕 |

### 工具栏按钮（从左到右）
| 按钮 | 功能 |
|------|------|
| 📋 解析文档 | 上传 PPT/PDF/Word/TXT，AI 匹配知识点 |
| 🎴 随机复习 | 随机抽取一张闪卡复习 |
| 学习路径 | 搜索知识点，高亮完整前置知识链 |
| 🔗 跨关联 | 切换跨章节关联边的显示/隐藏 |
| ⊞ 适配 | 图谱适配屏幕 |
| ↺ 重置 | 重置布局 + 碰撞检测 |
| 📷 导出 | 导出当前图谱为 PNG |
| ❤️ 支持作者 | 赞赏码 |

## 安全说明

- API 密钥（`DEEPSEEK_API_KEY`）存储在 `.env` 文件中，该文件已加入 `.gitignore`，**不会被提交到 GitHub**
- `.env.example` 提供密钥模板，可安全公开
- 所有对 DeepSeek API 的调用都经过后端代理，浏览器端永远不会接触密钥
- 文档上传的临时文件在分析完成后自动释放

## 数据统计

| 指标 | 数值 |
|------|------|
| 知识点节点 | 143 个 |
| 层级边 | 136 条 |
| 跨章节关联 | 91 条 |
| 闪卡 | 104 张 |
| 例题 | 136 道 |
| 应用描述 | 143 份 |
| 多父节点 (DAG) | 5 个 |
| 最大深度 | 3 层 |
| 根章节 | 12 个 |

