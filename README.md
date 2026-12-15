# tools

Browser Tools 是一个基于 Cloudflare Workers、静态资源和 D1 的三语工具站。工具目录、指南和 SEO 元数据由 Worker 直接渲染，编辑器和媒体处理在浏览器内运行。

## 通过 GitHub 部署

在 [Cloudflare Workers & Pages](https://dash.cloudflare.com/) 中选择创建应用，连接 GitHub 并导入 `a764506248/tools`。使用 Workers 的 Git 集成。配置见 [Workers Builds 文档](https://developers.cloudflare.com/workers/ci-cd/builds/)。

| 设置 | 值 |
| --- | --- |
| Worker 名称 | `xxf-browser-tools` |
| 生产分支 | `main` |
| 根目录 | 仓库根目录 |
| 构建命令 | `npm run build` |
| 部署命令 | `npx wrangler deploy` |
| Node.js | 24，已提供 `.node-version` |
| D1 绑定 | `DB`，目标 ID 在 `wrangler.jsonc` |

部署账户需要有权访问 `c326f705-a5f8-4279-9ef7-0cae2239c1b8` 对应的 D1 数据库。仓库不需要保存 API 令牌。若项目名已被使用，请同时调整控制台与配置文件中的名称。

首次页面请求会通过绑定执行一批建表和写入语句。只使用 `xxf_pages`、`xxf_keywords` 和 `xxf_metadata` 三张表。仓库内容是数据源，构建时生成版本摘要，版本变化时再次写入同名记录。删除或改名需单独清理旧记录。预览分支请绑定独立测试库，避免影响正式数据。

部署后访问首页、`/zh/`、`/ja/`、`/robots.txt` 和 `/sitemap.xml`。在 D1 控制台执行以下查询可核对数据。

```sql
SELECT locale, kind, COUNT(*) FROM xxf_pages GROUP BY locale, kind;
SELECT COUNT(*) FROM xxf_keywords;
```

## 内容与搜索

- 每个语言版本包括 40 个工具、21 篇指南及首页、工具目录、指南目录、更新、关于共 66 页。英语使用根路径。跨语言链接、canonical、JSON-LD 和 sitemap 自动生成。
- `src/tools.txt` 和 `src/guides.txt` 存放三语内容，字段使用竖线分隔。构建会生成 `generated/keywords.csv`，包含关键词和着陆页映射。只有四个种子词有提供的搜索量和 CPC，其他字段留空。
- 绑定正式域名后，可在 Wrangler 的 `vars` 中设置 `SITE_ORIGIN` 为带协议的主域名。默认使用访问域名。向 Google Search Console 提交正式域名的站点地图，收录由搜索引擎决定。

### 搜索表现复盘

英文首页突出 URL Encoder 和 JSON Formatter。工具目录位于 `/tools/`。英文落地页的标题、专题内容、长尾词及相关推荐配置在 `src/topics.js`。其他语言沿用原有路由。

在 Search Console 中固定同一资源、国家、设备和搜索类型，分别导出本期和上期的查询 CSV，放在已忽略的 `generated/` 目录，执行以下命令。支持单期输入。

```sh
npm run seo:gsc -- generated/current/Queries.csv generated/previous/Queries.csv
```

命令按关键词精确匹配，输出展示、点击、平均排名和预期落地页。未出现的词显示 null。使用查询筛选后的网页报告核对实际落地页。数据只在本地读取。

## 工具页正文

`src/handbook.txt` 按空行分组，首行保存工具标识、关联工具和示例，示例中的 ↵ 代表换行。随后三行依次对应英文、简体中文和日文，每行按竖线分隔，包含简介、三步用法和两组问答。英文扩展示例来自 `src/cases.txt` 与 `src/topics.js`。构建时会检查字段、语言和关联工具，并将三语说明打包到 D1 工具记录的 example 字段。页面请求只取当前工具的正文，服务端直接输出 HTML。

## 本地验证

```sh
npm ci
npm test
npm run dev
```

访问 http://localhost:8787 。本地 D1 与线上隔离。另开终端可以运行 `node scripts/check-browser.mjs`，需要本机有 Chrome。通过 `TEST_VIDEO` 指定测试 MP4 路径，`TEST_HLS` 指定包含 local.m3u8 和 local0.ts 等分片的测试目录，可额外检查封装和播放。用 `npx wrangler deploy --dry-run` 检查部署包。

## 功能边界

输入内容不会保存到 D1。收藏、显示方式和主题保存在浏览器。JWT 阅读仅解析数据，不验证签名。跳转检查采用浏览器 HEAD 请求，仅显示允许跨域访问的最终响应。视频播放直接请求源站。MP4 转 HLS 使用按需加载的 FFmpeg WASM 重新封装，建议使用 H.264/AAC 视频。图片压缩每次处理一张，拼图支持最多 16 张。超大文件的处理能力取决于浏览器内存。

## 使用 claude-seo 复查

启动本地站点后，将 `CLAUDE_SEO_BIN` 指向已配置的 claude-seo 启动器，再运行 `npm run seo:check`。也可以用 `npm run seo:check -- https://your-domain.example` 检查已部署的主域名。脚本检查全部 40 个英文工具页以及首页、工具目录和两篇指南，将静态 HTML、响应头和检查结果保存在 `generated/seo/`。汇总见 `report.md`。页面检查不包含实际搜索排名。
