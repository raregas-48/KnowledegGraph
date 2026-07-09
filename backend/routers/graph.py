"""图谱相关 API 路由"""

from fastapi import APIRouter, HTTPException, Query

from backend.services.graph_service import (
    build_graph,
    get_node_detail,
    search_nodes,
    get_stats,
)
from backend.services.relation_service import get_relations_for_node
from backend.models.node import GraphData

router = APIRouter(prefix="/api", tags=["graph"])


@router.get("/graph", response_model=GraphData)
def api_get_graph(show_all: bool = Query(default=True,
                                          description="是否显示所有节点")):
    """获取完整图谱数据（节点 + 边）"""
    return build_graph(show_all=show_all)


@router.get("/node/{node_id}")
def api_get_node(node_id: int):
    """获取单个节点详情"""
    try:
        detail = get_node_detail(node_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    # 附加上跨章节关联
    detail["crossRelations"] = [
        r.model_dump() for r in get_relations_for_node(node_id)
    ]
    return detail


@router.get("/search")
def api_search(q: str = Query(..., min_length=1, description="搜索关键词")):
    """按标签模糊搜索知识点"""
    return search_nodes(q)


@router.get("/stats")
def api_get_stats():
    """获取图谱统计信息"""
    return get_stats()
