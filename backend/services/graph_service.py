"""核心服务：将 topictree.json 树结构转换为图数据结构"""

import json
from backend.config import TOPIC_TREE_PATH
from backend.models.node import KnowledgeNode, GraphEdge, GraphData


def _load_tree() -> list[dict]:
    """读取原始 topictree.json"""
    with open(TOPIC_TREE_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def build_graph(show_all: bool = True) -> GraphData:
    """
    两遍遍历算法：将树转换为图节点和边列表。

    处理 DAG 结构：同一个 id 可以出现在多个父节点下，
    节点按 id 去重，但保留所有 parentIds 和 ancestorPaths。
    """
    tree = _load_tree()
    node_map: dict[int, dict] = {}
    edges: list[GraphEdge] = []
    edge_set: set[str] = set()

    def walk(node_data: dict, parent_id: int | None = None,
             depth: int = 0, ancestor_path: list[int] | None = None):
        if ancestor_path is None:
            ancestor_path = []

        node_id = node_data["id"]
        label = node_data["label"]
        show = node_data.get("show", False)
        children = node_data.get("children", [])

        # ---- 注册/更新节点 ----
        if node_id not in node_map:
            node_map[node_id] = {
                "id": node_id,
                "label": label,
                "depth": depth,
                "parentIds": [],
                "show": show,
                "ancestorPaths": [],
                "childCount": len(children),
                "isLeaf": len(children) == 0,
            }
        else:
            # 同一节点多次出现：保留子节点更丰富的定义
            existing = node_map[node_id]
            if len(children) > existing["childCount"]:
                existing["childCount"] = len(children)
                existing["isLeaf"] = len(children) == 0
                existing["label"] = label
                existing["show"] = show

        # ---- 记录父节点关系 ----
        if parent_id is not None:
            if parent_id not in node_map[node_id]["parentIds"]:
                node_map[node_id]["parentIds"].append(parent_id)

            full_path = ancestor_path + [parent_id]
            if full_path not in node_map[node_id]["ancestorPaths"]:
                node_map[node_id]["ancestorPaths"].append(full_path)

            # 创建层级边
            edge_key = f"e_{parent_id}_{node_id}"
            if edge_key not in edge_set:
                edge_set.add(edge_key)
                edges.append(GraphEdge(
                    id=edge_key,
                    source=str(parent_id),
                    target=str(node_id),
                    type="hierarchy",
                    label="",
                ))

        # ---- 递归处理子节点 ----
        new_path = ancestor_path + [node_id]
        for child in children:
            walk(child, parent_id=node_id, depth=depth + 1,
                 ancestor_path=new_path)

    # 从根节点开始遍历
    for root_node in tree:
        walk(root_node)

    # 构建节点列表
    nodes = [KnowledgeNode(**info) for info in node_map.values()]

    # 按 show_all 过滤
    if not show_all:
        nodes = [n for n in nodes if n.show]
        visible_ids = {n.id for n in nodes}
        edges = [e for e in edges
                 if int(e.source) in visible_ids and int(e.target) in visible_ids]

    return GraphData(nodes=nodes, edges=edges)


def get_node_detail(node_id: int) -> dict:
    """获取单个节点的详细信息（含父节点名、子节点名）"""
    graph = build_graph()

    # 建立 id -> label 的索引
    label_map = {n.id: n.label for n in graph.nodes}

    target = None
    for n in graph.nodes:
        if n.id == node_id:
            target = n
            break

    if target is None:
        raise ValueError(f"节点 {node_id} 不存在")

    # 收集父子信息
    parents = [{"id": pid, "label": label_map.get(pid, "未知")}
               for pid in target.parentIds]
    children = []
    for e in graph.edges:
        if e.type == "hierarchy" and int(e.source) == node_id:
            cid = int(e.target)
            children.append({"id": cid, "label": label_map.get(cid, "未知")})

    return {
        "node": target.model_dump(),
        "parents": parents,
        "children": children,
    }


def search_nodes(query: str) -> list[dict]:
    """按标签模糊搜索节点"""
    graph = build_graph()
    results = []
    q = query.lower()
    for n in graph.nodes:
        if q in n.label.lower():
            results.append({
                "id": n.id,
                "label": n.label,
                "depth": n.depth,
                "parentIds": n.parentIds,
            })
    # 按深度排序：浅层先显示
    results.sort(key=lambda x: (x["depth"], x["label"]))
    return results


def get_stats() -> dict:
    """获取图谱统计信息"""
    graph = build_graph()
    root_nodes = [n for n in graph.nodes if n.depth == 0]
    chapter_nodes = [n for n in graph.nodes if n.depth == 1]
    leaf_nodes = [n for n in graph.nodes if n.isLeaf]
    max_depth = max((n.depth for n in graph.nodes), default=0)
    multi_parent = [n for n in graph.nodes if len(n.parentIds) > 1]

    return {
        "totalNodes": len(graph.nodes),
        "totalEdges": len(graph.edges),
        "maxDepth": max_depth,
        "rootChapterCount": len(root_nodes),
        "chapterCount": len(chapter_nodes),
        "leafCount": len(leaf_nodes),
        "multiParentCount": len(multi_parent),
        "multiParentNodes": [{"id": n.id, "label": n.label,
                              "parentIds": n.parentIds}
                             for n in multi_parent],
        "rootChapters": [{"id": n.id, "label": n.label} for n in root_nodes],
    }
