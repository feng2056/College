document.addEventListener('DOMContentLoaded', async function () {
    const totalCountEl = document.getElementById('total-count');
    const lastActiveEl = document.getElementById('last-active');
    const viewHistoryBtn = document.getElementById('view-history');
    const exportDataBtn = document.getElementById('export-data');
    const clearDataBtn = document.getElementById('clear-data');
    const historyList = document.getElementById('history-list');

    // 加载统计数据
    async function loadStats() {
        try {
            const result = await chrome.storage.local.get({ browseHistory: [] });
            const history = result.browseHistory;

            totalCountEl.textContent = history.length;

            if (history.length > 0) {
                const latest = history.reduce((latest, item) =>
                    new Date(item.timestamp) > new Date(latest.timestamp) ? item : latest
                );
                lastActiveEl.textContent = new Date(latest.timestamp).toLocaleString();
            }
        } catch (error) {
            console.error('加载统计信息时出错:', error);
        }
    }

    // 查看历史记录
    viewHistoryBtn.addEventListener('click', async function () {
        const result = await chrome.storage.local.get({ browseHistory: [] });
        const history = result.browseHistory;

        if (history.length === 0) {
            historyList.innerHTML = '<p>暂无浏览记录</p>';
        } else {
            historyList.innerHTML = history.slice(-5).reverse().map(item => `
                <div class="history-item">
                    <strong>${item.title}</strong><br>
                    <span>${item.platform} • ${item.price} • ${new Date(item.timestamp).toLocaleDateString()}</span>
                </div>
            `).join('');
        }
        historyList.style.display = 'block';
    });

    // 导出数据
    exportDataBtn.addEventListener('click', async function () {
        const result = await chrome.storage.local.get({ browseHistory: [] });
        const dataStr = JSON.stringify(result.browseHistory, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `shopping-history-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        alert('数据已导出！');
    });

    // 清除数据
    clearDataBtn.addEventListener('click', function () {
        if (confirm('确定要清除所有数据吗？此操作不可恢复。')) {
            chrome.storage.local.set({ browseHistory: [] }, function () {
                alert('数据已清除！');
                loadStats();
                historyList.style.display = 'none';
            });
        }
    });

    // 初始化
    await loadStats();
});