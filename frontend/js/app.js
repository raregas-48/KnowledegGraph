/** 应用主入口 */

document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 加载图谱数据
        const graphData = await API.getGraph(true);

        // 初始化 Cytoscape
        initCytoscape(graphData);

        // 加载跨章节关联边
        refreshCrossEdges();

        // 绑定交互事件
        bindInteractions();

        // 初始化搜索
        initSearch();

        // 初始化详情面板
        initDetailPanel();

        // 初始化 AI 助教
        initChat();

        // 初始化学习路径
        initLearningPath();

        // 初始化闪卡
        initFlashcard();

        // 初始化层级筛选
        initDepthFilter();

        // 初始化文档解析
        initDocAnalyzer();

        // 初始化打赏
        initDonate();

        // 隐藏加载层
        document.getElementById('loading').classList.add('hidden');

        console.log(`知识图谱加载完成: ${graphData.nodes.length} 个节点, ${graphData.edges.length} 条边`);

    } catch (e) {
        console.error('初始化失败', e);
        document.getElementById('loading').innerHTML = `
            <p style="color:#e74c3c">加载失败: ${e.message}</p>
            <p style="font-size:14px">请确认后端已启动 (python run.py)</p>
        `;
    }

    // ---- 工具栏按钮 ----
    document.getElementById('btn-fit').addEventListener('click', () => {
        if (cy) cy.fit(undefined, 40);
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
        expandAll();
        // 布局结束后自动检测并消除遮挡
        cy.one('layoutstop', () => {
            setTimeout(() => {
                if (typeof resolveAllOverlaps === 'function') {
                    resolveAllOverlaps(null);
                }
            }, 400);
        });
        runForceLayout();
    });

    document.getElementById('btn-toggle-cross').addEventListener('click', function () {
        const visible = toggleCrossEdges();
        this.textContent = visible ? '🔗 跨关联' : '🔗 跨关联(关)';
        if (!visible) {
            this.style.opacity = '0.5';
        } else {
            this.style.opacity = '1';
        }
    });

    document.getElementById('btn-export').addEventListener('click', () => {
        exportPNG();
    });

    // ---- 键盘快捷键 ----
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideDetailPanel();
            // 同时关闭筛选下拉
            document.getElementById('filter-dropdown').classList.add('hidden');
        }
        if (e.key === 'f' && !e.ctrlKey && !e.metaKey && document.activeElement === document.body) {
            if (cy) cy.fit(undefined, 40);
        }
    });
});

/**
 * 层级筛选：按深度显示/隐藏节点
 */
function initDepthFilter() {
    const btn = document.getElementById('btn-filter');
    const dropdown = document.getElementById('filter-dropdown');
    const checkboxes = dropdown.querySelectorAll('input[type=checkbox]');

    let visibleDepths = new Set([0, 1, 2, 3]);

    // 动态注册筛选样式
    if (cy) {
        cy.style().selector('node.filter-dim').style({ 'opacity': 0.06 }).update();
        cy.style().selector('edge.filter-dim').style({ 'opacity': 0.04 }).update();
    }

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('#depth-filter')) {
            dropdown.classList.add('hidden');
        }
    });

    checkboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            const depth = parseInt(cb.value);
            if (cb.checked) {
                visibleDepths.add(depth);
            } else {
                visibleDepths.delete(depth);
            }
            applyDepthFilter(visibleDepths);
        });
    });
}

/**
 * 应用层级筛选到图谱
 */
function applyDepthFilter(visibleDepths) {
    if (!cy) return;

    // 全选：恢复所有
    if (visibleDepths.size >= 4) {
        cy.nodes().removeClass('filter-dim');
        cy.edges().removeClass('filter-dim');
        return;
    }

    // 遍历所有节点
    cy.nodes().forEach(node => {
        const depth = Math.min(node.data('depth') || 0, 3);
        if (visibleDepths.has(depth)) {
            node.removeClass('filter-dim');
        } else {
            node.addClass('filter-dim');
        }
    });

    // 边：两端都隐藏才变暗
    cy.edges().forEach(edge => {
        const src = edge.source();
        const tgt = edge.target();
        if (src.hasClass('filter-dim') || tgt.hasClass('filter-dim')) {
            edge.addClass('filter-dim');
        } else {
            edge.removeClass('filter-dim');
        }
    });
}
