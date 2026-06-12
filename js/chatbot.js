var knowledgeBase = typeof areaKnowledgeBase !== 'undefined' ? areaKnowledgeBase : (function() { var kb = {
    overview: {
        keywords: ['介绍', '概况', '是什么', '有多大', '介绍', '概述', '简介', '是什么'],
        response: '🌊 **欢迎来到智慧导览系统！**\n\n我是你的专属景区导览助手，可以帮你：\n\n📍 **查看景点**：点击导航栏"景点列表"或在聊天中询问\n🗺️ **地图导航**：点击景点标记使用真实路径导航\n🛤️ **路线规划**：点击"推荐路线"自定义游览线路\n🎫 **景区信息**：问我门票、交通、美食等问题\n\n💡 试试问我这些问题：\n• 有什么好玩的景点？\n• 推荐一条游览路线\n• 怎么到达这个景区？'
    },

    tickets: {
        keywords: ['门票', '价格', '多少钱', '收费', '免费', '票价', '费用', '花费'],
        response: '🎫 **景区门票信息**\n\n各个景区门票价格不同，大景区通常包含多个小景点。\n\n💡 建议：\n• 查看地图上的景点标记获取详情\n• 部分景区对老人/学生有优惠\n• 淡季出行可能享受折扣\n• 可在景区官网或小程序提前购票'
    },

    transport: {
        keywords: ['怎么去', '交通', '地铁', '公交', '自驾', '停车场', '到达', '坐车'],
        response: '🚇 **交通出行建议**\n\n🚊 **公共交通**：可查询当地地铁/公交线路，使用高德或百度地图获取实时路线。\n\n🚗 **自驾出行**：景区通常配有停车场，节假日车位紧张建议早到。\n\n🚴 **景区内交通**：可选择步行、骑行、观光车等方式游览。\n\n💡 建议使用地图导航功能规划从你的位置到景区的路线。'
    },

    cherry: {
        keywords: ['樱花', '赏樱', '赏花', '花期', '季节', '花卉'],
        response: '🌸 **赏花指南**\n\n不同景区、不同季节有不同的花卉景观。\n\n🌷 建议：\n• 查看景点列表了解各景区的特色花卉\n• 提前查询当年的花期预报\n• 工作日前往可避开人潮\n• 早晚光线最适合拍照'
    },

    spots: {
        keywords: ['景点', '有什么好玩', '推荐', '好玩的地方', '值得去', '必去', '打卡', '景区'],
        response: '📍 **景点推荐**\n\n点击导航栏"景点列表"查看全部景点及详细介绍。\n\n每个景点在地图上都有标记，点击即可：\n• 📍 查看详细介绍和标签\n• 🗺️ 导航到此（真实路径）\n• 🖼️ 查看实景卫星图\n\n你也可以点击"推荐路线"规划专属游览线路！'
    },

    food: {
        keywords: ['美食', '吃', '餐厅', '小吃', '吃饭', '好吃的', '特产', '附近吃'],
        response: '🍜 **美食推荐**\n\n景区周边通常有特色小吃街和餐厅。\n\n💡 建议：\n• 查看当地美食攻略\n• 景区游客中心可获取餐饮地图\n• 尝试当地特色小吃\n• 注意食品安全，选择正规餐厅'
    },

    route: {
        keywords: ['路线', '怎么玩', '行程', '游览', '一日游', '半日游', '推荐路线', '攻略', '游玩'],
        response: '🛤️ **游览路线建议**\n\n点击导航栏"推荐路线"查看预设的经典路线，也可以使用路线规划器自定义行程：\n\n1. 选择起点和终点\n2. 添加途经景点\n3. 选择交通方式（步行/骑行/驾车）\n4. 点击"开始规划路线"获取真实路径和导航步骤\n\n💡 建议：早上早点出发可避开人流高峰。'
    },

    facility: {
        keywords: ['设施', '停车场', '卫生间', 'WC', '厕所', '寄存', '充电', 'WiFi', '服务'],
        response: '🏪 **景区服务设施**\n\n🚻 **卫生间**：各景区入口及主要景点均设有公共卫生间。\n\n🅿️ **停车场**：景区入口处通常配有停车场。\n\n📦 **寄存服务**：游客服务中心可提供行李寄存。\n\n♿ **无障碍设施**：主要景区设有无障碍通道。\n\n💡 建议到达景区后先查看游客中心的导览图和设施分布。'
    },

    history: {
        keywords: ['历史', '故事', '由来', '文化', '传说', '来历'],
        response: '📜 **景区历史文化**\n\n每个景区都有独特的历史故事和文化底蕴。\n\n点击地图上的景点标记可查看详细介绍。也可以使用"推荐路线"中的文化深度游路线，深入了解景区的历史文化。\n\n💡 景区游客中心通常提供免费或付费的语音导览服务。'
    },

    seasonal: {
        keywords: ['什么季节', '什么时候去', '最佳时间', '季节', '天气', '春天', '夏天', '秋天', '冬天'],
        response: '🌤️ **最佳游览时间**\n\n🌸 **春季**（3-5月）：花开时节，景色最美，适合踏青赏花。\n\n☀️ **夏季**（6-8月）：绿树成荫，适合清晨或傍晚游览。\n\n🍂 **秋季**（9-11月）：天高气爽，色彩斑斓，拍照最佳。\n\n❄️ **冬季**（12-2月）：游客较少，适合安静游览。\n\n💡 建议避开法定节假日高峰，选择工作日出行。'
    },

    greenway: {
        keywords: ['绿道', '骑行', '自行车', '跑步', '徒步', '散步', '慢跑'],
        response: '🚴 **骑行徒步指南**\n\n景区内通常设有专门的步道和骑行道。\n\n🚲 **骑行建议**：\n• 使用共享单车或景区租车\n• 注意安全，遵守交通规则\n• 早晨或傍晚骑行最舒适\n\n🏃 **徒步建议**：\n• 穿舒适的鞋子\n• 带足饮用水\n• 根据体力选择合适路线'
    },

    fallback: {
        keywords: [],
        response: '🤔 这个问题很有意思！你可以试着问我这些：\n\n• 📍 有哪些景点？\n• 🎫 门票多少钱？\n• 🚇 怎么到达？\n• 🛤️ 推荐游览路线\n• 🍜 附近有什么美食？\n• 📜 有什么历史故事？\n\n或者直接在地图上点击景点标记使用导航功能！🗺️'
    },

    navigation: {
        keywords: ['导航', '怎么走', '路径', '路线规划', '最短路线', '最快路线', '导航到'],
        response: '🧭 **景点导航指南**\n\n在地图上点击任意景点标记，然后点击弹窗中的 **"导航到此"** 按钮，系统会自动规划路线！\n\n🚶 **步行路线**（默认）：基于真实道路数据，显示逐向转弯指引。\n\n🚴 **骑行路线**：专为景区绿道骑行设计。\n\n🚗 **驾车路线**：适合景区间较长距离移动。\n\n📍 **使用GPS精准定位**：点击地图右下角 📍 按钮启用GPS，系统会从你的实时位置开始导航。\n\n💡 点击路线面板的 ✕ 可清除导航。'
    }
};
return kb; })();

function findBestMatch(message) {
    const msg = message.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const [key, entry] of Object.entries(knowledgeBase)) {
        if (key === 'fallback') continue;
        let score = 0;
        for (const kw of entry.keywords) {
            if (msg.includes(kw)) {
                score += kw.length;
            }
        }
        if (score > bestScore) {
            bestScore = score;
            bestMatch = entry;
        }
    }

    return bestScore > 0 ? bestMatch : knowledgeBase.fallback;
}

function getBotResponse(message) {
    const entry = findBestMatch(message);
    return entry.response;
}

function addMessage(text, type) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `msg ${type}-msg`;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = type === 'bot' ? '🤖' : '👤';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    if (type === 'bot' && text.includes('\n')) {
        const lines = text.split('\n');
        let currentParagraph = '';
        for (const line of lines) {
            if (line.trim() === '') {
                if (currentParagraph) {
                    const p = document.createElement('p');
                    p.innerHTML = formatMessage(currentParagraph);
                    bubble.appendChild(p);
                    currentParagraph = '';
                }
                continue;
            }
            currentParagraph += (currentParagraph ? '\n' : '') + line;
        }
        if (currentParagraph) {
            const p = document.createElement('p');
            p.innerHTML = formatMessage(currentParagraph);
            bubble.appendChild(p);
        }
    } else {
        bubble.textContent = text;
    }

    msgDiv.appendChild(avatar);
    msgDiv.appendChild(bubble);
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;

    return msgDiv;
}

function formatMessage(text) {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>')
        .replace(/• /g, '&nbsp;&nbsp;• ')
        .replace(/\\n/g, '<br>');
}

function addBotMessage(text) {
    addMessage(text, 'bot');
}

function addUserMessage(text) {
    addMessage(text, 'user');
}

function handleSend() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;

    addUserMessage(text);
    input.value = '';

    const typingDiv = document.createElement('div');
    typingDiv.className = 'msg bot-msg';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="msg-avatar">🤖</div>
        <div class="msg-bubble" style="display:flex;gap:4px;padding:0.6rem 1rem;">
            <span class="typing-dot" style="animation:typingBounce 0.6s infinite 0s">●</span>
            <span class="typing-dot" style="animation:typingBounce 0.6s infinite 0.15s">●</span>
            <span class="typing-dot" style="animation:typingBounce 0.6s infinite 0.3s">●</span>
        </div>`;
    document.getElementById('chatMessages').appendChild(typingDiv);
    document.getElementById('chatMessages').scrollTop = document.getElementById('chatMessages').scrollHeight;

    const style = document.createElement('style');
    style.textContent = '@keyframes typingBounce { 0%,100%{opacity:0.3;transform:translateY(0)} 50%{opacity:1;transform:translateY(-4px)} }';
    document.head.appendChild(style);

    setTimeout(() => {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) indicator.remove();
        document.head.removeChild(style);

        const response = getBotResponse(text);
        addBotMessage(response);
    }, 800 + Math.random() * 600);
}

document.addEventListener('DOMContentLoaded', () => {
    const sendBtn = document.getElementById('sendBtn');
    const chatInput = document.getElementById('chatInput');

    sendBtn.addEventListener('click', handleSend);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSend();
    });

    document.querySelectorAll('.quick-questions li').forEach(li => {
        li.addEventListener('click', () => {
            chatInput.value = li.textContent;
            handleSend();
        });
    });

    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const q = chip.getAttribute('data-q');
            chatInput.value = q;
            handleSend();
        });
    });
});

window.addBotMessage = addBotMessage;
window.addUserMessage = addUserMessage;
window.handleSend = handleSend;
