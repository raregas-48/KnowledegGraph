"""FastAPI 应用入口"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from backend.config import FRONTEND_DIR
from backend.routers import graph, relations, chat, learning_path, flashcard, applications, document, examples

app = FastAPI(
    title="信号与系统知识图谱",
    description="基于 Cytoscape.js 的交互式知识图谱",
    version="1.0.0",
)

# CORS（开发环境允许所有来源）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册 API 路由
app.include_router(graph.router)
app.include_router(relations.router)
app.include_router(chat.router)
app.include_router(learning_path.router)
app.include_router(flashcard.router)
app.include_router(applications.router)
app.include_router(document.router)
app.include_router(examples.router)


@app.on_event("startup")
async def startup():
    """启动时确保前端目录存在"""
    Path(FRONTEND_DIR).mkdir(parents=True, exist_ok=True)


# 挂载前端静态文件（必须在路由注册之后）
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
