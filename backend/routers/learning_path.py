"""学习路径 API 路由"""

from fastapi import APIRouter, Query

from backend.services.learning_path import search_and_compute_path, compute_learning_path

router = APIRouter(prefix="/api", tags=["learning-path"])


@router.get("/learning-path")
def api_learning_path(
    q: str = Query(default="", description="搜索关键词"),
    id: int = Query(default=0, description="直接指定节点 ID（优先级高于 q）"),
):
    """
    获取某个知识点的完整前置学习路径。

    - 传 `id` → 直接获取该节点的学习路径
    - 传 `q` → 按关键词搜索，精确匹配返回路径，多个匹配返回候选列表
    """
    if id > 0:
        path = compute_learning_path(id)
        path["type"] = "path"
        return path
    return search_and_compute_path(q)