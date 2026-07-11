// ===== 景区导览机器人 - 配置模板 =====
// 将此文件复制为 config.js 并填入你的 API Key
// config.js 已加入 .gitignore，不会被提交

var APP_CONFIG = {
  deepseek: {
    // DeepSeek API Key: https://platform.deepseek.com/api_keys
    apiKey: '',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    timeout: 15000
  },
  tts: {
    // 火山引擎 TTS: https://console.volcengine.com/speech
    // 控制台 → 语音技术 → 语音合成 → 应用管理 → 创建应用
    provider: 'volcano',
    appId: '',       // 火山引擎应用 APP ID
    token: '',       // 火山引擎应用 Token
    cluster: '',     // 火山引擎 Cluster (如: volcano_tts)
    voiceType: 'BV001_streaming',
    baseUrl: 'https://openspeech.bytedance.com/api/v1/tts'
  },
  voice: {
    sttLang: 'zh-CN',
    autoRestart: true,
    silenceTimeout: 8000
  }
};
