// 存储浏览历史
async function saveToHistory(productData) {  // async关键字声明该函数为异步函数，允许在函数内部使用await关键字暂停执行，等待异步操作（如Chrome存储API）完成后再继续
    try {
        // 获取现有数据
        const result = await chrome.storage.local.get({ browseHistory: [] }); // chrome.storage.local.get()是chrome扩展提供的本地存储读取API，特点是异步执行（不会阻塞代码），存储容器比普通localStorage更大（约5MB），且可跨扩展内的不同脚本访问
        let history = result.browseHistory; 

        // 检查是否已经存在相同URL的商品
        const existingIndex = history.findIndex(item => item.url === productData.url);

        if (existingIndex !== -1) {
            // 如果存在，增加访问次数
            history[existingIndex].visit_count += 1;
            history[existingIndex].last_visited = new Date().toISOString();
            console.log('[电商助手] 更新已有商品访问次数');
        } else {
            // 如果不存在，添加新记录
            history.push(productData);
            console.log('[电商助手] 添加新商品到历史记录');
        }

        // 保存回存储
        await chrome.storage.local.set({ browseHistory: history });
        console.log('[电商助手] 数据保存成功');

    } catch (error) {
        console.error('[电商助手] 存储数据时出错:', error);
    }
}

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'PRODUCT_VISITED') {
        saveToHistory(request.data);
        sendResponse({ status: 'success' }); // 发送响应
    }
    return true; // 保持消息通道开放，以便异步发送响应
});

// 提供获取数据的函数（为后续API做准备）
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'GET_HISTORY') {
        chrome.storage.local.get({ browseHistory: [] }).then(result => {
            sendResponse(result.browseHistory);
        });
        return true; // 保持消息通道开放
    }
});