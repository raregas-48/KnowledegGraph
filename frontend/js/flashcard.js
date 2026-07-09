/** 知识闪卡：正面书名 + 背面定义/要点，支持翻转和随机复习 */

let currentCardNodeId = null;
let isCardFlipped = false;

/**
 * 初始化闪卡
 */
function initFlashcard() {
    // 随机复习按钮
    document.getElementById('btn-random-review').addEventListener('click', openRandomFlashcard);

    // 闪卡点击翻转
    document.getElementById('flashcard-overlay').addEventListener('click', (e) => {
        if (e.target.closest('#flashcard-close') || e.target.closest('#flashcard-edit-btn')) return;
        flipCard();
    });

    document.getElementById('flashcard-close').addEventListener('click', closeFlashcard);

    // 编辑按钮
    document.getElementById('flashcard-edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openFlashcardEditor();
    });
}

/**
 * 打开指定知识点的闪卡
 */
async function openFlashcard(nodeId, nodeLabel) {
    currentCardNodeId = nodeId;
    isCardFlipped = false;

    const overlay = document.getElementById('flashcard-overlay');
    const card = document.getElementById('flashcard-card');
    const frontEl = document.getElementById('flashcard-front-text');
    const backEl = document.getElementById('flashcard-back-text');

    // 正面：知识点名
    frontEl.textContent = nodeLabel;

    // 尝试获取闪卡背面内容
    try {
        const res = await fetch(`/api/flashcards/${nodeId}`);
        if (res.ok) {
            const data = await res.json();
            renderFlashcardBack(backEl, data.back);
        } else {
            backEl.innerHTML = '<p class="flashcard-empty">暂无内容，点击 ✏️ 编辑闪卡</p>';
        }
    } catch {
        backEl.innerHTML = '<p class="flashcard-empty">加载失败</p>';
    }

    card.classList.remove('flipped');
    overlay.classList.remove('hidden');
}

/**
 * 渲染闪卡背面内容（Markdown + KaTeX）
 */
function renderFlashcardBack(el, markdown) {
    // 保护 LaTeX（同 chat.js 逻辑）
    const mathBlocks = [];
    const protectedMd = markdown
        .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => { mathBlocks.push({d:true, m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; })
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => { mathBlocks.push({d:true, m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; })
        .replace(/\$([^\$]+?)\$/g, (_, m) => { mathBlocks.push({d:false, m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; })
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => { mathBlocks.push({d:false, m:m.trim()}); return `@@M${mathBlocks.length-1}@@`; });

    let html = marked.parse(protectedMd);
    html = html.replace(/@@M(\d+)@@/g, (_, i) => {
        const b = mathBlocks[parseInt(i)];
        return b.d ? `$$${b.m}$$` : `$${b.m}$`;
    });

    el.innerHTML = html;
    if (typeof renderMathInElement === 'function') {
        renderMathInElement(el, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false },
                { left: '\\[', right: '\\]', display: true },
                { left: '\\(', right: '\\)', display: false },
            ],
            throwOnError: false,
            strict: false,
        });
    }
}

/**
 * 翻转卡片
 */
function flipCard() {
    isCardFlipped = !isCardFlipped;
    const card = document.getElementById('flashcard-card');
    if (isCardFlipped) {
        card.classList.add('flipped');
    } else {
        card.classList.remove('flipped');
    }
}

/**
 * 关闭闪卡
 */
function closeFlashcard() {
    document.getElementById('flashcard-overlay').classList.add('hidden');
    currentCardNodeId = null;
    isCardFlipped = false;
}

/**
 * 随机抽取闪卡
 */
async function openRandomFlashcard() {
    try {
        const res = await fetch('/api/flashcards/random');
        if (!res.ok) {
            // 没有任何闪卡，提示用户
            alert('还没有任何闪卡。请先在知识图谱中点击知识点，然后点击 ✏️ 查看/编辑闪卡来创建第一个闪卡。');
            return;
        }
        const card = await res.json();
        openFlashcard(card.nodeId, card.front);
    } catch (e) {
        alert('获取随机闪卡失败');
    }
}

/**
 * 打开闪卡编辑器（弹窗内编辑背面内容）
 */
async function openFlashcardEditor() {
    const nodeId = currentCardNodeId;
    if (!nodeId) return;

    // 获取当前闪卡内容
    let currentBack = '';
    try {
        const res = await fetch(`/api/flashcards/${nodeId}`);
        if (res.ok) {
            const data = await res.json();
            currentBack = data.back;
        }
    } catch {}

    // 简单的编辑弹窗
    const newBack = prompt('编辑闪卡背面内容（支持 Markdown）：', currentBack);
    if (newBack === null) return;  // 用户取消

    // 获取节点标签作为正面文字
    const frontText = document.getElementById('flashcard-front-text').textContent;

    // 保存
    try {
        await fetch('/api/flashcards', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nodeId: nodeId,
                front: frontText,
                back: newBack,
            }),
        });

        // 刷新背面显示（含公式渲染）
        const backEl = document.getElementById('flashcard-back-text');
        renderFlashcardBack(backEl, newBack);

        // 自动翻到背面让用户看到效果
        if (!isCardFlipped) flipCard();
    } catch (e) {
        alert('保存失败');
    }
}