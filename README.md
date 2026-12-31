# binorytools

[binorytools](https://binorytools.com/) 是一个基于 Cloudflare Workers、静态资源和 D1 的三语工具站。工具目录、指南和 SEO 元数据由 Worker 直接渲染，编辑器和媒体处理在浏览器内运行。

英文、中文和日文首页均提供 JSON 格式化、树形编辑、JSONPath 查询、校验和压缩功能。粘贴文本和拖入文件都在本地处理。仅在用户确认从网址导入时，浏览器才会直接请求指定的 HTTPS 地址，目标站点需允许跨域读取。文件和网址导入上限为 5 MB。修复功能需手动确认，仅移除注释和末尾逗号。

## Schema 与视频工具

- [JSON to Zod](https://binorytools.com/tools/json-to-zod/) 从 JSON 样本生成校验规则，页面提供完整记录、错误类型和缺失字段的 safeParse 检查。
- [M3U8 Player](https://binorytools.com/tools/m3u8-player/) 播放公开 HLS 链接，页面提供演示流、分片路径与浏览器跨域问题的排查步骤。

## Agent 读取入口

主站提供 `/llms.txt`、`/zh/llms.txt` 和 `/ja/llms.txt`，按实际公开目录生成工具与指南索引。

每个公开 HTML 页面都有对应的 `index.md`，例如 `/tools/json-formatter/index.md`。也支持 `/tools/json-formatter.md` 和原 HTML 地址的 `Accept: text/markdown` 请求。Markdown 从相同页面正文生成，保留说明、示例、表格和绝对链接。HTML 与 HTTP `Link` 标头提供发现入口，Markdown 的 canonical 指向对应 HTML，缓存响应设置 `Vary: Accept`。文件内容和用户分享记录不在这些入口中。

这些入口面向 Agent 按需读取。Google Search 对 llms.txt 的说明见[官方 AI 优化指南](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)。

## 通过 GitHub 部署

在 [Cloudflare Workers & Pages](https://dash.cloudflare.com/) 中选择创建应用，连接 GitHub 并导入 `a764506248/tools`。使用 Workers 的 Git 集成。配置见 [Workers Builds 文档](https://developers.cloudflare.com/workers/ci-cd/builds/)。

| 设置 | 值 |
| --- | --- |
| Worker 名称 | `tools` |
| 生产分支 | `main` |
| 根目录 | 仓库根目录 |
| 构建命令 | `npm run build` |
| 部署命令 | `npx wrangler deploy` |
| Node.js | 24，已提供 `.node-version` |
| D1 绑定 | `DB`、`LINKS_2` 至 `LINKS_5`，目标 ID 在 `wrangler.jsonc` |
| R2 绑定 | 默认不使用 R2，图床功能暂时隐藏 |
| Workers Rate Limiting | `BURST`，每 IP 每 10 秒 12 次写操作，命名空间 4562487 |
| 定时清理 | 每天 UTC 16:05 清理过期限额记录 |

部署账户需要有权访问配置中的全部 5 个 D1 数据库。仓库不需要保存 API 令牌。若项目名已被使用，请同时调整控制台与配置文件中的名称。

首次页面请求会通过绑定执行一批建表和写入语句。目录使用 `xxf_pages`、`xxf_keywords` 和 `xxf_metadata`，公开服务另用 `shares`、`share_usage` 和 `share_key`。仓库内容是数据源，构建时生成版本摘要，版本变化时再次写入同名记录。删除或改名需单独清理旧记录。预览分支请绑定独立测试库，避免影响正式数据。

部署后访问首页、`/zh/`、`/ja/`、`/robots.txt` 和 `/sitemap.xml`。在 D1 控制台执行以下查询可核对数据。

```sql
SELECT locale, kind, COUNT(*) FROM xxf_pages GROUP BY locale, kind;
SELECT COUNT(*) FROM xxf_keywords;
```

## 短链接与图床

目录包含 135 款工具，未绑定 R2 时公开 134 款。主入口展示全部工具分类。短链按顺序写入 5 个 D1 库。图床内容保留在目录数据中，未绑定 R2 时隐藏工具页、上传接口、图片链接、全站入口和地图记录。

- 短链先写原库 `DB`，再按绑定编号从 `LINKS_2` 写到 `LINKS_5`。新增库只存短链相关数据，首次使用时自动建表。原库仍负责站点目录和密钥。原有 10 位短码指向原库，11 位短码的首位是库号。上线后请勿交换绑定次序或删除旧库。
- 写入前读取 D1 返回的 `meta.size_after`，达到 `LINK_DB_LIMIT_BYTES`（默认 475,000,000 字节）或遇到明确的单库已满错误时尝试下一库。阈值给目录和配额留出空间，并发写入可能略超阈值。五库都达到阈值时暂停创建，旧链接仍可读取。账户级存储或读写配额耗尽时切库无效，详见 [D1 限制](https://developers.cloudflare.com/d1/platform/limits/)。
- 新短链先在 `LINKS_5.share_usage` 通过同一个 D1 事务核对并预留每日额度，合并原库当天的历史用量，写入目标失败时释放预留。两库间没有分布式事务，若进程意外中断，未释放的额度在次日失效。定时任务只清理过期额度。第 5 库需保持可写。
- 原网址和用于跳转的规范化网址分别最多 20,000 个 UTF-8 字节，超限时接口返回 413。中文路径等会转换为百分号编码。目标站或中间代理可能有更低的长度上限。

需要恢复图床时，在同一 Cloudflare 账户启用 R2，先创建私有桶 `tools-images`，再将下方字段加到 `wrangler.jsonc` 顶层并部署。绑定生效后会自动显示图床工具。无需迁移 D1。

```json
"r2_buckets": [{ "binding": "IMAGES", "bucket_name": "tools-images" }]
```

- `/tools/url-shortener/` 创建公开短链和二维码。仅接受带公开域名的 HTTP 或 HTTPS 网址，不允许带用户名和密码、裸 IP、常见本地域名或本站短链接嵌套。接口只解析并保存目标网址，不代表对目标网站内容作了审核。访问 `/s/{code}` 返回 302。
- `/tools/image-hosting/` 通过文件选择、粘贴或拖放预览，点击上传才会公开。每张上限 5 MiB（5,242,880 字节），最多 4000 万像素。Worker 检查 JPG、PNG、WebP 文件头、类型和尺寸，原文件存入 R2，保留原始元数据。访问 `/i/{code}.{ext}` 返回原图，图片最多缓存 5 分钟。上传内容与短链均不设自动过期时间。仅分享有权公开的内容。
- 桶本身保持私有，通过 Worker 提供公开图片。不要为此桶设置自动删除规则。建议在正式域名和绑定确认后再分发链接，并安排存储用量提醒与内容举报处理。
- 显式发布时浏览器提交由浏览器版本、语言、时区、屏幕和设备特征计算的 SHA-256 摘要。Worker 从 [CF-Connecting-IP](https://developers.cloudflare.com/fundamentals/reference/http-request-headers/#cf-connecting-ip) 获取 IP，两者分开按日做 HMAC 后保存。D1 首次建表时生成随机密钥，重新部署不会覆盖。应用的限额表不保存明文 IP 或原始特征。相似设备可能共用一个指纹，共用出口的不同浏览器会共用 IP 额度。
- 每个 IP 和每个指纹分别限制每日 50 个短链、20 张图，任一达到上限就返回 HTTP 429 与 Retry-After。每日北京时间零点切换，访问与删除不占创建额度，删除也不返还额度。图片使用 [D1 事务批处理](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) 登记配额和发布记录，R2 返回上传失败时回滚本次记录。另配 [Workers 短时限流](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)，按节点近似控制写请求，不作为每日计数来源。指纹可变，无法完全防止分布式滥用。
- 本机最近记录分别保留最新 100 个短链和 100 张图片的管理密钥，密钥仅用于删除。清除站点数据、超过保留条数或换浏览器时无法从该浏览器管理旧链接。D1 只保存密钥摘要。公开资源不进入站点地图。
- 如收到违规内容举报，在 D1 查询并核对 `shares` 中的 code 后，可执行以下语句单独停用。替换参数为路径中不含扩展名的实际短码。停用后如需永久删除图片，还要在 R2 中移除同名对象。不要清空整个数据库或存储桶。

```sql
UPDATE shares SET disabled = 1 WHERE code = 'REPLACE_WITH_CONFIRMED_CODE';
```

## 内容与搜索

- 主站每种语言默认包括 134 个公开工具和 6 个栏目页。英文指南 92 篇，中文和日文各 31 篇，合计 574 个公开网址。英语使用根路径。跨语言链接、canonical、JSON-LD 和 sitemap 自动生成。
- `src/tools.txt` 和 `src/guides.txt` 存放三语内容，字段使用竖线分隔。构建会生成 `generated/keywords.csv`，包含关键词和着陆页映射。9 个种子词附有用户提供的预估搜索量和 CPC。5 个 JSON 词额外导出参考站的流量估算（reference_traffic），缺失的指标留空。这些估算与本站 GSC 点击量分开统计。
- 生产环境的 `SITE_ORIGIN` 为 `https://binorytools.com`。规范网址、语言切换元数据、站点地图和公开分享链接使用该主域名。本地回环地址保留当前端口。向 Google Search Console 提交正式域名的站点地图，收录由搜索引擎决定。

### 站点地图

`/sitemap.xml` 是唯一的总索引，页脚和 robots.txt 都引用它。索引直接列出 9 个子地图，文件位于域名根目录，格式为 `/sitemap-{语言}-{类型}.xml`。语言为 en、zh、ja。英文页面保留原有的无前缀路径。

| 子地图示例 | 内容 | 每种语言的网址数 |
| --- | --- | ---: |
| `/sitemap-en-pages.xml` | 首页、工具和指南目录、关于、更新、开发计划 | 6 |
| `/sitemap-en-tools.xml` | 工具详情 | 134（启用图床后 135） |
| `/sitemap-en-guides.xml` | 指南正文 | 92（中文和日文各 31） |

子地图按语言和类型从对应目录生成。用户短链、图片直链、接口以及带参数的搜索结果不参与生成。切换域名后检查 robots.txt、索引、子地图和页面 canonical 的主机名是否一致。

### 搜索表现复盘

首页是 JSON 工作台，使用示例订单演示如何在树视图中编辑数据并用 JSONPath 复查。格式化相关搜索词统一指向 `/tools/json-formatter/`。10 篇 JSON 格式化专题指南的正文、参考资料和关键词配置在 `src/formatter-guides.js`，可在编辑器打开的固定示例来自 `src/formatter-samples.js`。专题与工具页的目标词纳入 GSC 对照表。`json formatter`、`format json`、`json formater` 和 `jsonformatter` 共用格式化工具页，`json validator` 对应独立校验器。拼写变体仅用于搜索与统计。工具目录位于 `/tools/`。英文落地页的标题、专题内容、长尾词及相关推荐配置在 `src/topics.js`。其他语言沿用原有路由。

在 Search Console 中固定同一资源、国家、设备和搜索类型，分别导出本期和上期的查询 CSV，放在已忽略的 `generated/` 目录，执行以下命令。支持单期输入。

```sh
npm run seo:gsc -- generated/current/Queries.csv generated/previous/Queries.csv
```

命令按关键词精确匹配，输出展示、点击、平均排名和预期落地页。未出现的词显示 null。使用查询筛选后的网页报告核对实际落地页。数据只在本地读取。

## 工具页正文

`src/handbook.txt` 按空行分组，首行保存工具标识、关联工具和示例，示例中的 ↵ 代表换行。随后三行依次对应英文、简体中文和日文，每行按竖线分隔，包含简介、三步用法和至少两组问答。英文扩展示例来自 `src/cases.txt` 与 `src/topics.js`。构建时会检查字段、语言和关联工具，并将三语说明打包到 D1 工具记录的 example 字段。页面请求只取当前工具的正文，服务端直接输出 HTML。

工具下方的常见问题由服务器直接输出，HTML 和 Markdown 共用相同内容。编辑 `src/tool-questions.txt` 时，每个工具占一个空行分隔的区块，第一行是工具标识。之后每三行是一组英文、中文和日文的「问题|回答」，可以连续添加多组。把最常遇到的具体问题排在前面，写明输入、预期结果或下一步排查方法。工具限制和示例应以实现及回归测试为准。有原帖的问答继续放在 `src/tool-qa.js`，保留来源链接。

构建时会检查是否覆盖全部工具，以及每个语言版本合并手册后是否至少有三组不同的问答。发布有实质改动的页面时同步更新 `src/worker.js` 的对应修改日期。页面的 `#faq` 指向常见问题，`#faq-1` 指向当前排在第一位的问题。

## 本地验证

```sh
npm ci
npm test
npm run dev
```

访问 http://localhost:8787 。本地 D1 与线上隔离。另开终端可以运行 `node scripts/check-browser.mjs`，需要本机有 Chrome。通过 `TEST_VIDEO` 指定测试 MP4 路径，`TEST_HLS` 指定包含 local.m3u8 和 local0.ts 等分片的测试目录，可额外检查封装和播放。用 `npx wrangler deploy --dry-run` 检查部署包。

## 功能边界

38 个本地工具随输入、参数或文件变化自动更新。UUID 可手动重新生成。切换文件时会取消旧的封装任务。视频播放、跳转检查、短链接创建和图片上传需要用户主动触发。输入网址或预览本地图片不会发布内容。

除用户主动发布短链接或上传图片之外，工具不向 D1 写入输入内容。收藏、显示方式和主题保存在浏览器。JWT 阅读仅解析数据，不验证签名。跳转检查采用浏览器 HEAD 请求，仅显示允许跨域访问的最终响应。视频播放直接请求源站。MP4 转 HLS 使用按需加载的 FFmpeg WASM 重新封装，建议使用 H.264/AAC 视频。图片压缩每次处理一张，拼图支持最多 16 张。超大文件的处理能力取决于浏览器内存。

## 使用 claude-seo 复查

启动本地站点后，将 `CLAUDE_SEO_BIN` 指向已配置的 claude-seo 启动器，再运行 `npm run seo:check`。也可以用 `npm run seo:check -- https://binorytools.com` 检查已部署的主域名。脚本检查英文工具子地图中所有已发布工具页以及首页、工具目录、指南目录、开发计划和 12 篇指南，将静态 HTML、响应头和检查结果保存在 `generated/seo/`。汇总见 `report.md`。页面检查不包含实际搜索排名。

## 通过 IndexNow 通知页面更新

等生产部署完成后，将本次新增、更新或移除的主站规范路径传给提交脚本。各语言页面分别传入，每次仅提交本轮有变化的 URL。

```sh
npm run seo:indexnow -- /zh/tools/json-formatter/ /zh/guides/query-string-spaces/
```

脚本先验证主站公开的所有权文件，再向 IndexNow 发送 URL。HTTP 200 表示收到通知，HTTP 202 表示收到通知并等待验证。抓取和收录情况可继续在各搜索引擎的站长平台查看。[IndexNow 提交文档](https://www.indexnow.org/documentation)

## JSON 树与开发计划

首页和 `/tools/json-formatter/` 可切换到树视图，`/tools/json-viewer/` 默认打开树。支持搜索、复制 JSONPath、修改节点和撤销。粘贴内容和编辑历史仅在当前页面内存中保留，文件及 URL 导入上限为 5 MiB。树最多 10 万个节点，每次显示 300 行。原始 JSON 保留大整数和重复字段。

[待办清单](TODO.md) 和公开待办页 `/roadmap/` 由 `src/roadmap.js` 中的三语清单生成。新工具上线时移出待办清单，并将已发布入口链接到对应工具页。待开发项不计入工具数量，也不生成占位工具页。


## JWT 英文专题

`src/jwt-guides.js` 存储 8 篇英文指南，其中 2 篇扩充原有英文文章，6 篇新增。仅新增英文内容。`src/jwt-samples.js` 提供与工具共用的公开演示令牌。新增文章不生成中文、日文 URL 或对应 hreflang。开发者可在 [JWT 关键词规划](docs/jwt-keywords.md) 查看长尾词与页面的映射。


## JSON 工作台优化

首页及主导航聚焦 JSON 和 JWT。其它原有工具收纳在目录底部的折叠区，原地址保留。完整对照与剩余缺口见 [JSON 工作台审查](docs/json-workspace-review.md)。

编辑区支持拖动分栏、行号、不换行和错误定位。格式化、排序、转义、反转义支持本页撤销，树视图可新增、编辑、删除和复制节点。大整数及重复字段不会因排序或结构编辑而重新序列化。

JSONPath 可在首页或 Formatter 中选择对应模式，也可直接访问 `/#mode=query`。查询支持标准路径、递归、通配符、切片与条件筛选。输入上限为 1 MiB，超时 3 秒，结果上限 10,000 项。查询输出保留原始数字，数值筛选仍采用 JavaScript 精度。输入、搜索及编辑不会自动保存或上传。

运行 `TEST_ORIGIN=http://localhost:8787 node scripts/check-json-workspace.mjs` 可复查新增工作流。

## JWT / JSON 长尾教程与功能

新增 26 篇英文教程并增强 6 篇已有教程，原始 50 个长尾词按搜索意图对应 1–2 个页面，映射见 [关键词覆盖表](docs/seo-keyword-coverage.json)。新工具有 JWT 签名与声明验证、SD-JWT 验证、JSON 修复、Schema 校验、JSONL 转换、重复键检查、HTTP 响应检查、JSON 提示词构建、测试数据生成和 PostgreSQL JSONB CRUD 模板。JSONPath 测试器支持 RFC 9535 筛选，CSV 支持按 JSON Pointer 展开对象列。

教程正文在 content/developer-guides，元数据在 src/developer-guides.js。构建时生成数据库记录与文章正文，自动加入指南目录、关联工具、Canonical、英文 hreflang、TechArticle、BreadcrumbList 和 Sitemap。

npm test 检查核心处理、原始词覆盖、文章元数据、内链、公开示例及可执行代码。启动本地服务后执行 scripts/check-developer-workbench.mjs，核对三语工具、26 个文章示例链接、手机布局和取消操作。公开合成测试凭据不含私钥，签名策略的 now 是用于复现的固定秒级时间。SD-JWT 覆盖 RFC 9901 核心与配置的持有人绑定，凭证状态与 VC 配置需另行验证。JSONB 模板测试在本地 PGlite 引擎执行 SQL，Java 应用需运行自己的 JDBC 集成测试。
