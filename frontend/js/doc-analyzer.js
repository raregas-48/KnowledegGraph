/** 文档解析：上传文件 → AI分析 → 图谱高亮匹配知识点 */

let docMatches = []; // 当前分析匹配结果

function initDocAnalyzer() {
    const btn = document.getElementById('btn-doc-analyze');
    const input = document.getElementById('doc-file-input');
    const panel = document.getElementById('doc-result-panel');
    const close = document.getElementById('doc-result-close');

    btn.addEventListener('click', () => input.click());
    input.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            uploadAndAnalyze(e.target.files[0]);
        }
    });
    close.addEventListener('click', () => {
        panel.classList.add('hidden');
        clearDocHighlight();
    });
}

async function uploadAndAnalyze(file) {
    const panel = document.getElementById('doc-result-panel');
    const body = document.getElementById('doc-result-body');

    panel.classList.remove('hidden');
    body.innerHTML = '<p style="text-align:center;color:var(--color-text-light);padding:20px;">AI 正在分析文档，请稍候...</p>';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/analyze-document', { method: 'POST', body: formData });
        const data = await res.json();

        if (data.error) {
            body.innerHTML = `<p style="color:#c0392b">${escapeHtml(data.error)}</p>`;
            return;
        }

        docMatches = data.matches || [];
        console.log('[文档解析] API返回数据:', data);
        console.log('[文档解析] matches数组:', docMatches);

        // 按关联度排序：高 > 中 > 低（兼容 AI 返回的各种格式）
        const relevanceRank = (r) => {
            if (!r) return 3;
            if (r.includes('高')) return 0;
            if (r.includes('中')) return 1;
            if (r.includes('低')) return 2;
            return 3;
        };
        docMatches.sort((a, b) => relevanceRank(a.relevance) - relevanceRank(b.relevance));

        renderDocResult(data, body);

        // 在图谱中高亮匹配节点
        highlightDocMatches();

        // 重新设置关闭按钮事件
        document.getElementById('doc-result-close').onclick = () => {
            panel.classList.add('hidden');
            clearDocHighlight();
        };

    } catch (e) {
        body.innerHTML = `<p style="color:#c0392b">分析失败: ${e.message}</p>`;
    }
}

function renderDocResult(data, container) {
    const relevanceColor = (r) => {
        if (!r) return '#999';
        if (r.includes('高')) return '#c0392b';
        if (r.includes('中')) return '#e67e22';
        return '#7f8c8d';
    };

    container.innerHTML = `
        <div class="doc-summary">
            <strong>📄 ${escapeHtml(data.filename)}</strong>
            <p>${escapeHtml(data.summary || '')}</p>
        </div>
        <div class="doc-match-count">
            匹配到 <strong>${docMatches.length}</strong> 个知识点
            <button class="doc-clear-btn" onclick="clearDocHighlight()">清除高亮</button>
        </div>
        <div class="doc-matches">
            ${docMatches.map((m, i) => `
                <div class="doc-match-item relevance-${m.relevance}" data-node-id="${m.nodeId}">
                    <div class="doc-match-header">
                        <span class="doc-relevance-badge" style="background:${relevanceColor(m.relevance)}">${m.relevance || '?'}</span>
                        <span class="doc-match-label">${escapeHtml(m.nodeLabel || `节点${m.nodeId}`)}</span>
                    </div>
                    <div class="doc-match-detail">
                        <p><strong>文档内容：</strong>${escapeHtml(m.docContent || '')}</p>
                        <p><strong>对应关系：</strong>${escapeHtml(m.relationship || '')}</p>
                    </div>
                </div>
            `).join('')}
        </div>
        <button class="doc-clear-btn" onclick="clearDocHighlight()" style="margin-top:12px;">清除图谱高亮</button>
    `;

    // 点击匹配项：清除全局变暗 → 单独高亮该节点 → 定位
    container.querySelectorAll('.doc-match-item').forEach(item => {
        item.addEventListener('click', () => {
            const nodeId = parseInt(item.dataset.nodeId);
            if (isNaN(nodeId) || !cy) return;

            // 高亮选中项
            container.querySelectorAll('.doc-match-item').forEach(el => el.classList.remove('selected'));
            item.classList.add('selected');

            // 清除文档全局变暗
            cy.nodes().removeClass('dimmed doc-matched');
            cy.edges().removeClass('doc-matched-edge doc-dimmed');

            // 单独高亮目标节点
            cy.nodes().forEach(n => {
                if (n.id() !== String(nodeId)) n.addClass('dimmed');
            });
            const target = cy.getElementById(String(nodeId));
            if (target.length > 0) {
                target.addClass('highlight');
                cy.animate({ center: { eles: target }, zoom: 1.5, duration: 500 });
                setTimeout(() => target.removeClass('highlight'), 3000);
            }

            // 同时打开详情面板
            if (typeof showDetailPanel === 'function') showDetailPanel(nodeId);
        });
    });
}

function highlightDocMatches() {
    if (!cy) return;
    clearDocHighlight();
    const ids = new Set(docMatches.map(m => String(m.nodeId)));
    console.log('[文档解析] 高亮匹配节点:', [...ids]);

    cy.nodes().forEach(node => {
        if (ids.has(node.id())) {
            node.removeClass('dimmed');
            node.addClass('doc-matched');
        } else {
            node.addClass('dimmed');
        }
    });

    cy.edges().forEach(edge => {
        const s = edge.source().id();
        const t = edge.target().id();
        if (ids.has(s) && ids.has(t)) {
            edge.addClass('doc-matched-edge');
            edge.removeClass('doc-dimmed');
        } else {
            edge.addClass('doc-dimmed');
        }
    });
    console.log('[文档解析] 高亮完成，匹配数:', ids.size);
}

function clearDocHighlight() {
    if (!cy) return;
    cy.nodes().removeClass('doc-matched dimmed');
    cy.edges().removeClass('doc-matched-edge doc-dimmed');
    docMatches = [];
}
