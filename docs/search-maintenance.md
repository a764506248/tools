# 搜索页面维护

本轮日期为 2026-12-21。优先维护现有页面，重点工具为 JSON to Zod 和 M3U8 Player。

## 当前公开页面基线

主 Sitemap 包含九个子 Sitemap。英文、中文和日文各有 130 个公开工具。英文指南 80 篇，中文和日文指南各 31 篇，另有每种语言各六个栏目页，共 550 个公开网址。原始目录中图床依赖 R2，当前公开列表按实际可用能力计算。

此基线来自本轮直接读取线上 Sitemap。Search Console 索引报告、单网址检查、搜索结果摘要和第三方流量快照分别记录采集日期与范围。

## 十个现有工具

| 角色 | 工具 | 维护任务 |
| --- | --- | --- |
| 主攻 | [JSON to Zod](https://binorytools.com/tools/json-to-zod/) | 生成 Schema、运行正确及错误样本、解释可空和可选字段 |
| 主攻 | [M3U8 Player](https://binorytools.com/tools/m3u8-player/) | 演示流播放、分片请求、HTTPS 和浏览器兼容性 |
| 观察 | [Token Generator](https://binorytools.com/tools/token-generator/) | 编码、长度、批量导出与已有文章入口 |
| 相关工具 | [JSON to TypeScript](https://binorytools.com/tools/json-to-typescript/) | 与 Zod 校验工作流相互连接 |
| 相关工具 | [JSON Schema Generator](https://binorytools.com/tools/json-to-json-schema/) | 解释生成规则与数据约束 |
| 相关工具 | [JSON Validator](https://binorytools.com/tools/json-validator/) | 输入语法与根类型检查 |
| 相关工具 | [JSON Viewer](https://binorytools.com/tools/json-viewer/) | 嵌套结构、字段路径和查看工作流 |
| 相关工具 | [Video to M3U8](https://binorytools.com/tools/video-to-m3u8/) | 已托管列表、分片目录与播放器互链 |
| 相关工具 | [URL Parser](https://binorytools.com/tools/url-parser/) | 核对媒体地址及参数 |
| 相关工具 | [Redirect Checker](https://binorytools.com/tools/redirect-checker/) | 核对最终地址和跨域限制 |

首页快捷入口优先排列这批工具。首页和工具目录在正文中直接提供两个主攻工具入口，各语言使用对应的本地化路径。两张主攻页补充同等任务范围的英文、中文和日文实操说明。

## 本轮变更

- HTTP 页面向配置的 HTTPS 站点执行 301 跳转，保留路径和查询参数。本地开发沿用本地地址。
- 工具目录标题和首页描述按实际公开目录计算数量。
- JSON to Zod 提供可执行的 safeParse 示例和类型边界说明。
- M3U8 Player 提供演示播放、媒体请求、相对路径、HTTPS 和兼容性检查。
- 首页、工具目录和两张主攻页的 Sitemap lastmod 记录本次真实修改日期。语言版本分别保留自指 canonical 和正确 hreflang。
- 现有 README 为两个工具提供带用途说明的直接入口。

## 发布与观察

- [x] 构建、56 项回归测试、生成示例和真实浏览器流程通过。
- [x] 核对生产环境 HTTP 跳转、三语标题和主攻工具正文。
- [x] 核对九个子 Sitemap 的公开网址总数与基线一致，共 550 个网址，其中 12 个实际修改的语言页面带本轮 lastmod。
- [x] 在 GSC 分别提交两张主攻页的重新抓取请求，均显示已请求编入索引。主 Sitemap 重新提交后显示已成功提交站点地图。
- [ ] 比较后续 GSC 的查询、落地页、展示、点击和平均排名，记录所选时间段、国家与设备。

Google 的单网址检查用于核对具体页面，site 查询用于辅助排查。提交抓取后继续观察处理状态与真实搜索表现。搜索引擎决定抓取和排名的时间。

## 参考

- [Google 单网址重新抓取与 Sitemap 提交](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
- [Google site 查询的适用范围](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site)
- [Zod 官方解析示例](https://zod.dev/basics)
- [HLS.js 浏览器兼容性](https://github.com/video-dev/hls.js#compatibility)

2026-12-21 已完成普通推送，Cloudflare Workers 两次构建及部署检查均成功。生产环境已验证 Zod 实时生成、HLS 演示播放和清空操作。HTTPS 跳转保留路径及查询参数，特殊双斜线路径也保持配置的站点域名。

[页面维护提交](https://github.com/a764506248/tools/commit/da8827d6c29c1861ef45173c284ba28250228ba1) · [跳转边界修正](https://github.com/a764506248/tools/commit/eb4e65d74e519a31d064b7fa3614bfa82f0f3f27)
