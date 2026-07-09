/** 搜索功能 */

let searchTimeout = null;
const DEBOUNCE_MS = 300;

/**
 * 初始化搜索
 */
function initSearch() {
    const input = document.getElementById('search-input');
    const dropdown = document.getElementById('search-results');

    input.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        const query = input.value.trim();
        if (query.length === 0) {
            dropdown.classList.add('hidden');
            return;
        }
        searchTimeout = setTimeout(() => doSearch(query), DEBOUNCE_MS);
    });

    // 点击空白关闭下拉
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) {
            dropdown.classList.add('hidden');
        }
    });

    // Ctrl+F 聚焦搜索
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            input.focus();
            input.select();
        }
    });
}

/**
 * 执行搜索
 */
async function doSearch(query) {
    const dropdown = document.getElementById('search-results');
    try {
        const results = await API.search(query);
        if (results.length === 0) {
            dropdown.innerHTML = '<div class="search-result-item" style="color:#999">未找到匹配知识点</div>';
        } else {
            dropdown.innerHTML = results.map(r => `
                <div class="search-result-item" data-node-id="${r.id}">
                    <strong>${escapeHtml(r.label)}</strong>
                    <span style="color:#999;font-size:12px;margin-left:8px;">深度 ${r.depth}</span>
                </div>
            `).join('');
        }
        dropdown.classList.remove('hidden');

        // 绑定点击事件
        dropdown.querySelectorAll('.search-result-item[data-node-id]').forEach(item => {
            item.addEventListener('click', () => {
                const nodeId = parseInt(item.dataset.nodeId);
                onSearchSelect(nodeId);
            });
        });
    } catch (e) {
        console.error('搜索失败', e);
    }
}

/**
 * 选中搜索结果
 */
function onSearchSelect(nodeId) {
    const dropdown = document.getElementById('search-results');
    const input = document.getElementById('search-input');

    dropdown.classList.add('hidden');
    input.value = '';

    // 确保所有祖先路径上的节点可见
    ensureAncestorsVisible(nodeId);

    // 高亮并定位
    highlightNode(nodeId);

    // 显示详情
    showDetailPanel(nodeId);
}

/**
 * 确保节点的所有祖先都被展开
 */
function ensureAncestorsVisible(nodeId) {
    if (!cy || !currentNodeMap) return;
    const nodeData = currentNodeMap[nodeId];
    if (!nodeData) return;

    // 对每个祖先路径，确保所有祖先节点是展开状态
    for (const path of (nodeData.ancestorPaths || [])) {
        for (const ancestorId of path) {
            const ancestorNode = cy.getElementById(String(ancestorId));
            if (ancestorNode.length > 0 && ancestorNode.hidden()) {
                ancestorNode.show();
            }
            // 如果祖先处于折叠状态，先展开
            if (collapsedNodes[String(ancestorId)]) {
                expandNode(ancestorNode);
            }
        }
    }
}

/**
 * HTML 转义
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
