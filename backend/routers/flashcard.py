"""闪卡 API 路由"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services import flashcard_service as fcs

router = APIRouter(prefix="/api/flashcards", tags=["flashcards"])


class FlashcardBody(BaseModel):
    nodeId: int
    front: str = ""
    back: str = ""


@router.get("/stats")
def api_stats():
    """闪卡统计"""
    return fcs.get_stats()


@router.get("/random")
def api_random():
    """随机抽取一个闪卡"""
    card = fcs.get_random_flashcard()
    if card is None:
        raise HTTPException(status_code=404, detail="还没有任何闪卡，请先创建")
    return card


@router.get("/{node_id}")
def api_get(node_id: int):
    """获取指定知识点的闪卡"""
    card = fcs.get_flashcard(node_id)
    if card is None:
        raise HTTPException(status_code=404, detail=f"知识点 {node_id} 还没有闪卡")
    return card


@router.post("")
def api_save(body: FlashcardBody):
    """创建或更新闪卡"""
    return fcs.save_flashcard(body.nodeId, body.front, body.back)


@router.delete("/{node_id}")
def api_delete(node_id: int):
    """删除闪卡"""
    all_cards = fcs._load()
    before = len(all_cards)
    all_cards = [c for c in all_cards if c["nodeId"] != node_id]
    if len(all_cards) == before:
        raise HTTPException(status_code=404, detail="闪卡不存在")
    fcs._save(all_cards)
    return {"detail": "已删除"}