# 首页一言

首页底部显示随机短句。点击句子旁的刷新按钮即可换一句，不必重新加载首页。点击句子可查看全文、作者和作品（如有），并切换来源。浏览器会记住选择。

- **[一言 · Hitokoto](https://developer.hitokoto.cn/sentence/)**（默认）：文学、动漫、影视等多种短句。
- **[今日诗词](https://www.jinrishici.com/)**：古诗文名句。

刷新失败时保留原句。首次加载或切换来源失败时，仍可点击刷新重试，或点击提示文字切换来源。随机结果可能重复。

## 获取一言

`GET /api/saying` 无需登录。可选查询参数 `source` 为 `hitokoto` 或 `jinrishici`，例如 `GET /api/saying?source=jinrishici`。

```json
{
  "success": true,
  "data": {
    "text": "莫等闲，白了少年头，空悲切！",
    "author": "岳飞",
    "work": "满江红·写怀",
    "source": "jinrishici"
  }
}
```

作者未知时 `author` 可为 `null`。不支持的来源返回 HTTP 400，来源不可用或未返回有效短句时返回 HTTP 502。
