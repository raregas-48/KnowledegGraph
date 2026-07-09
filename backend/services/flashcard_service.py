"""闪卡数据持久化服务"""

import json
import os
import random
from datetime import datetime

from backend.config import BASE_DIR
from backend.services.graph_service import build_graph

FLASHCARDS_PATH = os.path.join(BASE_DIR, "backend", "data", "flashcards.json")


def _ensure_file():
    os.makedirs(os.path.dirname(FLASHCARDS_PATH), exist_ok=True)
    if not os.path.exists(FLASHCARDS_PATH):
        with open(FLASHCARDS_PATH, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)


def _load() -> list[dict]:
    _ensure_file()
    with open(FLASHCARDS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _save(data: list[dict]):
    _ensure_file()
    with open(FLASHCARDS_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def get_flashcard(node_id: int) -> dict | None:
    """获取某个知识点的闪卡"""
    all_cards = _load()
    for card in all_cards:
        if card["nodeId"] == node_id:
            return card
    return None


def save_flashcard(node_id: int, front: str, back: str) -> dict:
    """创建或更新闪卡"""
    all_cards = _load()
    now = datetime.now().isoformat()

    for card in all_cards:
        if card["nodeId"] == node_id:
            card["front"] = front
            card["back"] = back
            card["updatedAt"] = now
            _save(all_cards)
            return card

    new_card = {
        "nodeId": node_id,
        "front": front,
        "back": back,
        "createdAt": now,
        "updatedAt": now,
    }
    all_cards.append(new_card)
    _save(all_cards)
    return new_card


def get_all_flashcards() -> list[dict]:
    """获取所有闪卡"""
    return _load()


def get_random_flashcard() -> dict | None:
    """随机抽取一个闪卡用于复习"""
    all_cards = _load()
    if not all_cards:
        return None
    return random.choice(all_cards)


def get_stats() -> dict:
    """闪卡统计"""
    all_cards = _load()
    graph = build_graph()
    total_nodes = len(graph.nodes)
    return {
        "totalCards": len(all_cards),
        "totalNodes": total_nodes,
        "coverage": round(len(all_cards) / total_nodes * 100, 1) if total_nodes > 0 else 0,
    }