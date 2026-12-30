# AI + 热榜 · 每日聚合

在线地址：<https://xxxcelia.github.io/ai-hot-dashboard/>

订阅地址：

- 全部：<https://xxxcelia.github.io/ai-hot-dashboard/feed-all.xml>
- AI 新闻与周报：<https://xxxcelia.github.io/ai-hot-dashboard/feed-ai.xml>
- 小红书 / 抖音热榜：<https://xxxcelia.github.io/ai-hot-dashboard/feed-hot.xml>
- 中文标题 RSS：<https://xxxcelia.github.io/ai-hot-dashboard/feed-zh.xml>

页面默认展示「精选」，顶部有每日 AI 摘要；英文标题会自动翻译成中文，并保留原文。

公开 RSS 聚合站，自动生成：

- `docs/index.html`：网页
- `docs/data.json`：聚合数据
- `docs/feed-all.xml`：全部订阅
- `docs/feed-ai.xml`：AI 新闻与周报
- `docs/feed-hot.xml`：小红书 / 抖音热榜
- `docs/feed-zh.xml`：中文标题 RSS
- `docs/digest.json`：每日摘要缓存
- `translations.json`：标题翻译缓存

## 本地构建

```bash
npm ci
npm run build
```

GitHub Actions 每小时更新一次 `docs/`，GitHub Pages 从 `main /docs` 发布。
