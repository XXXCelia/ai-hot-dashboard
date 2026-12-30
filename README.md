# AI + 热榜 · 每日聚合

在线地址：<https://xxxcelia.github.io/ai-hot-dashboard/>

订阅地址：

- 全部：<https://xxxcelia.github.io/ai-hot-dashboard/feed-all.xml>
- AI 新闻与周报：<https://xxxcelia.github.io/ai-hot-dashboard/feed-ai.xml>
- 小红书 / 抖音热榜：<https://xxxcelia.github.io/ai-hot-dashboard/feed-hot.xml>

公开 RSS 聚合站，自动生成：

- `docs/index.html`：网页
- `docs/data.json`：聚合数据
- `docs/feed-all.xml`：全部订阅
- `docs/feed-ai.xml`：AI 新闻与周报
- `docs/feed-hot.xml`：小红书 / 抖音热榜

## 本地构建

```bash
npm ci
npm run build
```

GitHub Actions 每小时更新一次 `docs/`，GitHub Pages 从 `main /docs` 发布。
