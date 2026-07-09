"""学习路径算法：递归查找前置知识链"""

from backend.services.graph_service import build_graph
from backend.services.relation_service import get_all_relations


def _build_adjacency(graph, relations) -> dict[int, set[int]]:
    """
    构建反向邻接表：对于每个节点，记录"哪些节点是它的前置"。

    前置来源：
    1. 层级关系：父节点是子节点的前置（要先学章节才能学子话题）
    2. 跨章节关联：type='prerequisite' 的 source 是 target 的前置
    """
    adj = {}

    # 1. 层级边：parent → child => parent 是 child 的前置
    for edge in graph.edges:
        if edge.type == 'hierarchy':
            parent_id = int(edge.source)
            child_id = int(edge.target)
            if child_id not in adj:
                adj[child_id] = set()
            adj[child_id].add(parent_id)

    # 2. prerequisite 跨关联边
    for rel in relations:
        if rel.type == 'prerequisite':
            src = rel.sourceId
            tgt = rel.targetId
            if tgt not in adj:
                adj[tgt] = set()
            adj[tgt].add(src)

    return adj


def compute_learning_path(node_id: int) -> dict:
    """
    从目标节点出发，递归向上收集所有前置知识节点和边，
    返回完整的学习路径子图。

    返回格式: { nodes: [...], edges: [...], targetId: int }
    """
    graph = build_graph()
    relations = get_all_relations()

    adj = _build_adjacency(graph, relations)

    # BFS / DFS 从目标节点向上收集所有前置
    visited_nodes = set()
    visited_edges = []

    queue = [node_id]
    visited_nodes.add(node_id)

    while queue:
        current = queue.pop(0)
        prerequisites = adj.get(current, set())
        for prereq_id in prerequisites:
            # 记录边（从前置指向当前）
            visited_edges.append({
                "source": prereq_id,
                "target": current,
                "type": "prerequisite_path",
            })
            if prereq_id not in visited_nodes:
                visited_nodes.add(prereq_id)
                queue.append(prereq_id)

    # 构建节点列表（从图谱中获取节点信息）
    all_nodes_map = {n.id: n for n in graph.nodes}

    nodes_result = []
    for nid in visited_nodes:
        if nid in all_nodes_map:
            node = all_nodes_map[nid]
            nodes_result.append({
                "id": node.id,
                "label": node.label,
                "depth": node.depth,
                "isLeaf": node.isLeaf,
                "childCount": node.childCount,
            })

    return {
        "nodes": nodes_result,
        "edges": visited_edges,
        "targetId": node_id,
        "totalSteps": len(visited_nodes),
    }


def search_and_compute_path(query: str) -> dict:
    """
    按关键词搜索知识点，返回路径或候选列表：
    - 精确匹配 1 个 → 直接返回学习路径
    - 匹配多个 → 返回候选列表供用户选择
    - 无匹配 → 返回空
    """
    from backend.services.graph_service import search_nodes

    results = search_nodes(query)
    if len(results) == 0:
        return {"type": "none", "candidates": []}
    elif len(results) == 1:
        path = compute_learning_path(results[0]["id"])
        path["type"] = "path"
        return path
    else:
        return {
            "type": "candidates",
            "candidates": [{"id": r["id"], "label": r["label"], "depth": r["depth"]} for r in results[:10]],
        }
