/** AI 助教聊天面板 */

let chatMessages = [];      // 对话历史
let isChatLoading = false;  // 是否正在等待 AI 回复

// ---- 拖拽相关 ----
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let panelStartLeft = 0;
let panelStartTop = 0;

// ---- 放大相关 ----
let isChatMaximized = false;

/**
 * 初始化聊天面板
 */
function initChat() {
    const toggleBtn = document.getElementById('chat-toggle');
    const closeBtn = document.getElementById('chat-close');
    const maxBtn = document.getElementById('chat-maximize');
    const header = document.getElementById('chat-header');
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send');

    toggleBtn.addEventListener('click', openChatPanel);
    closeBtn.addEventListener('click', closeChatPanel);
    maxBtn.addEventListener('click', toggleChatMaximize);
    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // ---- 拖拽：mouse 事件绑定在 header 上 ----
    header.addEventListener('mousedown', onDragStart);
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup', onDragEnd);

    // 初始欢迎消息
    appendMessage('assistant', '你好！我是信号与系统的 AI 助教 📚\n\n我可以帮你：\n• 解释课程中的知识点\n• 梳理概念之间的关系\n• 解答习题和计算题\n• 帮你理解傅里叶变换、拉氏变换、z变换等内容\n\n直接问我问题吧！');
}

// ═══════════════ 拖拽 ═══════════════

function onDragStart(e) {
    // 只在 header 区域触发（排除关闭/放大按钮）
    if (e.target.closest('button')) return;
    isDragging = true;
    const panel = document.getElementById('chat-panel');
    const rect = panel.getBoundingClientRect();

    dragStartX = e.clientX;
    dragStartY = e.clientY;
    panelStartLeft = rect.left;
    panelStartTop = rect.top;

    panel.style.transition = 'none';
    panel.style.cursor = 'grabbing';
    e.preventDefault();
}

function onDragMove(e) {
    if (!isDragging) return;
    const panel = document.getElementById('chat-panel');
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;

    // 计算新位置，限制在视口内
    const newLeft = Math.max(0, Math.min(window.innerWidth - panel.offsetWidth, panelStartLeft + dx));
    const newTop = Math.max(0, Math.min(window.innerHeight - panel.offsetHeight, panelStartTop + dy));

    panel.style.left = newLeft + 'px';
    panel.style.top = newTop + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
}

function onDragEnd() {
    if (!isDragging) return;
    isDragging = false;
    const panel = document.getElementById('chat-panel');
    panel.style.cursor = '';
}

// ═══════════════ 放大/还原 ═══════════════

function toggleChatMaximize() {
    const panel = document.getElementById('chat-panel');
    isChatMaximized = !isChatMaximized;

    if (isChatMaximized) {
        // 记录当前尺寸位置，用于还原
        panel.dataset.prevLeft = panel.style.left || '';
        panel.dataset.prevTop = panel.style.top || '';
        panel.dataset.prevRight = panel.style.right || '24px';
        panel.dataset.prevBottom = panel.style.bottom || '24px';
        panel.dataset.prevWidth = panel.style.width || '400px';
        panel.dataset.prevHeight = panel.style.height || '560px';

        // 放大到几乎全屏
        panel.style.left = '16px';
        panel.style.top = '16px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
        panel.style.width = 'calc(100vw - 32px)';
        panel.style.height = 'calc(100vh - 32px)';
        panel.style.transition = 'all 0.3s ease';
        document.getElementById('chat-maximize').textContent = '🗗';
    } else {
        // 还原
        panel.style.left = panel.dataset.prevLeft || '';
        panel.style.top = panel.dataset.prevTop || '';
        panel.style.right = panel.dataset.prevRight || '24px';
        panel.style.bottom = panel.dataset.prevBottom || '24px';
        panel.style.width = panel.dataset.prevWidth || '400px';
        panel.style.height = panel.dataset.prevHeight || '560px';
        panel.style.transition = 'all 0.3s ease';
        document.getElementById('chat-maximize').textContent = '🗖';
    }

    // 移除过渡动画（拖拽时不需要）
    setTimeout(() => { panel.style.transition = ''; }, 350);

    // 滚动到最新消息
    const container = document.getElementById('chat-messages');
    container.scrollTop = container.scrollHeight;
}

// ═══════════════ 打开/关闭 ═══════════════

function openChatPanel() {
    const panel = document.getElementById('chat-panel');
    // 重置为默认位置和大小
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '24px';
    panel.style.bottom = '24px';
    panel.style.width = '400px';
    panel.style.height = '560px';
    isChatMaximized = false;
    document.getElementById('chat-maximize').textContent = '🗖';

    panel.classList.remove('hidden');
    document.getElementById('chat-toggle').classList.add('hidden');
    document.getElementById('chat-input').focus();
}

function closeChatPanel() {
    document.getElementById('chat-panel').classList.add('hidden');
    document.getElementById('chat-toggle').classList.remove('hidden');
}

// ═══════════════ 消息 ═══════════════

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text || isChatLoading) return;

    input.value = '';

    appendMessage('user', text);
    chatMessages.push({ role: 'user', content: text });

    isChatLoading = true;
    const loadingMsg = appendMessage('assistant', '思考中...', true);

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: chatMessages }),
        });
        const data = await response.json();

        loadingMsg.remove();
        appendMessage('assistant', data.content);
        chatMessages.push({ role: 'assistant', content: data.content });

        if (chatMessages.length > 40) {
            chatMessages = chatMessages.slice(-40);
        }
    } catch (e) {
        loadingMsg.remove();
        appendMessage('assistant', '网络错误，请确认后端服务正在运行。');
    } finally {
        isChatLoading = false;
        document.getElementById('chat-input').focus();
    }
}

function appendMessage(role, content, isTemporary = false) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;
    if (isTemporary) {
        div.classList.add('loading');
    }

    const avatar = role === 'user' ? '👤' : '🤖';

    let htmlContent;
    if (role === 'assistant' && !isTemporary) {
        // 保护 LaTeX 公式，防止 marked 误处理 _ * 等字符
        // 支持四种分隔符：$$...$$  \[...\]  (display)   $...$  \(...\)  (inline)
        const mathBlocks = [];

        const protectedContent = content
            // 1. display math: $$...$$ 和 \[...\]
            .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => {
                mathBlocks.push({ display: true, math: m.trim() });
                return `@@MATH${mathBlocks.length - 1}@@`;
            })
            .replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => {
                mathBlocks.push({ display: true, math: m.trim() });
                return `@@MATH${mathBlocks.length - 1}@@`;
            })
            // 2. inline math: $...$ 和 \(...\)
            .replace(/\$([^\$]+?)\$/g, (_, m) => {
                mathBlocks.push({ display: false, math: m.trim() });
                return `@@MATH${mathBlocks.length - 1}@@`;
            })
            .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => {
                mathBlocks.push({ display: false, math: m.trim() });
                return `@@MATH${mathBlocks.length - 1}@@`;
            });

        htmlContent = marked.parse(protectedContent);

        // 还原占位符为 KaTeX 识别的 $ / $$ 格式
        htmlContent = htmlContent.replace(/@@MATH(\d+)@@/g, (_, i) => {
            const idx = parseInt(i);
            const block = mathBlocks[idx];
            return block.display
                ? `$$${block.math}$$`
                : `$${block.math}$`;
        });
    } else {
        htmlContent = content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');
    }

    div.innerHTML = `
        <span class="chat-avatar">${avatar}</span>
        <div class="chat-bubble">${htmlContent}</div>
    `;
    container.appendChild(div);

    // AI 消息：渲染数学公式
    if (role === 'assistant' && !isTemporary) {
        const bubble = div.querySelector('.chat-bubble');
        renderMathInElement(bubble, {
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

    container.scrollTop = container.scrollHeight;

    return div;
}