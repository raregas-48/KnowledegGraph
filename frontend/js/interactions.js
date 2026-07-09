/** 用户交互：展开/折叠、hover 高亮、点击、拖拽避让 */

let currentDetailNodeId = null;
let dragRelayoutTimer = null;
let dragStartPos = null;  // 拖拽前节点的原始位置（用于回弹）

/**
 * 绑定图谱交互事件
 */
function bindInteractions() {
    if (!cy) return;

    // ---- 点击节点：显示详情 + 高亮关联知识点 ----
    cy.on('tap', 'node', (evt) => {
        const node = evt.target;
        const nodeId = parseInt(node.id());
        currentDetailNodeId = nodeId;
        showDetailPanel(nodeId);

        // 高亮与该节点直接相连的所有知识点
        highlightNeighborhood(node);
    });

    // ---- 点击画布空白：取消选中 + 清除高亮 ----
    cy.on('tap', (evt) => {
        if (evt.target === cy) {
            currentDetailNodeId = null;
            clearHighlight();
        }
    });

    // ---- 双击节点：展开/折叠 ----
    cy.on('dbltap', 'node', (evt) => {
        const node = evt.target;
        toggleCollapse(node);
    });

    // ---- 边 hover：轻微高亮（不干扰整体视觉） ----
    cy.on('mouseover', 'edge', (evt) => {
        evt.target.addClass('edge-hover');
    });
    cy.on('mouseout', 'edge', (evt) => {
        evt.target.removeClass('edge-hover');
    });

    // ---- 拖拽开始：记录原始位置 ----
    cy.on('grab', 'node', (evt) => {
        const pos = evt.target.position();
        dragStartPos = { x: pos.x, y: pos.y };
    });

    // ---- 拖拽释放：碰撞检测 + 回弹 ----
    cy.on('free', 'node', (evt) => {
        const draggedNode = evt.target;
        const startPos = dragStartPos;
        dragStartPos = null;
        if (dragRelayoutTimer) clearTimeout(dragRelayoutTimer);
        dragRelayoutTimer = setTimeout(() => {
            resolveAllOverlaps(draggedNode, 60, 14, startPos);
        }, 150);
    });

    // ---- dimmed 样式 ----
    cy.style()
        .selector('.dimmed')
        .style({ 'opacity': 0.12 })
        .update();
    cy.style()
        .selector('.edge-hover')
        .style({ 'width': 3, 'line-color': '#c0392b' })
        .update();
}

/**
 * 展开/折叠节点子树
 */
function toggleCollapse(node) {
    const nodeId = node.id();
    const isCurrentlyCollapsed = collapsedNodes[nodeId];

    if (isCurrentlyCollapsed) {
        expandNode(node);
    } else {
        collapseNode(node);
    }
}

/**
 * 折叠：隐藏直接和间接子节点及其关联边
 */
function collapseNode(node) {
    const nodeId = node.id();
    const descendants = node.successors();
    descendants.hide();
    descendants.connectedEdges().hide();
    node.addClass('collapsed');
    collapsedNodes[nodeId] = true;
}

/**
 * 展开：显示直接子节点
 */
function expandNode(node) {
    const nodeId = node.id();
    const directChildren = node.outgoers('node');
    directChildren.show();
    directChildren.connectedEdges('.hierarchy').show();
    if (showCrossEdges) {
        directChildren.connectedEdges('.cross-relation').show();
    }
    node.removeClass('collapsed');
    collapsedNodes[nodeId] = false;
}

/**
 * 重置所有折叠状态
 */
function expandAll() {
    if (!cy) return;
    collapsedNodes = {};
    cy.nodes().show().removeClass('collapsed');
    cy.edges('.hierarchy').show();
    if (showCrossEdges) {
        cy.edges('.cross-relation').show();
    }
}

/**
 * 高亮与指定节点直接相连的所有知识点（点击时触发）
 * 其他不相关的节点变暗，关联边保持清晰
 */
function highlightNeighborhood(node) {
    if (!cy) return;
    const neighborhood = node.closedNeighborhood();  // 节点自身 + 直接邻居 + 相连的边
    cy.elements().addClass('dimmed');
    neighborhood.removeClass('dimmed');
}

/**
 * 清除所有高亮，恢复全部节点和边的正常显示
 */
function clearHighlight() {
    if (!cy) return;
    cy.elements().removeClass('dimmed');
}

/**
 * 碰撞检测 + 迭代推开，直到所有可见节点互不遮挡
 *
 * @param {object} anchoredNode - 被拖拽的节点，其位置固定不动
 * @param {number} maxIter      - 最大迭代次数
 * @param {number} padding      - 节点间最小间距（px）
 */
function resolveAllOverlaps(anchoredNode, maxIter = 60, padding = 14, preDragPos = null) {
    if (!cy) return;

    const allNodes = cy.nodes().filter(n => n.visible());
    const total = allNodes.length;
    if (total < 2) return;

    // 找到被拖节点
    let anchorIndex = -1;
    if (anchoredNode) {
        for (let i = 0; i < total; i++) {
            if (allNodes[i].id() === anchoredNode.id()) { anchorIndex = i; break; }
        }
    }

    // ═══ Phase 1: 静默计算目标位置 ═══

    const nodeInfo = [];
    const positions = [];
    for (let i = 0; i < total; i++) {
        const n = allNodes[i];
        const pos = n.position();
        positions.push({ x: pos.x, y: pos.y });
        nodeInfo.push({
            hw: n.width()  / 2 + padding,
            hh: n.height() / 2 + padding,
        });
    }

    for (let iter = 0; iter < maxIter; iter++) {
        let hasOverlap = false;
        const deltas = new Array(total).fill(null).map(() => ({ dx: 0, dy: 0, count: 0 }));

        for (let i = 0; i < total; i++) {
            const ai = nodeInfo[i];
            for (let j = i + 1; j < total; j++) {
                const aj = nodeInfo[j];
                const dx = positions[i].x - positions[j].x;
                const dy = positions[i].y - positions[j].y;
                const overlapX = ai.hw + aj.hw - Math.abs(dx);
                const overlapY = ai.hh + aj.hh - Math.abs(dy);

                if (overlapX > 0 && overlapY > 0) {
                    hasOverlap = true;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const push = Math.max(overlapX, overlapY) * 0.5;

                    deltas[i].dx += nx * push; deltas[i].dy += ny * push; deltas[i].count++;
                    deltas[j].dx -= nx * push; deltas[j].dy -= ny * push; deltas[j].count++;
                }
            }
        }

        for (let i = 0; i < total; i++) {
            if (deltas[i].count > 0) {
                positions[i].x += deltas[i].dx;
                positions[i].y += deltas[i].dy;
            }
        }

        if (!hasOverlap) break;
    }

    // 回弹：被拖节点 50% 弹回拖拽前的原始位置
    if (preDragPos && anchorIndex >= 0) {
        positions[anchorIndex].x = preDragPos.x * 0.5 + positions[anchorIndex].x * 0.5;
        positions[anchorIndex].y = preDragPos.y * 0.5 + positions[anchorIndex].y * 0.5;
    }

    // ═══ Phase 2: easeOutCubic 缓动动画 ═══

    const moves = [];
    for (let i = 0; i < total; i++) {
        const n = allNodes[i];
        const sx = n.position().x;
        const sy = n.position().y;
        const tx = positions[i].x;
        const ty = positions[i].y;
        const d = Math.abs(tx - sx) + Math.abs(ty - sy);
        if (d > 0.5) {
            moves.push({ node: n, sx, sy, tx, ty });
        }
    }

    if (moves.length === 0) return;

    const startTime = performance.now();
    const DURATION = 450;

    function animate(now) {
        const t = Math.min((now - startTime) / DURATION, 1.0);
        const e = 1 - Math.pow(1 - t, 3);

        for (const m of moves) {
            m.node.position({
                x: m.sx + (m.tx - m.sx) * e,
                y: m.sy + (m.ty - m.sy) * e,
            });
        }

        if (t < 1) {
            requestAnimationFrame(animate);
        }
    }

    requestAnimationFrame(animate);
}