/** 支持作者 / 打赏 */

function initDonate() {
    const btn = document.getElementById('btn-donate');
    const modal = document.getElementById('donate-modal');
    const close = document.getElementById('donate-close');

    btn.addEventListener('click', () => modal.classList.remove('hidden'));
    close.addEventListener('click', () => modal.classList.add('hidden'));
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });
}
