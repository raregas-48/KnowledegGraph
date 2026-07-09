"""AI 助教对话 API 路由"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.chat_service import chat

router = APIRouter(prefix="/api", tags=["chat"])


class ChatRequest(BaseModel):
    """对话请求"""
    messages: list[dict]  # [{"role": "user", "content": "..."}, ...]


class ChatResponse(BaseModel):
    """对话响应"""
    role: str
    content: str


@router.post("/chat", response_model=ChatResponse)
async def api_chat(request: ChatRequest):
    """发送对话消息，返回 AI 助教的回复"""
    if not request.messages:
        raise HTTPException(status_code=400, detail="消息列表不能为空")
    return await chat(request.messages)