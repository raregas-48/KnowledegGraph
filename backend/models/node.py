"""知识图谱节点与边的 Pydantic 模型"""

from pydantic import BaseModel


class KnowledgeNode(BaseModel):
    """知识点节点"""
    id: int
    label: str
    depth: int
    parentIds: list[int]
    show: bool
    ancestorPaths: list[list[int]]  # 从根到该节点的所有路径
    childCount: int
    isLeaf: bool


class GraphEdge(BaseModel):
    """图谱边"""
    id: str
    source: str        # Cytoscape.js 需要字符串类型的 source/target
    target: str
    type: str          # "hierarchy" | "prerequisite" | "related" | "compare" | "extends"
    label: str = ""


class GraphData(BaseModel):
    """完整图谱数据"""
    nodes: list[KnowledgeNode]
    edges: list[GraphEdge]
