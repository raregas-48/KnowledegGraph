"""跨章节关联 CRUD API 路由"""

from fastapi import APIRouter, HTTPException

from backend.models.relation import CrossRelation, CrossRelationResponse
from backend.services.relation_service import (
    get_all_relations,
    get_relations_for_node,
    create_relation,
    update_relation,
    delete_relation,
)

router = APIRouter(prefix="/api/relations", tags=["relations"])


@router.get("", response_model=list[CrossRelationResponse])
def api_get_all_relations():
    """获取所有跨章节关联"""
    return get_all_relations()


@router.get("/node/{node_id}", response_model=list[CrossRelationResponse])
def api_get_node_relations(node_id: int):
    """获取涉及某节点的所有关联"""
    return get_relations_for_node(node_id)


@router.post("", response_model=CrossRelationResponse, status_code=201)
def api_create_relation(relation: CrossRelation):
    """创建一条跨章节关联"""
    return create_relation(relation)


@router.put("/{relation_id}", response_model=CrossRelationResponse)
def api_update_relation(relation_id: str, relation: CrossRelation):
    """更新一条跨章节关联"""
    result = update_relation(relation_id, relation)
    if result is None:
        raise HTTPException(status_code=404, detail=f"关联 {relation_id} 不存在")
    return result


@router.delete("/{relation_id}")
def api_delete_relation(relation_id: str):
    """删除一条跨章节关联"""
    success = delete_relation(relation_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"关联 {relation_id} 不存在")
    return {"detail": "已删除"}
