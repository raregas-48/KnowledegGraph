/** Cytoscape.js 图谱初始化、样式与布局 */

// 节点深度对应的颜色（浅色主题）
const DEPTH_COLORS = {
    0: '#c0392b',   // 深红色 — 中心/根章节节点，白色文字
    1: '#7fb3d8',   // 柔和蓝色 — 一级分类
    2: '#82e0aa',   // 柔和绿色 — 二级知识点
    3: '#f9e79f',   // 淡黄色 — 重点/叶子节点
};

// 各深度的文字颜色
const DEPTH_TEXT_COLORS = {
    0: '#ffffff',    // 深色背景 → 白色文字
    1: '#2c3e50',    // 浅色背景 → 深色文字
    2: '#2c3e50',
    3: '#5d4e37',    // 黄色背景 → 深棕色文字更清晰
};

// 节点尺寸（根节点较大，深层节点渐小）
const DEPTH_SIZES = {
    0: { width: 200, height: 52, fontSize: 15 },
    1: { width: 170, height: 44, fontSize: 13 },
    2: { width: 150, height: 38, fontSize: 12 },
    3: { width: 130, height: 34, fontSize: 11 },
};

let cy = null;
let currentNodeMap = {};    // id -> node data
let collapsedNodes = {};    // nodeId -> true if collapsed
let showCrossEdges = true;  // 是否显示跨章节关联边

/**
 * 初始化 Cytoscape 实例
 */
function initCytoscape(graphData) {
    // 构建节点索引
    currentNodeMap = {};
    graphData.nodes.forEach(n => { currentNodeMap[n.id] = n; });

    // 转换节点为 Cytoscape 格式
    const elements = [];

    graphData.nodes.forEach(n => {
        const depth = Math.min(n.depth, 3);
        elements.push({
            group: 'nodes',
            data: {
                id: String(n.id),
                label: n.label,
                depth: depth,
                parentIds: n.parentIds.map(String),
                childCount: n.childCount,
                isLeaf: n.isLeaf,
            },
        });
    });

    graphData.edges.forEach(e => {
        if (e.type === 'hierarchy') {
            elements.push({
                group: 'edges',
                data: {
                    id: e.id,
                    source: e.source,
                    target: e.target,
                    type: 'hierarchy',
                },
                classes: 'hierarchy',
            });
        } else {
            elements.push({
                group: 'edges',
                data: {
                    id: e.id,
                    source: e.source,
                    target: e.target,
                    type: e.type,
                    label: e.label,
                },
                classes: `cross-relation ${e.type}`,
            });
        }
    });

    if (cy) { cy.destroy(); }

    cy = cytoscape({
        container: document.getElementById('cy'),
        elements: elements,
        style: getGraphStyle(),
        layout: { name: 'preset' },
        minZoom: 0.1,
        maxZoom: 4,
        wheelSensitivity: 0.3,
    });

    collapsedNodes = {};

    // 初始力布局结束后，运行一次全局碰撞检测
    cy.one('layoutstop', () => {
        setTimeout(() => {
            if (typeof resolveAllOverlaps === 'function') {
                resolveAllOverlaps(null);  // null = 无锚点节点，全部可移动
            }
        }, 300);
    });

    // 运行力导向布局
    runForceLayout();

    return cy;
}

/**
 * 运行力导向布局 (cose) — 强斥力 + 弱重力解决节点重合
 */
function runForceLayout() {
    if (!cy) return;
    cy.layout({
        name: 'cose',
        animate: 'end',
        animationDuration: 1200,
        refresh: 20,
        fit: true,
        padding: 60,
        randomize: true,
        componentSpacing: 200,
        nodeRepulsion: function () { return 50000; },   // 高斥力防重叠
        idealEdgeLength: function () { return 200; },   // 长边拉开距离
        edgeElasticity: function () { return 20; },     // 低弹性避免拉回
        nestingFactor: 1,
        gravity: 8,                                      // 弱重力防吸到中心
        numIter: 4000,                                   // 充分迭代
        initialTemp: 300,
        coolingFactor: 0.88,
        minTemp: 0.3,
    }).run();
}

/**
 * 定义 Cytoscape 样式（浅色主题）
 */
function getGraphStyle() {
    return [
        // ---- 节点基础样式 ----
        {
            selector: 'node',
            style: {
                'label': 'data(label)',
                'text-valign': 'center',
                'text-halign': 'center',
                'font-family': '"Microsoft YaHei", "PingFang SC", "Source Han Sans", Arial, sans-serif',
                'color': '#2c3e50',
                'text-wrap': 'wrap',
                'text-max-width': '160px',
                'shape': 'round-rectangle',
                'border-width': 1,
                'border-color': 'rgba(0,0,0,0.12)',
                'text-outline-width': 0,
                'padding': '8px',
            },
        },
        // ---- 深度 0: 深红色，中心节点，白色文字，带阴影 ----
        {
            selector: 'node[depth=0]',
            style: {
                'background-color': DEPTH_COLORS[0],
                'color': DEPTH_TEXT_COLORS[0],
                'font-size': '15px',
                'font-weight': 'bold',
                'width': 200,
                'height': 52,
                'border-width': 2,
                'border-color': '#a93226',
                'shadow-blur': 6,
                'shadow-color': 'rgba(192,57,43,0.3)',
                'shadow-opacity': 0.5,
                'shadow-offset-x': 1,
                'shadow-offset-y': 2,
            },
        },
        // ---- 深度 1: 柔和蓝色 ----
        {
            selector: 'node[depth=1]',
            style: {
                'background-color': DEPTH_COLORS[1],
                'color': DEPTH_TEXT_COLORS[1],
                'font-size': '13px',
                'font-weight': 'bold',
                'width': 170,
                'height': 44,
                'border-color': '#5b9ec4',
            },
        },
        // ---- 深度 2: 柔和绿色 ----
        {
            selector: 'node[depth=2]',
            style: {
                'background-color': DEPTH_COLORS[2],
                'color': DEPTH_TEXT_COLORS[2],
                'font-size': '12px',
                'width': 150,
                'height': 38,
                'border-color': '#5cb87a',
            },
        },
        // ---- 深度 3+: 淡黄色，较小 ----
        {
            selector: 'node[depth>=3]',
            style: {
                'background-color': DEPTH_COLORS[3],
                'color': DEPTH_TEXT_COLORS[3],
                'font-size': '11px',
                'width': 130,
                'height': 34,
                'border-color': '#d4c07a',
            },
        },
        // ---- 选中态 ----
        {
            selector: 'node:selected',
            style: {
                'border-color': '#c0392b',
                'border-width': 3,
                'border-opacity': 1,
                'shadow-blur': 10,
                'shadow-color': 'rgba(192,57,43,0.4)',
                'shadow-opacity': 0.6,
            },
        },
        // ---- 搜索高亮 ----
        {
            selector: 'node.highlight',
            style: {
                'border-color': '#e67e22',
                'border-width': 3,
                'border-opacity': 1,
                'shadow-blur': 14,
                'shadow-color': '#e67e22',
                'shadow-opacity': 0.6,
            },
        },
        // ---- 已折叠节点标记 ----
        {
            selector: 'node.collapsed',
            style: {
                'border-color': '#e67e22',
                'border-style': 'dashed',
                'border-width': 2,
            },
        },

        // ---- 文档解析：匹配节点高亮 ----
        {
            selector: 'node.doc-matched',
            style: {
                'background-color': '#27ae60',
                'color': '#ffffff',
                'opacity': 1,
                'border-color': '#1e8449',
                'border-width': 3,
                'shadow-blur': 12,
                'shadow-color': '#27ae60',
                'shadow-opacity': 0.6,
            },
        },
        {
            selector: 'edge.doc-matched-edge',
            style: {
                'width': 3,
                'line-color': '#27ae60',
                'opacity': 0.9,
            },
        },
        {
            selector: 'edge.doc-dimmed',
            style: {
                'opacity': 0.06,
            },
        },

        // ---- 层级筛选：被过滤的节点变暗 ----
        {
            selector: 'node.depth-dimmed',
            style: { 'opacity': 0.08 },
        },
        {
            selector: 'edge.depth-dimmed',
            style: { 'opacity': 0.05 },
        },

        // ---- 学习路径：前置节点高亮 ----
        {
            selector: 'node.path-node',
            style: {
                'border-color': '#2980b9',
                'border-width': 3,
                'shadow-blur': 8,
                'shadow-color': '#2980b9',
                'shadow-opacity': 0.4,
            },
        },
        {
            selector: 'node.path-target-node',
            style: {
                'border-color': '#c0392b',
                'border-width': 4,
                'shadow-blur': 14,
                'shadow-color': '#c0392b',
                'shadow-opacity': 0.5,
            },
        },
        {
            selector: 'edge.path-edge',
            style: {
                'width': 2.5,
                'line-color': '#2980b9',
                'target-arrow-color': '#2980b9',
                'opacity': 0.9,
            },
        },

        // ---- 层级关系边：中灰色半透明，平滑贝塞尔曲线 ----
        {
            selector: 'edge.hierarchy',
            style: {
                'width': 1.2,
                'line-color': '#999999',
                'target-arrow-color': '#999999',
                'target-arrow-shape': 'triangle',
                'arrow-scale': 0.7,
                'curve-style': 'bezier',
                'opacity': 0.45,
            },
        },

        // ---- 跨章节关联边（彩色虚线） ----
        {
            selector: 'edge.cross-relation',
            style: {
                'width': 1.8,
                'line-style': 'dashed',
                'line-dash-pattern': [6, 3],
                'curve-style': 'unbundled-bezier',
                'control-point-distances': [60, -60],
                'control-point-weights': [0.5],
                'label': 'data(label)',
                'font-size': '10px',
                'color': '#555',
                'text-background-opacity': 0.9,
                'text-background-color': '#ffffff',
                'text-background-padding': '3px',
                'text-background-shape': 'round-rectangle',
                'target-arrow-shape': 'triangle',
                'arrow-scale': 0.8,
            },
        },
        {
            selector: 'edge.prerequisite',
            style: { 'line-color': '#e67e22', 'target-arrow-color': '#e67e22' },
        },
        {
            selector: 'edge.related',
            style: { 'line-color': '#9b59b6', 'target-arrow-color': '#9b59b6' },
        },
        {
            selector: 'edge.compare',
            style: { 'line-color': '#27ae60', 'target-arrow-color': '#27ae60' },
        },
        {
            selector: 'edge.extends',
            style: { 'line-color': '#c0392b', 'target-arrow-color': '#c0392b' },
        },
    ];
}

/**
 * 刷新跨章节关联边
 */
async function refreshCrossEdges() {
    if (!cy) return;
    try {
        const relations = await API.getRelations();
        cy.edges('.cross-relation').remove();

        relations.forEach(r => {
            const sourceId = String(r.sourceId);
            const targetId = String(r.targetId);
            if (cy.getElementById(sourceId).length === 0) return;
            if (cy.getElementById(targetId).length === 0) return;

            cy.add({
                group: 'edges',
                data: {
                    id: r.id,
                    source: sourceId,
                    target: targetId,
                    type: r.type,
                    label: r.label || '',
                },
                classes: `cross-relation ${r.type}`,
            });
        });

        if (!showCrossEdges) {
            cy.edges('.cross-relation').hide();
        }
    } catch (e) {
        console.error('刷新跨关联边失败', e);
    }
}

/**
 * 切换跨关联边显示
 */
function toggleCrossEdges() {
    showCrossEdges = !showCrossEdges;
    if (!cy) return;
    if (showCrossEdges) {
        cy.edges('.cross-relation').show();
    } else {
        cy.edges('.cross-relation').hide();
    }
    return showCrossEdges;
}

/**
 * 高亮指定节点（搜索定位用）
 */
function highlightNode(nodeId) {
    if (!cy) return;
    const node = cy.getElementById(String(nodeId));
    if (node.length === 0) return;

    ensureAncestorsVisible(nodeId);

    cy.animate({
        center: { eles: node },
        zoom: 1.8,
        duration: 600,
    });

    cy.nodes().removeClass('highlight');
    node.addClass('highlight');

    setTimeout(() => {
        node.removeClass('highlight');
    }, 2500);
}

/**
 * 导出为 PNG（浅色背景）
 */
function exportPNG() {
    if (!cy) return;
    const b64 = cy.png({ full: true, scale: 2, bg: '#f8f8f8' });
    const link = document.createElement('a');
    link.download = '知识图谱.png';
    link.href = b64;
    link.click();
}