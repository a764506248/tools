# 问题解决型文章待办清单

更新于 2026-12-21，时区 Asia/Shanghai。

## Declaude 留言与回复

- [x] 将 declaude、time to declaude、cancel Claude、Claude alternatives、Claude boycott 和 Anthropic boycott 融入标题、导航与对应正文。
- [x] 添加用户名和密码注册、登录与退出，登录用户可以发表留言、回复主留言和删除自己的内容。
- [x] 留言和回复保存到 D1，最新内容随服务端 HTML 输出，支持继续加载较早留言和回复。
- [x] 自动测试覆盖会话轮换与过期、重复用户名、输入校验、并发重试、回复归属、HTML 转义、分页、限流和失败回滚，共 67 项测试通过。
- [x] 本地真实浏览器验证注册、主留言、回复、公开阅读、退出和重新登录。
- [x] 已普通推送，Cloudflare 构建部署成功，线上账号表单、标题、描述、自指 canonical 与单一 H1 已核验。临时线上账号完成注册、退出和再次登录验证，随后清理测试账号记录。

## Declaude 支持文章

- [x] 主页面覆盖 declaude、time to declaude、cancel Claude、Claude alternatives、Claude boycott、Anthropic boycott，并在来源明确的说明中提到 Yann LeCun。
- [x] 新增 Claude cancel button missing 专题，处理购买渠道、账号匹配和退订状态。
- [x] 新增 Claude Code still runs after uninstall 专题，包含临时命令的 PATH 顺序实验和多安装来源检查。
- [x] 新增 Claude alternatives for JSON workflows 专题，包含固定发票输入、JSON Schema 与五组校验结果。
- [x] 三篇文章均超过 450 个英文单词，主页面提供直达入口，文章关联背景指南、讨论区和相关工具。
- [x] 合并远端匿名留言功能后 73 项回归通过，三篇线上文章均核对单一 H1、自指 canonical、正文与讨论区链接，英文 Sitemap 已包含三篇文章及真实修改日。主页面三张支持卡片与 footer 署名位置已在生产环境核验。
- [x] 按用户补充要求将 by binorytools 链接移到页面底部 footer，生产 DOM 确认仅有一处署名。

[支持文章发布提交](https://github.com/a764506248/tools/commit/3e8c929) · [底部署名与合并发布提交](https://github.com/a764506248/tools/commit/6d612d32acbd27543cbbd13abb17deed48c6a0e9)

## Declaude 子域名内容与站点地图调整

- [x] 根据用户补充要求，将事件背景、退订按钮缺失、卸载后仍能运行三篇文章归属到 Declaude 子域名。
- [x] 子站首页直接链接三篇内页，内页互链并连接投票与讨论入口，旧主域名文章地址通过 301 转向对应子域名地址。
- [x] 子站 Sitemap 包含首页和三篇文章共四个 URL，文章具备自指 canonical、独立描述、Article 与 BreadcrumbList 结构化数据。
- [x] 按现有子站样式统一米白背景、Inter 字体、橙色标识、卡片与 footer。随后整合本地尚未发布的深色首屏、主题配图和 X 分享卡片，文章标题区采用同款深色面板。桌面双栏阅读，390 像素手机布局实测页面宽度与内容宽度一致，代码块内部横向滚动。
- [x] 将首页与背景文章聚焦到 Declaude 事件、退订、数据导出、卸载及社区讨论，支持文章入口采用对应问题主题。
- [x] 已普通推送并核验线上四个 URL、正文入口、迁移跳转和 sitemap。Search Console 重新提交成功，状态为成功，已发现的网页为 4。

### 本地遗漏代码补发

- [x] 继续核查时纳入 MITNC（MIT + NO CLAUDE）网站使用指南，并按用户要求归属子域名、使用同款样式。当前完整子站为首页和四篇相关文章，Sitemap 共 5 个 URL。Google Search Console 再次提交成功，已发现的网页数已更新为 5。

- [x] 逐一检查本地工作区，整合 Declaude 首页新视觉、主题图片、投票与分享等高按钮、公开 PNG 分享卡片及对应回归检查。
- [x] 合并时保留三篇子域名文章、四个 URL 的 Sitemap、旧地址跳转、匿名评论、账号留言和回复。
- [x] 75 项回归检查通过，本地 1280 像素桌面和 390 像素手机首页均无页面横向溢出，主题图正常加载，投票与分享按钮均为 64 像素高度。文章标题面板同步检查。
- [x] 已推送完整代码并部署生产版本 6d03d0c7-3fef-4c6e-b41c-247c794811a4。实读首页和四篇文章均为 200，自指 canonical 正确，四个旧主域名地址均 301 跳转。新配图已加载，1200 × 630 PNG 分享卡片已打开核对，生产 CSS 与本地一致。

## 用户指定的 Declaude 内页

用户后续指定以 declaude.binorytools.com 承载独立投票页。已完成的英文指南作为事件背景和官方退订说明入口。

- [x] 实现独立投票页面、服务端真实计数、浏览器重复投票限制、失败重试与投票后反馈。
- [x] 配置子域名、自指 canonical、独立 robots 和 Sitemap，并与背景指南互链。
- [x] 按用户补充要求加入网页、Apple 和 Google Play 退订步骤，以及桌面、移动端和 Claude Code 卸载说明与命令复制。
- [x] 验证投票并发、重试、刷新与持久化，子域名已绑定并通过 HTTPS 访问。

- [x] 核对已有文章与远端 main，确认 declaude 和 Claude 退订意图有独立内容空间。
- [x] 阅读 Anthropic 12 月 18 日公告、官方退订和数据导出文档、相关报道以及两个同词域名。
- [x] 撰写英文指南 /guides/declaude/，覆盖 declaude、declaude meaning、time to declaude、cancel claude subscription 和 claude alternatives。
- [x] 说明 declaude.org 的文本改写用途，注明 DumpClaude 的自报登记和估算口径。
- [x] 添加指南目录和 JSON Viewer 的文章入口，文章连接现有 JSON、MCP 指南和工具。
- [x] 完成回归、浏览器阅读与工具示例检查，普通推送后已核对线上正文、元数据和 Sitemap。

2026-12-21 已发布 [Declaude 投票页](https://declaude.binorytools.com/)，包含 [退订步骤](https://declaude.binorytools.com/#cancel) 与 [卸载步骤](https://declaude.binorytools.com/#uninstall)。同浏览器重复点击通过数据库唯一键去重，写入与计数在同一事务中完成。自动测试覆盖并发、重试、重新部署保留、错误来源、缺少 Cookie、限流和写入失败回滚。真实浏览器的本地投票从 0 增至 1，刷新后保持已投票状态。

远端新增的组合生成工具提交已合并，64 项测试与部署包检查通过，Cloudflare Workers 构建部署成功。线上浏览器核验 HTTPS、初始真实计数、API 查询、退订卡片、卸载命令展开和复制反馈、自指 canonical、单一 H1、WebPage 结构化数据、独立 robots 与 Sitemap，以及背景指南的回链。投票数字采用匿名浏览器自报口径，页面提供计数方法说明。卸载流程依照官方文档编写。

[投票页实现提交](https://github.com/a764506248/tools/commit/a2ae223) · [合并发布提交](https://github.com/a764506248/tools/commit/8247bea683a9b6144df3b0bf5268b986122d9b4f) · [背景指南](https://binorytools.com/guides/declaude/)

## 当前执行重点

按 2026-12-21 最新体检修复请求，进入现有页面维护阶段。优先维护 JSON to Zod 与 M3U8 Player 的工具能力、三语正文、首页入口和上下文内链。下方新增选题保留为储备，后续按用户的新安排恢复。

- [x] 核对线上三语目录，每个语言版本公开 130 个工具，英文有 80 篇指南，中文和日文各 31 篇。
- [x] 选定十个现有工具作为观察清单，见 docs/search-maintenance.md。
- [x] 发布并复核 HTTP 到 HTTPS 的 301 跳转、动态工具数量、主攻页内容及实际变更日期。
- [x] 在 GSC 复查两张主攻页，重新抓取请求均已受理，主 Sitemap 重新提交成功。详见 docs/search-maintenance.md。
- [ ] 跟踪目标查询与实际落地页，复核时间窗口、国家和设备，依据后续数据安排下一轮维护。

## 核查依据

- [x] 核对远端 main 和线上英文文章 Sitemap，本次基线为 79 篇英文文章。
- [x] 检查 src/guides.txt、src/formatter-guides.js、src/jwt-guides.js、src/developer-guides.js 及其导入的 Token、MCP、JSONL 文章，核对标题、目标词和相关正文。
- [x] 对照工具当前实现，记录工具可以完成的步骤和需要实际客户端、浏览器或 Excel 验证的步骤。

核查覆盖英文搜索意图。已有中文和日文同主题页面作为语言版本检查。选题优先级依据工具适配和内容缺口，绝对月搜索量、KD、CPC 和预期点击暂缺，后续取得数据时补记。

## 今天下午 4 点的文章

- [x] 2026-12-21 16 点执行一次，撰写一篇英文问题解决案例，并按本对话已有发布授权完成测试、GitHub 同步和线上核验。
- [x] 已撰写 Why PNG Compression Keeps the Same Size or Gets Bigger，使用路径 /guides/png-compression-file-size/。
- [x] 主词 png compression makes file bigger，相邻问法 png compression not reducing size 和 png quality slider not working。
- [x] 执行时重新读取远端 main、线上 Sitemap 和当前待办。如果同意图文章已经出现，合并进对应文章并记下实际处理。
- [x] 复现扁平色块、带透明度图案、复杂纹理三个合成样本，记录原始字节数、尺寸、浏览器版本、输出格式和质量参数。
- [x] 在图片压缩工具的真实界面检查 PNG 质量参数、100% 质量、尺寸变化、WebP 对照，以及输出无收益时保留原图的行为。
- [x] 对照 src/png-compressor-worker.js 和 src/media.js 解释当前工具的实现。PNG 使用 UPNG 调色板量化，质量 100% 对应不限制调色板颜色数。文章需说明较低质量可能改变像素值，透明边缘也需要实测。
- [x] 区分浏览器原生 canvas.toBlob 的质量参数与本工具的 PNG Worker 路径。MDN 对原生 quality 参数的说明需要与实际实现一起解释。
- [x] 第一人称只记录执行时实际完成的实验。保留测量表和可复现样本，缺少实测的结果留空。
- [x] 核对旧文 /guides/compress-image-webp/ 的范围，旧文聚焦 JPEG 缩小并导出 WebP。新文聚焦 PNG 重编码、调色板、无体积收益和原图保留，并与旧文互链。
- [x] 检查 title、description、唯一 H1、自指 canonical、真实日期、文章结构化数据、工具入口、相关内链和 Sitemap。
- [x] 通过构建、现有测试、示例和边界检查后，只提交本次相关文件。普通推送，遇远端变化先整合，发布后检查线上正文和工具链接。
- [x] 将本条更新为完成，补充实际文章链接、GitHub 提交、测试结果和任何未验证项，然后结束本次单次任务。

### 本篇验收范围

浏览器原生 PNG 导出和本工具 PNG 编码路径分别说明。相同质量值可以产生不同体积变化，实测结果注明具体样本。质量降低、调色板变化、图片尺寸变化和格式转换分别记录。输入已经较小时，说明工具保留原图的触发条件。

## 本次执行记录

2026-12-21 16 点任务已执行。复核远端 main 与线上 Sitemap 后仍为 79 篇英文文章，已阅读既有 compress-image-webp 正文，本篇聚焦独立的 PNG 重编码问题。三个 256 × 192 合成样本共完成 15 组浏览器下载测量，包含 PNG 质量 100、78、20，WebP 质量 78 和 PNG 宽度减半。实测引擎报告 Chrome 159.0.0.0，文章内保留精确字节表与可下载输入。53 项测试通过。已修正三语 PNG FAQ、质量 100 提示和无体积收益时的原图保留文案。普通推送完成，Cloudflare Workers 构建与部署检查成功。线上文章、单一 H1、自指 canonical、描述、2026-12-21 发布及修改日期、结构化数据、工具入口、旧文回链均已核验。英文 Sitemap 增至 80 篇，三张线上样本与本地输入逐字节相同。线上工具再次复现 248 B 原图保留，以及纹理图 166,587 B 转为 38,605 B。

[已发布文章](https://binorytools.com/guides/png-compression-file-size/) · [文章与工具修正提交](https://github.com/a764506248/tools/commit/1f22eb4e4a2a69730ace0c122e89c1f760ce9ec6) · [回归测试](https://github.com/a764506248/tools/blob/main/tests/png-compression.test.mjs)

本次只新增上述一篇英文文章。测量覆盖三个静态合成 PNG 和上述浏览器环境，其他浏览器、编码器版本和图片内容的结果仍需各自复测。原始工作目录的用户改动保留。

## 可新建的独立选题

前三项作为近期编辑优先项，其余保留储备。执行前均需再次核对当时的站内全文和实际工具能力。

| 待办 | 问题与拟用路径 | 目标长尾词 | 对应工具 | 最接近的已有文章与边界 | 所需验证 |
| --- | --- | --- | --- | --- | --- |
| [x] 已发布，2026-12-21 | PNG 压缩后体积没变或变大；png-compression-file-size | png compression makes file bigger；png compression not reducing size | image-compressor | compress-image-webp 讲 JPEG 尺寸与 WebP 导出。本篇解释 PNG 编码、量化和无收益输出 | 三类样本、精确体积、像素变化、透明边缘、原图保留 |
| [ ] 优先 2 | 中文或 emoji 调用 btoa 报错；base64-unicode-btoa-error | btoa invalid character unicode；base64 encode chinese javascript | base64-encoder-decoder | base64url-vs-base64 讲字符表，decode-jwt-javascript 讲 JWT。本篇限定通用文本的 UTF-8 字节往返 | 中文、emoji、ASCII 和损坏 UTF-8，运行 UTF-8 编解码示例 |
| [ ] 优先 3，二次查重后决定 | CSV 在 Excel 中丢失前导零；csv-excel-leading-zeros | csv excel leading zeros；json to csv preserve leading zeros | json-to-csv、csv-to-json | csv-quoted-commas 简短提到 ID 文本，flatten-json-to-csv-nested-objects 讲结构。本篇若新建，限定 Excel 导入类型和精确 ID 往返 | 合成 00123 与超长 ID，CSV 原始内容，真实 Excel 导入。缺 Excel 验证时先保留待办 |
| [ ] 储备 | Base64 图片有内容却无法显示；base64-image-data-url-not-displaying | base64 image not displaying；data image base64 prefix | image-to-base64 | base64url-vs-base64 与通用文本编码页面。本篇聚焦图片 MIME、data URL 头和 img 的 src | 小型合成 PNG，完整 data URL、缺前缀、错误 MIME 的实际浏览器结果 |
| [ ] 储备 | curl 请求成功，转成 fetch 后 POST JSON 失败；curl-fetch-json-request-mismatch | curl works fetch fails；convert curl to fetch post json | curl-converter、http-json-response-inspector | unexpected-token-json-html-response 讲收到的响应。本篇限定转换前后 method、headers、body 和浏览器 CORS 差异 | 本地测试接口、转换代码、请求差异；浏览器独有网络限制单独验证 |
| [ ] 储备 | 网站图标在 16 像素下模糊或被裁切；favicon-small-size-blurry | favicon blurry 16x16；favicon ico multiple sizes | favicon-generator | qr-code-from-link 和图片压缩页面任务不同。当前只有工具案例说明 | 自制宽图标、细线图案、导出 ICO 尺寸目录、真实标签页预览 |

## 已有对应文章的待改进任务

下列问题已经有目标页面。新增可运行案例、失败输入和验证结果时沿用对应路径。

| 待办 | 问题与相邻问法 | 对应文章 | 建议补充 |
| --- | --- | --- | --- |
| [ ] | URL 中的随机 Token 失效；url safe token generator | url-safe-token-javascript、hex-base64-base64url-tokens | 用固定合成字节演示 URLSearchParams 中 +、/、= 的处理，并与 Base64URL 对照 |
| [ ] | jwt malformed、Bearer 提取错误 | jwt-decoder-invalid-token | 完整合成令牌、空值、截断、错误包装，逐步定位第一个失败阶段 |
| [ ] | 能解码但 API 返回 401 | jwt-decode-vs-verify、jwt-invalid-signature-hs256-rs256、jwt-audience-invalid、jwt-issuer-mismatch | 将具体错误导向已有原因页，补一致的复现结果 |
| [ ] | 刚生成就过期、秒毫秒混淆 | read-jwt-expiration、jwt-clock-skew-nbf、unix-seconds-milliseconds | 固定时钟与边界值对照，说明工具检查时刻和日志事件时刻 |
| [ ] | fetch 收到 HTML 后报 Unexpected token < | unexpected-token-json-html-response | 合成 200 登录页、404 页面、代理回退案例；重定向链在 DevTools 实查 |
| [ ] | response.json 遇到空响应、204 或截断内容 | json-empty-response-204 | 完整接口契约和错误分支，预期空响应、异常空响应分别验证 |
| [ ] | AI 输出 JSON 的围栏、单引号、截断 | repair-llm-json-output、json-repair-vs-schema-validation | 原始输出、修复结果、人工确认和 Schema 结果的对照 |
| [ ] | Schema 的 required、null 和多余字段 | json-schema-required-null、json-schema-additionalproperties | 缺字段、显式 null、空字符串、错误类型四组测试 |
| [ ] | JSONPath 含点键查询不到、过滤器无结果 | jsonpath-property-name-dot、jsonpath-filter-not-working | 字面键和嵌套属性的对照，标明引擎与类型语义 |
| [ ] | 大 JSONL 查看、日志过滤、错误物理行号 | jsonl-viewer-large-files、ndjson-log-level-filter、jsonl-invalid-lines-utf8 | 持续维护已有实例，按当前 100 MiB、1 MiB 单行和 50 万行边界核验 |
| [ ] | MCP 格式、args/env 类型、Windows 路径和 ENOENT | mcp-config-validator-client-formats、mcp-json-args-env-types、mcp-json-windows-path-escapes | 配置结构与实际进程启动分别实测，记录客户端版本 |
| [ ] | M3U8 链接可打开但视频不播放 | m3u8-playback-errors | 维护已有相对分片路径、CORS、混合内容和编码排查流程 |
| [ ] | BigInt 序列化失败、数字精度变化 | json-stringify-bigint-error、format-json-large-integers | 按现有字符串 ID 契约扩展数据库到客户端的完整往返 |

## 编辑与发布检查

- [x] 每次执行先读取最新 Sitemap 和所有相关正文，比较用户任务、示例输入、预期结果与目标关键词。
- [x] 独立任务使用独立页面。同意图的新措辞写入已有页面的段落或 FAQ。
- [x] 工具操作与当前实现一致。发现妨碍案例的缺陷时先修复并复测，再描述结果。
- [x] 作者亲测、官方文档结论、第三方报告和推测分别标明来源。
- [x] 文章提供最小失败示例、排查顺序、修复办法、预期结果和边界情况。测量数字附环境与步骤。
- [x] 发布前检查全站路径和元数据，发布后实读正文、文章入口和工具示例。

## 参考

- [线上英文文章 Sitemap](https://binorytools.com/sitemap-en-guides.xml)
- [已有图片缩小与 WebP 教程](https://binorytools.com/guides/compress-image-webp/)
- [MDN canvas.toBlob 的格式与质量参数](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)
- [Google WebP 压缩说明](https://developers.google.com/speed/webp/docs/compression)
- [Microsoft CSV 导入与列类型](https://support.microsoft.com/en-us/excel/get-started/import-or-export-text-txt-or-csv-files)
- [Microsoft UTF-8 CSV 导入](https://support.microsoft.com/en-us/excel/opening-csv-utf-8-files-correctly-in-excel)

公开结果中已存在 PNG 体积增加主题的专页。此处将其视为可复现的工具维护选题，搜索竞争和流量机会继续待核。

[本轮完整代码提交](https://github.com/a764506248/tools/commit/e1f168ec4c8579289304f5cc3a294fe317371508) · [Declaude 子站](https://declaude.binorytools.com/) · [子站 Sitemap](https://declaude.binorytools.com/sitemap.xml)

## X 分享预览缓存修正

- [x] 使用 Twitterbot 请求首页与分享图片，均返回 200，服务端 HTML 包含 summary_large_image、twitter:image 和 og:image。
- [x] 在 X 官方 Card Validator 对首页和带版本参数的链接重新抓取，日志确认 24 个 meta 标签、summary_large_image 和 Card loaded successfully。
- [x] 在 X 编辑器实测 `https://declaude.binorytools.com/?share=20261221-2` 已显示完整图片，新标题正确，图片自然尺寸为 1200 × 630。
- [x] 网站 Share on X 按钮使用上述已经实测的分享链接。
