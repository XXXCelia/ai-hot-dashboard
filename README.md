# AI + 热榜 · 每日聚合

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
