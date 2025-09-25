// 电商助手内容脚本 - 修复变量作用域问题
console.log('[电商助手] 内容脚本已注入');

// 首先确定平台类型
const currentUrl = window.location.href; // 获取当前网页的URL
let platformType = null; // 'tb'表示淘宝/天猫, 'jd'表示京东。声明变量，初始值为null（空值）let声明的变量具有块级作用域

if (currentUrl.includes('taobao.com') || currentUrl.includes('tmall.com')) { // includes()字符串方法，检查是否包含特定文本
    platformType = 'tb';
} else if (currentUrl.includes('jd.com')) {
    platformType = 'jd';
}

console.log(`[电商助手] 当前平台类型: ${platformType || '未知'}`); // 模板字符串使用反引号`和${}语法，可以嵌入变量

// 平台特定的提取策略
const platformStrategies = {
    // 京东策略
    jd: {
        title: ['.sku-name', '.product-title', 'h1'],
        price: [
            '.price .num',
            '.p-price .price',
            '.J-price',
            '.p-price span',
            '.price-num',
            () => {
                const priceElements = document.querySelectorAll('[class*="price"]');
                for (const el of priceElements) {
                    const text = el.innerText.trim();
                    if (text.includes('¥') && /\d/.test(text) && !text.includes('到手价')) {
                        return text;
                    }
                }
                return null;
            }
        ],
        category: ['.crumb a', '.breadcrumb a', '#crumb-wrap a'],
        image: ['.spec-items img', '#spec-img', '.main-img img']
    },

    // 淘宝/天猫策略 - 增强版
    // 淘宝/天猫策略 - 标题提取增强版
    tb: {
        title: [
            // 标准选择器
            '.tb-main-title',
            '.detail-title',
            '.title',
            '.ItemHeader--title--',

            // 淘宝新版选择器
            '[data-h*="title"]',
            '[class*="header--title"]',
            '.Header--title--',

            // 天猫选择器
            '.product-title',
            '.ProductHeader--title--',

            // 动态渲染页面的选择器
            '[data-reactid*="title"]',
            '[data-spm*="title"]',

            // 备用函数选择器 - 增强版
            () => {
                console.log('[电商助手] 开始深度搜索淘宝商品标题');

                // 1. 首先尝试meta标签
                const metaTitle = document.querySelector('meta[property="og:title"]')?.content ||
                    document.querySelector('meta[name="keywords"]')?.content;
                if (metaTitle && metaTitle.length > 10 && !metaTitle.includes('淘宝网')) {
                    console.log('[电商助手] 从meta标签获取标题:', metaTitle);
                    return metaTitle;
                }

                // 2. 尝试所有H1-H3标签
                const headingTags = ['h1', 'h2', 'h3'];
                for (const tag of headingTags) {
                    const headings = document.querySelectorAll(tag);
                    for (const heading of headings) {
                        const text = heading.textContent?.trim();
                        if (text && text.length > 15 && text.length < 100) {
                            console.log('[电商助手] 从标题标签获取:', text);
                            return text;
                        }
                    }
                }

                // 3. 尝试具有特定class或属性的元素
                const potentialSelectors = [
                    '[class*="title"]',
                    '[class*="name"]',
                    '[class*="item"]',
                    '[class*="product"]',
                    '[data-*="title"]',
                    '[data-*="name"]'
                ];

                for (const selector of potentialSelectors) {
                    try {
                        const elements = document.querySelectorAll(selector);
                        for (const el of elements) {
                            const text = el.textContent?.trim();
                            if (text && text.length > 20 && text.length < 120) {
                                // 过滤掉导航菜单等非商品标题
                                if (!text.includes('首页') &&
                                    !text.includes('分类') &&
                                    !text.includes('购物车') &&
                                    /\p{Unified_Ideograph}/u.test(text)) { // 包含中文
                                    console.log('[电商助手] 从选择器获取标题:', selector, text);
                                    return text;
                                }
                            }
                        }
                    } catch (e) {
                        // 忽略选择器错误
                    }
                }

                // 4. 最后尝试页面中文本最长的元素（可能是商品标题）
                const allElements = document.querySelectorAll('*');
                let longestText = '';

                for (const el of allElements) {
                    const text = el.textContent?.trim();
                    if (text && text.length > longestText.length && text.length < 150) {
                        // 过滤条件：包含中文，不是导航文本
                        if (/\p{Unified_Ideograph}/u.test(text) &&
                            !text.includes('首页') &&
                            !text.includes('登录') &&
                            !text.includes('注册')) {
                            longestText = text;
                        }
                    }
                }

                if (longestText.length > 20) {
                    console.log('[电商助手] 找到最长文本作为标题:', longestText);
                    return longestText;
                }

                console.log('[电商助手] 深度搜索未找到合适标题');
                return null;
            }
        ],
        price: [
            '.tm-price',
            '.tm-price-panel',
            '.price',
            '.tb-rmb-num',
            '.ItemHeader--price--', // 淘宝新品台选择器
            '[class*="price"]',
            '[class*="Price"]',
            // 深度价格搜索函数
            () => {
                // 查找包含"¥"的元素
                const yuanElements = document.querySelectorAll('*');
                for (const el of yuanElements) {
                    const text = el.textContent || '';
                    if ((text.includes('¥') || text.includes('￥')) && /\d/.test(text)) {
                        // 提取价格数字部分
                        const priceMatch = text.match(/(¥|￥)\s*(\d+(\.\d{1,2})?)/);
                        if (priceMatch) return priceMatch[0];
                    }
                }
                return null;
            }
        ],
        category: [
            '.bc-crumb-item a',
            '.breadcrumb a',
            '.crumb a',
            '.tb-crumb a',
            '.ItemHeader--category--', // 淘宝新品台选择器
            // 增强的分类提取函数
            () => {
                // 多种方式尝试获取分类
                const selectors = [
                    '[class*="crumb"] a',
                    '[class*="bread"] a',
                    '.category-path a',
                    '.item-category a'
                ];

                for (const selector of selectors) {
                    const elements = document.querySelectorAll(selector);
                    if (elements.length > 0) {
                        const categories = Array.from(elements)
                            .map(el => el.textContent?.trim())
                            .filter(text => text &&
                                !text.includes('首页') &&
                                !text.includes('所有分类') &&
                                text.length < 20);

                        if (categories.length > 0) {
                            return categories.join(' > ');
                        }
                    }
                }
                return null;
            }
        ],
        image: [
            '.tb-pic img',
            '.J_ImgBooth',
            '.main-img img',
            '[class*="image"] img',
            '[class*="pic"] img',
            'meta[property="og:image"]' // 从meta标签获取图片
        ]
    }
};

// 增强的智能元素提取函数
function smartElementExtract(selectors, fieldName) {
    for (const selector of selectors) {
        try {
            let result = null;

            if (typeof selector === 'function') {
                result = selector();
            } else {
                const element = document.querySelector(selector);
                // 处理meta标签的特殊情况
                if (selector.includes('meta[') && element) {
                    result = element.getAttribute('content');
                } else if (element) {
                    result = element.textContent || element.innerText;
                }

                if (result) result = result.trim();
            }

            if (result) {
                console.log(`[电商助手] ${fieldName} 提取成功:`, result.substring(0, 50) + '...');

                // 字段特定的清理逻辑
                if (fieldName === 'title') {
                    result = result.replace(/\n/g, ' ')
                        .replace(/\s+/g, ' ')
                        .replace(/收藏|分享/g, '')
                        .substring(0, 100)
                        .trim();
                } else if (fieldName === 'price') {
                    // 清理价格文本，只保留数字和¥符号
                    result = result.replace(/\s+/g, '')
                        .replace(/\n/g, '')
                        .replace(/[^\d¥￥.]/g, '');
                }

                return result;
            }
        } catch (error) {
            console.warn(`[电商助手] ${fieldName} 选择器执行失败:`, error);
        }
    }
    return fieldName === 'price' ? '未获取到价格' : '未获取到' + fieldName;
}

// 放宽淘宝验证条件
function validateProductInfo(info, platform) {
    if (!info || !info.title || info.title === '未获取到标题') {
        return false;
    }

    // 基础验证：标题长度和平台域名
    const isTaobaoDomain = info.url.includes('taobao.com') || info.url.includes('tmall.com');
    const hasValidTitle = info.title.length > 5;

    if (platform === 'tb') {
        // 淘宝特定验证（放宽条件）
        const hasProductIndicators = info.url.includes('id=') || // URL中有商品ID
            info.url.includes('item') ||   // URL中有item关键词
            info.title.length > 10;        // 标题有一定长度

        // 对于淘宝，即使没有获取到价格也认为是有效商品
        // 因为价格可能异步加载，或者需要用户登录才能看到
        return isTaobaoDomain && hasValidTitle && hasProductIndicators;
    }

    // 京东保持原有验证逻辑
    if (platform === 'jd') {
        return info.url.includes('item.jd.com') && info.title.length > 5;
    }

    return false;
}

// 增强的提取函数，添加详细日志
function extractProductInfo() {
    if (!platformType) {
        console.log('[电商助手] 非目标平台，跳过提取');
        return null;
    }

    console.log(`[电商助手] 检测到${platformType === 'tb' ? '淘宝/天猫' : '京东'}页面: ${window.location.href}`);

    const strategy = platformStrategies[platformType];

    // 提取各个字段
    const title = smartElementExtract(strategy.title, 'title');
    const price = smartElementExtract(strategy.price, 'price');
    const category = smartElementExtract(strategy.category, 'category');
    const image = smartElementExtract(strategy.image, 'image');

    const productInfo = {
        title: title,
        price: price,
        category: category,
        image: image,
        url: window.location.href,
        platform: platformType === 'tb' ? (window.location.href.includes('tmall.com') ? '天猫' : '淘宝') : '京东',
        timestamp: new Date().toISOString(),
        visit_count: 1,
        is_valid: validateProductInfo({ title, price, url: window.location.href }, platformType)
    };

    console.log('[电商助手] 提取结果验证:', productInfo.is_valid ? '有效' : '无效');

    // 添加详细调试信息
    if (!productInfo.is_valid && platformType === 'tb') {
        console.log('[电商助手] 淘宝页面调试信息:', {
            url: window.location.href,
            titleLength: title?.length || 0,
            hasPrice: !!(price && price !== '未获取到价格'),
            hasCategory: !!(category && category !== '未获取到类别'),
            isTaobaoDomain: window.location.href.includes('taobao.com') ||
                window.location.href.includes('tmall.com'),
            hasIdParam: window.location.href.includes('id=')
        });
    }

    return productInfo;
}

// 初始化函数
function initContentScript() {
    if (!platformType) {
        console.log('[电商助手] 非目标平台，跳过初始化');
        return;
    }

    const delay = platformType === 'tb' ? 4000 : 3000;

    setTimeout(() => {
        try {
            const productInfo = extractProductInfo();

            if (productInfo && productInfo.is_valid) {
                console.log('[电商助手] 成功提取商品信息');

                chrome.runtime.sendMessage({
                    type: 'PRODUCT_VISITED',
                    data: productInfo
                }).then(response => {
                    console.log('[电商助手] 数据发送成功');
                }).catch(error => {
                    console.log('[电商助手] 发送消息失败:', error);
                });
            } else {
                console.log('[电商助手] 未检测到有效商品页面');
            }
        } catch (error) {
            console.error('[电商助手] 初始化失败:', error);
        }
    }, delay);
}

// 平台特定的初始化逻辑
if (platformType === 'tb') {
    console.log('[电商助手] 启动淘宝专用监听器');

    let retryCount = 0;
    const maxRetries = 5;

    const retryInterval = setInterval(() => {
        if (retryCount >= maxRetries) {
            clearInterval(retryInterval);
            console.log('[电商助手] 达到最大重试次数，停止尝试');
            return;
        }

        retryCount++;
        console.log(`[电商助手] 淘宝第${retryCount}次尝试提取`);

        const productInfo = extractProductInfo();

        if (productInfo && productInfo.is_valid) {
            clearInterval(retryInterval);
            console.log('[电商助手] 淘宝商品信息提取成功');

            chrome.runtime.sendMessage({
                type: 'PRODUCT_VISITED',
                data: productInfo
            });
        }
    }, 1500);
}

// 通用初始化（只在目标平台执行）
if (platformType) {
    initContentScript();
}

// SPA页面变化监听
let lastUrl = location.href;
new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        console.log('[电商助手] 检测到页面变化，重新检测平台类型');

        // 重新检测平台类型
        if (currentUrl.includes('taobao.com') || currentUrl.includes('tmall.com')) {
            platformType = 'tb';
        } else if (currentUrl.includes('jd.com')) {
            platformType = 'jd';
        } else {
            platformType = null;
        }

        if (platformType) {
            console.log(`[电商助手] 页面变化后平台类型: ${platformType}`);
            initContentScript();
        }
    }
}).observe(document, { subtree: true, childList: true });