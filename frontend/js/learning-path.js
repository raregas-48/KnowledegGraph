/** 学习路径：搜索知识点 → 在图谱中高亮完整前置知识链 */

let pathOriginalStyles = null;

/**
 * 初始化学习路径功能
 */
function initLearningPath() {
    const btn = document.getElementById('btn-learning-path');
    const modal = document.getElementById('path-modal');
    const input = document.getElementById('path-search-input');
    const closeBtn = document.getElementById('path-modal-close');
    const resultsDiv = document.getElementById('path-results');

    // 打开弹窗
    btn.addEventListener('click', () => {
        modal.classList.remove('hidden');
        input.value = '';
        resultsDiv.innerHTML = '<div class="path-hint">输入你想学的知识点名称，按 Enter 搜索</div>';
        setTimeout(() => input.focus(), 100);
    });

    // 关闭弹窗
    closeBtn.addEventListener('click', () => { modal.classList.add('hidden'); });
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });

    // 搜索输入
    input.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const query = input.value.trim();
            if (!query) return;
            await doPathSearch(query);
        }
    });
}

/**
 * 搜索知识点
 */
async function doPathSearch(query) {
    const resultsDiv = document.getElementById('path-results');
    resultsDiv.innerHTML = '<div class="path-hint">搜索中...</div>';

    try {
        const data = await fetch(`/api/learning-path?q=${encodeURIComponent(query)}`).then(r => r.json());

        if (data.type === 'none') {
            resultsDiv.innerHTML = '<div class="path-hint" style="color:#c0392b">未找到匹配的知识点，请换个关键词</div>';
            return;
        }

        if (data.type === 'path') {
            // 精确匹配：关闭弹窗，在图谱中高亮
            document.getElementById('path-modal').classList.add('hidden');
            highlightPathInGraph(data);
            showPathBadge(data);
        } else if (data.type === 'candidates') {
            // 多个候选让用户点击选择
            resultsDiv.innerHTML = '<div class="path-hint">找到多个匹配，请点击选择：</div>' +
                data.candidates.map(c => `
                    <div class="path-candidate" data-id="${c.id}">
                        <span class="path-candidate-label">${escapeHtml(c.label)}</span>
                        <span class="path-candidate-depth">深度 ${c.depth}</span>
                    </div>
                `).join('');

            resultsDiv.querySelectorAll('.path-candidate').forEach(el => {
                el.addEventListener('click', async () => {
                    const id = parseInt(el.dataset.id);
                    const pathData = await fetch(`/api/learning-path?id=${id}`).then(r => r.json());
                    pathData.type = 'path';
                    document.getElementById('path-modal').classList.add('hidden');
                    highlightPathInGraph(pathData);
                    showPathBadge(pathData);
                });
            });
        }
    } catch (e) {
        resultsDiv.innerHTML = '<div class="path-hint" style="color:#c0392b">搜索失败，请检查后端服务</div>';
    }
}

/**
 * 在图谱中高亮学习路径
 */
function highlightPathInGraph(data) {
    if (!cy) return;
    clearLearningPath();

    const pathNodeIds = new Set(data.nodes.map(n => String(n.id)));
    const pathEdgeKeys = new Set(data.edges.map(e => `${e.source}-${e.target}`));

    cy.nodes().forEach(node => {
        if (pathNodeIds.has(node.id())) {
            node.removeClass('dimmed');
            if (String(data.targetId) === node.id()) {
                node.addClass('path-target-node');
            } else {
                node.addClass('path-node');
            }
        } else {
            node.addClass('dimmed');
        }
    });

    cy.edges().forEach(edge => {
        const key = `${edge.source().id()}-${edge.target().id()}`;
        if (pathEdgeKeys.has(key)) {
            edge.addClass('path-edge');
        } else {
            edge.addClass('dimmed');
        }
    });

    // 定位到目标节点
    const targetNode = cy.getElementById(String(data.targetId));
    if (targetNode.length > 0) {
        cy.animate({
            center: { eles: targetNode },
            zoom: 1.3,
            duration: 600,
        });
    }
}

/**
 * 在图谱左下角显示路径信息卡片
 */
function showPathBadge(data) {
    const badge = document.getElementById('path-badge');
    const targetNode = data.nodes.find(n => n.id === data.targetId);
    const sorted = [...data.nodes].sort((a, b) => a.depth - b.depth);

    document.getElementById('path-badge-title').textContent = '🗺 ' + (targetNode?.label || '');
    document.getElementById('path-badge-count').textContent = `${data.totalSteps} 步`;

    const stepsList = document.getElementById('path-badge-steps');
    stepsList.innerHTML = sorted.map((n, i) => `
        <span class="path-badge-step ${n.id === data.targetId ? 'is-target' : ''}">
            ${i + 1}. ${escapeHtml(n.label)}
        </span>
    `).join('');

    badge.classList.remove('hidden');
}

/**
 * 清除学习路径高亮
 */
function clearLearningPath() {
    if (!cy) return;
    cy.elements().removeClass('dimmed path-node path-target-node path-edge');
    document.getElementById('path-badge').classList.add('hidden');
    pathOriginalStyles = null;
}