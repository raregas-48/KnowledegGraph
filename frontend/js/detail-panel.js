/** 右侧详情面板 */

const RELATION_TYPE_LABELS = {
    prerequisite: '前置知识',
    related: '相关',
    compare: '对比',
    extends: '扩展',
};

let currentEditingSourceId = null;

/**
 * 初始化详情面板事件
 */
function initDetailPanel() {
    document.getElementById('detail-close').addEventListener('click', hideDetailPanel);
    document.getElementById('btn-add-relation').addEventListener('click', showAddRelationForm);
    document.getElementById('btn-cancel-relation').addEventListener('click', hideAddRelationForm);
    document.getElementById('btn-save-relation').addEventListener('click', saveNewRelation);
    document.getElementById('btn-detail-flashcard').addEventListener('click', () => {
        if (currentDetailNodeId) {
            const label = document.getElementById('detail-label').textContent;
            openFlashcard(currentDetailNodeId, label);
        }
    });
}

/**
 * 显示节点详情
 */
async function showDetailPanel(nodeId) {
    const panel = document.getElementById('detail-panel');
    if (!panel) { console.error('detail-panel 元素不存在'); return; }

    // 立即显示面板 + 强制可见标记
    panel.classList.remove('hidden');
    panel.style.display = '';           // 清除可能的 display:none 残留
    panel.style.visibility = 'visible'; // 清除可能的 visibility:hidden 残留
    console.log('[详情面板] 已打开，nodeId=' + nodeId);

    // 填充骨架文字
    const $ = (id) => document.getElementById(id);
    if ($('detail-label')) $('detail-label').textContent = '加载中...';
    if ($('detail-id')) $('detail-id').textContent = '-';
    if ($('detail-depth')) $('detail-depth').textContent = '-';
    if ($('detail-parent-count')) $('detail-parent-count').textContent = '-';
    if ($('detail-breadcrumb')) $('detail-breadcrumb').innerHTML = '';
    if ($('detail-parents')) $('detail-parents').innerHTML = '';
    if ($('detail-children')) $('detail-children').innerHTML = '';
    if ($('detail-cross-relations')) $('detail-cross-relations').innerHTML = '';
    // 重置例题区
    const exSec = document.getElementById('detail-example-section');
    if (exSec) exSec.classList.add('hidden');
    const exAns = document.getElementById('detail-example-answer');
    if (exAns) exAns.classList.add('hidden');

    try {
        const detail = await API.getNodeDetail(nodeId);
        const node = detail.node;
        currentEditingSourceId = nodeId;

        if ($('detail-label')) $('detail-label').textContent = node.label;
        if ($('detail-id')) $('detail-id').textContent = node.id;
        if ($('detail-depth')) $('detail-depth').textContent = node.depth;
        if ($('detail-parent-count')) $('detail-parent-count').textContent = node.parentIds.length;

        renderBreadcrumb(node);

        const parentsUl = $('detail-parents');
        if (parentsUl) {
            if (detail.parents.length === 0) {
                parentsUl.innerHTML = '<li style="color:#999">无（根节点）</li>';
            } else {
                parentsUl.innerHTML = detail.parents.map(p =>
                    `<li data-node-id="${p.id}">📁 ${escapeHtml(p.label)}</li>`).join('');
            }
        }

        const childrenUl = $('detail-children');
        if (childrenUl) {
            if (detail.children.length === 0) {
                childrenUl.innerHTML = '<li style="color:#999">无（叶子节点）</li>';
            } else {
                childrenUl.innerHTML = detail.children.map(c =>
                    `<li data-node-id="${c.id}">📄 ${escapeHtml(c.label)}</li>`).join('');
            }
        }

        renderCrossRelations(detail.crossRelations || []);

        // 应用场景
        loadApplication(nodeId);

        // 例题
        loadExample(nodeId);

        if ($('detail-parents-section')) $('detail-parents-section').style.display = detail.parents.length === 0 ? 'none' : '';
        if ($('detail-children-section')) $('detail-children-section').style.display = detail.children.length === 0 ? 'none' : '';

        panel.querySelectorAll('#detail-parents li[data-node-id]').forEach(li => {
            li.addEventListener('click', () => {
                const id = parseInt(li.dataset.nodeId);
                if (!isNaN(id)) showDetailPanel(id);
            });
        });
        panel.querySelectorAll('#detail-children li[data-node-id]').forEach(li => {
            li.addEventListener('click', () => {
                const id = parseInt(li.dataset.nodeId);
                if (!isNaN(id)) { showDetailPanel(id); highlightNode(id); }
            });
        });

        populateFormTarget(nodeId);

    } catch (e) {
        console.error('加载节点详情失败', e);
        if ($('detail-label')) $('detail-label').textContent = '加载失败';
        if ($('detail-breadcrumb')) $('detail-breadcrumb').innerHTML =
            '<span style="color:#c0392b">请确认后端服务已启动 (python run.py)</span>';
    }
}

/**
 * 渲染面包屑
 */
function renderBreadcrumb(node) {
    const bc = document.getElementById('detail-breadcrumb');
    if (node.ancestorPaths && node.ancestorPaths.length > 0) {
        const path = node.ancestorPaths[0];  // 显示第一条路径
        const parts = path.map(id => {
            const n = currentNodeMap[id];
            return n ? `<span data-node-id="${id}">${escapeHtml(n.label)}</span>` : String(id);
        });
        bc.innerHTML = parts.join(' &gt; ') + ` &gt; <strong>${escapeHtml(node.label)}</strong>`;

        bc.querySelectorAll('span[data-node-id]').forEach(span => {
            span.addEventListener('click', () => {
                const id = parseInt(span.dataset.nodeId);
                if (!isNaN(id)) showDetailPanel(id);
            });
        });
    } else {
        bc.innerHTML = `<strong>${escapeHtml(node.label)}</strong>`;
    }
}

/**
 * 渲染跨章节关联列表
 */
function renderCrossRelations(relations) {
    const ul = document.getElementById('detail-cross-relations');
    if (relations.length === 0) {
        ul.innerHTML = '<li style="color:#999">暂无跨章节关联</li>';
    } else {
        ul.innerHTML = relations.map(r => {
            const relLabel = r.label || RELATION_TYPE_LABELS[r.type] || r.type;
            const otherLabel = r.sourceId === currentEditingSourceId
                ? r.targetLabel : r.sourceLabel;
            const direction = r.sourceId === currentEditingSourceId ? '→' : '←';
            return `
                <li>
                    <span style="flex:1">
                        <span class="relation-type-badge ${r.type}">${RELATION_TYPE_LABELS[r.type] || r.type}</span>
                        ${direction} ${escapeHtml(otherLabel)}
                        ${r.label ? `<br><small style="color:#999">${escapeHtml(r.label)}</small>` : ''}
                    </span>
                    <button class="relation-delete" data-rel-id="${r.id}" title="删除关联">✕</button>
                </li>
            `;
        }).join('');

        // 绑定删除按钮
        ul.querySelectorAll('.relation-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const relId = btn.dataset.relId;
                await API.deleteRelation(relId);
                await refreshCrossEdges();
                // 重新渲染
                const detail = await API.getNodeDetail(currentEditingSourceId);
                renderCrossRelations(detail.crossRelations || []);
            });
        });
    }
}

/**
 * 为添加关联表单填充可选目标节点
 */
function populateFormTarget(excludeId) {
    const select = document.getElementById('form-target');
    select.innerHTML = '';
    if (!currentNodeMap) return;

    const nodes = Object.values(currentNodeMap)
        .filter(n => n.id !== excludeId)
        .sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'));

    nodes.forEach(n => {
        const option = document.createElement('option');
        option.value = n.id;
        option.textContent = `[${n.id}] ${n.label}`;
        select.appendChild(option);
    });
}

/**
 * 显示/隐藏添加关联表单
 */
function showAddRelationForm() {
    document.getElementById('add-relation-form').classList.remove('hidden');
    document.getElementById('btn-add-relation').style.display = 'none';
}

function hideAddRelationForm() {
    document.getElementById('add-relation-form').classList.add('hidden');
    document.getElementById('btn-add-relation').style.display = '';
}

/**
 * 保存新关联
 */
async function saveNewRelation() {
    const targetId = parseInt(document.getElementById('form-target').value);
    const type = document.getElementById('form-type').value;
    const label = document.getElementById('form-label').value.trim();

    if (!targetId || isNaN(targetId)) return;

    try {
        await API.createRelation({
            sourceId: currentEditingSourceId,
            targetId: targetId,
            type: type,
            label: label,
        });
        hideAddRelationForm();
        await refreshCrossEdges();
        // 重新渲染详情
        const detail = await API.getNodeDetail(currentEditingSourceId);
        renderCrossRelations(detail.crossRelations || []);
    } catch (e) {
        console.error('创建关联失败', e);
        alert('创建关联失败：' + e.message);
    }
}

/**
 * 加载知识点例题
 */
async function loadExample(nodeId) {
    const section = document.getElementById('detail-example-section');
    const problem = document.getElementById('detail-example-problem');
    const answer = document.getElementById('detail-example-answer');
    const btn = document.getElementById('btn-show-answer');
    if (!section) return;

    try {
        const res = await fetch(`/api/examples/${nodeId}`);
        if (!res.ok) { section.classList.add('hidden'); return; }
        const data = await res.json();

        section.classList.remove('hidden');
        // 答案默认隐藏
        if (answer) answer.classList.add('hidden');
        if (btn) btn.textContent = '显示答案';

        // 渲染题目
        if (problem) {
            const mathBlocks = [];
            const p = data.problem
                .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => { mathBlocks.push({d:true,m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; })
                .replace(/\$([^\$]+?)\$/g, (_, m) => { mathBlocks.push({d:false,m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; });
            let html = marked.parse(p, { breaks: true });
            html = html.replace(/@@M(\d+)@@/g, (_, i) => { const b=mathBlocks[parseInt(i)]; return b.d?`$$${b.m}$$`:`$${b.m}$`; });
            problem.innerHTML = html;
            if (typeof renderMathInElement === 'function') {
                renderMathInElement(problem, { delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false });
            }
        }

        // 答案内容（预渲染但不显示）
        if (answer && data.answer) {
            const mb = [];
            const a = data.answer
                .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => { mb.push({d:true,m:m.trim()}); return `@@M${mb.length-1}@@`; })
                .replace(/\$([^\$]+?)\$/g, (_, m) => { mb.push({d:false,m:m.trim()}); return `@@M${mb.length-1}@@`; });
            let h2 = marked.parse(a, { breaks: true });
            h2 = h2.replace(/@@M(\d+)@@/g, (_, i) => { const b=mb[parseInt(i)]; return b.d?`$$${b.m}$$`:`$${b.m}$`; });
            answer.innerHTML = h2;
            if (typeof renderMathInElement === 'function') {
                renderMathInElement(answer, { delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}], throwOnError:false });
            }
        }

        if (btn) {
            btn.onclick = () => {
                if (answer) answer.classList.toggle('hidden');
                btn.textContent = answer && !answer.classList.contains('hidden') ? '隐藏答案' : '显示答案';
            };
        }

    } catch {
        section.classList.add('hidden');
    }
}

/**
 * 加载知识点应用场景
 */
async function loadApplication(nodeId) {
    const el = document.getElementById('detail-application');
    if (!el) return;
    el.textContent = '加载中...';
    try {
        const res = await fetch(`/api/applications/${nodeId}`);
        if (res.ok) {
            const data = await res.json();
            el.textContent = data.content;
        } else {
            el.textContent = '暂无应用信息';
            el.style.color = 'var(--color-text-light)';
        }
    } catch {
        el.textContent = '加载失败';
    }
}

/**
 * 隐藏详情面板
 */
function hideDetailPanel() {
    document.getElementById('detail-panel').classList.add('hidden');
    currentEditingSourceId = null;
    hideAddRelationForm();
}
