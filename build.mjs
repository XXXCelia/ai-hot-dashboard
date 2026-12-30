import fs from "node:fs";
import path from "node:path";
import Parser from "rss-parser";

const OUT_DIR = "docs";
const GEMINI_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_BASE = (process.env.GEMINI_BASE_URL || "https://gcli.ggchan.dev").replace(/\/+$/, "");
const GEMINI_MODEL = process.env.GEMINI_MODEL || "pg-gemini-3.1-flash-lite";
const TRANSLATIONS_FILE = "translations.json";
const DIGEST_FILE = path.join(OUT_DIR, "digest.json");
const parser = new Parser({
  timeout: 20000,
  headers: {
    "User-Agent": "Mozilla/5.0 (compatible; ai-hot-dashboard/1.0; +https://github.com/)",
    "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
  }
});

const feeds = [
  { id: "openai", name: "OpenAI News", url: "https://openai.com/news/rss.xml", category: "AI 官方", site: "https://openai.com/news/" },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", category: "AI 官方", site: "https://deepmind.google/blog/" },
  { id: "googleai", name: "Google AI Blog", url: "https://blog.google/innovation-and-ai/technology/ai/rss/", category: "AI 官方", site: "https://blog.google/technology/ai/" },
  { id: "msr", name: "Microsoft Research", url: "https://www.microsoft.com/en-us/research/feed/", category: "AI 官方", site: "https://www.microsoft.com/en-us/research/blog/" },
  { id: "nvidia", name: "NVIDIA Blog", url: "https://blogs.nvidia.com/feed/", category: "AI 官方", site: "https://blogs.nvidia.com/" },
  { id: "hf", name: "Hugging Face Blog", url: "https://huggingface.co/blog/feed.xml", category: "AI 官方", site: "https://huggingface.co/blog" },
  { id: "verge", name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", category: "AI 媒体", site: "https://www.theverge.com/ai-artificial-intelligence" },
  { id: "techcrunch", name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", category: "AI 媒体", site: "https://techcrunch.com/category/artificial-intelligence/" },
  { id: "mittr", name: "MIT Technology Review AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed", category: "AI 媒体", site: "https://www.technologyreview.com/topic/artificial-intelligence/" },
  { id: "wired", name: "Wired AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", category: "AI 媒体", site: "https://www.wired.com/tag/ai/" },
  { id: "ieee", name: "IEEE Spectrum AI", url: "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", category: "AI 媒体", site: "https://spectrum.ieee.org/topic/artificial-intelligence/" },
  { id: "techmeme", name: "Techmeme", url: "https://www.techmeme.com/feed.xml", category: "AI 媒体", site: "https://www.techmeme.com/" },
  { id: "importai", name: "Import AI", url: "https://importai.substack.com/feed", category: "周报/研究", site: "https://importai.substack.com/" },
  { id: "lastweek", name: "Last Week in AI", url: "https://lastweekin.ai/feed", category: "周报/研究", site: "https://lastweekin.ai/" },
  { id: "latent", name: "Latent Space AI News", url: "https://latent.space/feeds/news.xml", category: "周报/研究", site: "https://www.latent.space/" },
  { id: "arxiv-ai", name: "arXiv cs.AI", url: "https://rss.arxiv.org/rss/cs.AI", category: "周报/研究", site: "https://arxiv.org/list/cs.AI/recent", maxItems: 8 },
  { id: "arxiv-cl", name: "arXiv cs.CL", url: "https://rss.arxiv.org/rss/cs.CL", category: "周报/研究", site: "https://arxiv.org/list/cs.CL/recent", maxItems: 8 },
  { id: "arxiv-lg", name: "arXiv cs.LG", url: "https://rss.arxiv.org/rss/cs.LG", category: "周报/研究", site: "https://arxiv.org/list/cs.LG/recent", maxItems: 8 },
  { id: "qbit", name: "量子位", url: "https://www.qbitai.com/feed", category: "中文", site: "https://www.qbitai.com/" },
  { id: "xhs-hot", name: "小红书热搜", url: "https://lcq602.github.io/hot-search-crawler/xiaohongshu.xml", category: "热榜", site: "https://www.xiaohongshu.com/", maxItems: 20 },
  { id: "douyin-hot", name: "抖音热搜", url: "https://lcq602.github.io/hot-search-crawler/douyin.xml", category: "热榜", site: "https://www.douyin.com/", maxItems: 20 },
  { id: "all-hot", name: "全平台热搜", url: "https://lcq602.github.io/hot-search-crawler/rss.xml", category: "热榜", site: "https://github.com/lcq602/hot-search-crawler", maxItems: 20 }
];

function decodeEntities(s = "") {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function cleanText(s = "") {
  return decodeEntities(String(s)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function isoDate(item) {
  const raw = item.isoDate || item.pubDate || item.date || item.updated || "";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function gemini(prompt, temperature = 0.2) {
  if (!GEMINI_KEY) return null;
  const url = `${GEMINI_BASE}/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", temperature }
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const text = (json.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
      return text;
    } catch (err) {
      if (attempt === 3) {
        console.log(`GEMINI FAIL ${err.message}`);
        return null;
      }
      await sleep(1000 * attempt);
    }
  }
  return null;
}

function parseJsonArray(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  try {
    const arr = JSON.parse(cleaned.slice(start, end + 1));
    return Array.isArray(arr) ? arr : null;
  } catch {
    return null;
  }
}

function parseJsonObject(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const obj = JSON.parse(cleaned.slice(start, end + 1));
    return obj && typeof obj === "object" ? obj : null;
  } catch {
    return null;
  }
}

function isEnglishTitle(title) {
  const cjk = (title.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk === 0 && /[A-Za-z]/.test(title);
}

async function translateTitles(items, cache) {
  if (!GEMINI_KEY) return cache;
  const missing = [...new Set(items.map((i) => i.title).filter((t) => isEnglishTitle(t) && !cache[t]))];
  console.log(`Translations: cached=${Object.keys(cache).length} missing=${missing.length}`);
  const BATCH = 25;
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    const prompt = "Translate the following English AI news headlines into concise Simplified Chinese. Keep company names, product names, and technical terms recognizable. Return only a JSON array of strings in the same order, no markdown, no extra text.\n" + JSON.stringify(batch);
    const text = await gemini(prompt);
    const arr = parseJsonArray(text);
    if (!arr || arr.length !== batch.length) {
      console.log(`Translation batch failed at ${i} (got ${arr ? arr.length : 0}/${batch.length})`);
      continue;
    }
    batch.forEach((title, idx) => { if (typeof arr[idx] === "string" && arr[idx].trim()) cache[title] = arr[idx].trim(); });
    console.log(`Translated ${Math.min(i + BATCH, missing.length)}/${missing.length}`);
    await sleep(300);
  }
  return cache;
}

function todayShanghai() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(new Date());
}

async function buildDigest(items, translations) {
  const today = todayShanghai();
  try {
    const existing = JSON.parse(fs.readFileSync(DIGEST_FILE, "utf8"));
    if (existing.date === today && existing.summary) {
      console.log("Digest: using cached", today);
      return existing;
    }
  } catch {}
  if (!GEMINI_KEY) return null;
  const candidates = items
    .filter((i) => i.category !== "热榜" && i.category !== "周报/研究")
    .slice(0, 35)
    .map((i) => `- [${i.source}] ${translations[i.title] || i.title}`);
  const prompt = `你是 AI 新闻编辑。以下是最近抓取的 AI 新闻标题（含来源）。请只基于这些标题，用简体中文写一份简洁的今日摘要，不要编造标题中没有的细节。返回 JSON 对象：{"summary":"一句话总览","points":["5到8条要点，每条不超过60字"],"hot":["如有热榜话题，列2到3条；没有就空数组"]}。\n\n${candidates.join("\n")}`;
  const text = await gemini(prompt, 0.3);
  const obj = parseJsonObject(text);
  if (!obj || !obj.summary) {
    console.log("Digest: generation failed");
    return null;
  }
  const digest = {
    date: today,
    generatedAt: new Date().toISOString(),
    summary: String(obj.summary),
    points: Array.isArray(obj.points) ? obj.points.map(String).slice(0, 8) : [],
    hot: Array.isArray(obj.hot) ? obj.hot.map(String).slice(0, 3) : []
  };
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(DIGEST_FILE, JSON.stringify(digest, null, 2));
  console.log("Digest: generated", today);
  return digest;
}

async function fetchFeed(feed) {
  const started = Date.now();
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(feed.url, {
        redirect: "follow",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36",
          "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
        },
        signal: AbortSignal.timeout(30000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const parsed = await parser.parseString(xml);
      const items = (parsed.items || []).slice(0, feed.maxItems || 15).map((item) => ({
        title: cleanText(item.title || item["dc:title"] || "(无标题)"),
        link: item.link || item.guid || "",
        date: isoDate(item),
        source: feed.name,
        category: feed.category,
        feedId: feed.id
      })).filter((item) => item.title && item.link);
      console.log(`OK   ${feed.name.padEnd(26)} ${items.length} items (${Date.now() - started}ms)`);
      return { ok: true, items, status: { id: feed.id, name: feed.name, category: feed.category, ok: true, count: items.length } };
    } catch (err) {
      lastError = err;
      if (attempt < 3) await sleep(1200 * attempt);
    }
  }
  console.log(`FAIL ${feed.name.padEnd(26)} ${lastError.message}`);
  return { ok: false, items: [], status: { id: feed.id, name: feed.name, category: feed.category, ok: false, count: 0, error: lastError.message } };
}

function xmlEscape(s = "") {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildRss(items, title, description, siteUrl, selfFile) {
  const now = new Date().toUTCString();
  const body = items.slice(0, 120).map((item) => {
    const date = new Date(item.date).toUTCString();
    return `    <item>
      <title>${xmlEscape(item.title)}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>
      <pubDate>${date}</pubDate>
      <category>${xmlEscape(item.source)}</category>
      <description>${xmlEscape(item.category + " · " + item.source + (item.original && item.original !== item.title ? " · 原文: " + item.original : ""))}</description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(title)}</title>
    <link>${xmlEscape(siteUrl)}</link>
    <description>${xmlEscape(description)}</description>
    <language>zh-cn</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${xmlEscape(siteUrl + selfFile)}" rel="self" type="application/rss+xml"/>
${body}
  </channel>
</rss>
`;
}

const results = await Promise.all(feeds.map(fetchFeed));
const statuses = results.map((r) => r.status);
const allItems = results.flatMap((r) => r.items);

const seen = new Set();
const items = allItems
  .filter((item) => {
    const key = item.link || item.title;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  })
  .sort((a, b) => new Date(b.date) - new Date(a.date));

let translations = {};
try { translations = JSON.parse(fs.readFileSync(TRANSLATIONS_FILE, "utf8")); } catch {}
translations = await translateTitles(items, translations);
fs.writeFileSync(TRANSLATIONS_FILE, JSON.stringify(translations, null, 2));
items.forEach((item) => { item.titleZh = translations[item.title] || ""; });

const digest = await buildDigest(items, translations);
const generatedAt = new Date().toISOString();
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, "data.json"), JSON.stringify({ generatedAt, statuses, digest, items }, null, 2));

const siteUrl = "https://XXXCelia.github.io/ai-hot-dashboard/";
const aiItems = items.filter((item) => item.category !== "热榜");
const hotItems = items.filter((item) => item.category === "热榜");
const zhItems = items.map((item) => ({ ...item, original: item.title, title: item.titleZh || item.title }));
fs.writeFileSync(path.join(OUT_DIR, "feed-all.xml"), buildRss(items, "AI + 热榜 聚合", "AI 新闻、周报与小红书/抖音热榜", siteUrl, "feed-all.xml"));
fs.writeFileSync(path.join(OUT_DIR, "feed-ai.xml"), buildRss(aiItems, "AI 新闻与周报", "AI 官方、媒体、研究与中文资讯", siteUrl, "feed-ai.xml"));
fs.writeFileSync(path.join(OUT_DIR, "feed-hot.xml"), buildRss(hotItems, "小红书 / 抖音热榜", "小红书、抖音及全平台热搜", siteUrl, "feed-hot.xml"));
fs.writeFileSync(path.join(OUT_DIR, "feed-zh.xml"), buildRss(zhItems, "AI + 热榜 中文标题", "AI 新闻、周报与热榜的中文标题聚合", siteUrl, "feed-zh.xml"));

fs.copyFileSync("src/index.html", path.join(OUT_DIR, "index.html"));
console.log(`\nDONE items=${items.length} feeds=${feeds.length} ok=${statuses.filter(s => s.ok).length} failed=${statuses.filter(s => !s.ok).length}`);
