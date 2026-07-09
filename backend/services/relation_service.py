"""跨章节关联关系的 CRUD 服务（JSON 文件持久化）"""

import json
import os
from datetime import datetime

from backend.config import CUSTOM_RELATIONS_PATH
from backend.models.relation import CrossRelation, CrossRelationResponse, RelationType


def _ensure_file() -> None:
    """确保关联数据文件存在"""
    os.makedirs(os.path.dirname(CUSTOM_RELATIONS_PATH), exist_ok=True)
    if not os.path.exists(CUSTOM_RELATIONS_PATH):
        with open(CUSTOM_RELATIONS_PATH, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)


def _load_relations() -> list[dict]:
    """读取所有关联"""
    _ensure_file()
    with open(CUSTOM_RELATIONS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_relations(relations: list[dict]) -> None:
    """写入所有关联"""
    _ensure_file()
    with open(CUSTOM_RELATIONS_PATH, "w", encoding="utf-8") as f:
        json.dump(relations, f, ensure_ascii=False, indent=2)


def _next_id(relations: list[dict]) -> str:
    """生成下一个关联 ID"""
    max_n = 0
    for r in relations:
        rid = r.get("id", "")
        if rid.startswith("cr_"):
            try:
                max_n = max(max_n, int(rid[3:]))
            except ValueError:
                pass
    return f"cr_{max_n + 1}"


def get_all_relations() -> list[CrossRelationResponse]:
    """获取所有跨章节关联"""
    from backend.services.graph_service import build_graph

    graph = build_graph()
    label_map = {n.id: n.label for n in graph.nodes}

    relations = _load_relations()
    result = []
    for r in relations:
        result.append(CrossRelationResponse(
            **r,
            sourceLabel=label_map.get(r["sourceId"], "未知"),
            targetLabel=label_map.get(r["targetId"], "未知"),
        ))
    return result


def get_relations_for_node(node_id: int) -> list[CrossRelationResponse]:
    """获取涉及指定节点的所有关联"""
    all_relations = get_all_relations()
    return [r for r in all_relations
            if r.sourceId == node_id or r.targetId == node_id]


def create_relation(relation: CrossRelation) -> CrossRelationResponse:
    """创建一条跨章节关联"""
    from backend.services.graph_service import build_graph

    graph = build_graph()
    label_map = {n.id: n.label for n in graph.nodes}

    relations = _load_relations()

    new_id = _next_id(relations)
    new_r = relation.model_dump()
    new_r["id"] = new_id
    new_r["createdAt"] = datetime.now().isoformat()

    relations.append(new_r)
    _save_relations(relations)

    return CrossRelationResponse(
        **new_r,
        sourceLabel=label_map.get(new_r["sourceId"], "未知"),
        targetLabel=label_map.get(new_r["targetId"], "未知"),
    )


def update_relation(relation_id: str, relation: CrossRelation) -> CrossRelationResponse | None:
    """更新一条跨章节关联"""
    from backend.services.graph_service import build_graph

    graph = build_graph()
    label_map = {n.id: n.label for n in graph.nodes}

    relations = _load_relations()
    for i, r in enumerate(relations):
        if r["id"] == relation_id:
            updated = relation.model_dump()
            updated["id"] = relation_id
            updated["createdAt"] = r.get("createdAt", datetime.now().isoformat())
            relations[i] = updated
            _save_relations(relations)
            return CrossRelationResponse(
                **updated,
                sourceLabel=label_map.get(updated["sourceId"], "未知"),
                targetLabel=label_map.get(updated["targetId"], "未知"),
            )
    return None


def delete_relation(relation_id: str) -> bool:
    """删除一条跨章节关联"""
    relations = _load_relations()
    original_len = len(relations)
    relations = [r for r in relations if r["id"] != relation_id]
    if len(relations) < original_len:
        _save_relations(relations)
        return True
    return False
