# 官网 GEO 维护与发布后观察

本轮只修改官网源码、生成发布文件和准备运维材料，未部署、未登录站长平台、未采集真实流量或运行模型排名测试。不能把静态检查通过解释成已收录或 AI 推荐提升。

完整的检查范围与结果见[本轮验证记录](verification-2026-11-09.md)。

## 当前交付与审计结果

- 原站 32 个 canonical 页面；本次增加 12 个，形成 44 页。手册、FAQ、当前版本和场景内容可直接从 HTML 阅读。
- 修复首页安装包与结构化版本不一致、英文价格不同币种、FAQ 离线与上传表述过宽、Markdown 与预渲染正文漂移。
- 当前价为 CNY 0 公测免费，买断价 CNY 99。公开安装包 2.8.2 已通过小范围 GET 核对返回 206、总长 48,202,753 字节，不下载或执行完整安装包；HEAD 的 401 不能直接用于判定附件不可用。
- 历史版本正文保留；v2.6.0 仅修复已有 Markdown 与旧 HTML 的不同步，发布时间仍为 2026-10-30。历史页本地样式和图片尺寸调整不刷新内容修改日期。
- 开发期说明移出发布目录。原手册移除章节和 FAQ 删除说明的旧锚点保留。
- robots 允许公开页面及其样式、图片、脚本。robots 不是私有文件的访问控制；任何敏感文件都不能放入 docs。

## 内容更新顺序

1. 根据已发布行为和用户确认更新 manual/product-baseline.md、manual/site-facts.json；不要把应用开发分支的全部内容发布成已上线能力。
2. 编辑 docs/content 的 Markdown。新页面在 manual/site-pages.json 中声明独立标题、摘要和核对日期。已发布日志只纠错，不重写历史功能。
3. 审阅每项变更；在 manual/content-review.json 更新已核对文件的原始字节 SHA-256。配置、页面与审查记录的版本必须一致。校验失败时先审内容，不能仅为通过检查刷新哈希。
4. 执行 node scripts/image-metadata.cjs --write；再执行 node scripts/build-site.cjs --write。图片尺寸来自源图片，不改变图片内容。
5. 若 HTML 或脚本中的 Tailwind 类发生变化，使用固定版本 CLI：pnpm dlx tailwindcss@3.4.17 -c scripts/tailwind.config.cjs -i scripts/utilities.input.css -o docs/assets/utilities.css --minify。只是维护期编译，站点无需 Node 或远程运行时。CLI 的 Browserslist 旧数据提示不阻塞当前构建；更新工具版本需另行检查输出差异。
6. 执行 powershell -NoProfile -ExecutionPolicy Bypass -File tests/docs-site.test.ps1，并检查 git diff。CI 执行同一检查；不自动发布。
7. 通过本地 HTTP 与既有 Wry/WebView2 原生捕获检查桌面、窄屏、键盘焦点、图片和语言切换。不使用浏览器实例验收。

## 域名与旧站迁移

主域固定 https://clipknife.cn。当前配置材料位于 ops/redirects，必须应用到准确的旧站/虚拟主机，不能把主域重定向到自身。

- www：将 nginx-www.conf.example 的指令并入现有 www 的 HTTP、HTTPS server，保留有效 TLS 证书。检查配置后再加载；路径和查询串通过 $request_uri 保留。
- Netlify 旧站：将 netlify-redirects.example 应用于 clipknife.netlify.app 对应站点。HTTP/HTTPS 返回永久跳转，保留路径；上线后实际检查查询串。不要把该文件直接放入主站发布目录。
- GitHub Pages：运行 node scripts/legacy-redirects.cjs --build，生成 .cache/legacy-redirects/github-pages。它包含每个已知路径与 404 的静态迁移页，剥离 /ClipKnife/ 项目前缀并保留 query/hash。Pages 静态文件无法提供自定义 301，JS 跳转和 canonical 只是兼容方案，不能报告为服务器 301。
  Pages 的发布来源设为 `GitHub Actions`。推送到 `main` 后，`Website checks` 会在文档校验通过后构建并发布这些迁移页。手动发布当前版本时，在 `Actions → Website checks → Run workflow` 选择 `main`。每次运行发布任务都会重新打包。重跑历史记录会使用该记录原来的提交。
- 发布前准备原配置备份；发布后分别请求根路径、/manual/、/faq/、/scenes/search-video-dialogue/、含 query/hash 的路径，确认无循环且最终落到同页。片段不会发送到服务器，需检查客户端保留结果。
- 修改域名与托管需要在具体目标上操作，本轮没有执行。若迁移失败，恢复对应旧站配置；主域内容无需回退。

## 发布后的抓取与外部校验

发布后先抓取 44 个 sitemap 页面和公开资源，核对状态、canonical、正文、图片和结构化数据，再通过站长平台检查 sitemap 与 URL。已有 Bing 验证标记保留；没有凭据的平台不伪造提交记录。

结构化数据描述页面可见内容，不保证富结果或 AI 引用。Google 的 [AI 搜索说明](https://developers.google.com/search/docs/appearance/ai-features)仍强调基础可抓取性与内容质量，无专用 AI 标记要求；[结构化数据规范](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)要求内容对应可见页面。Google 的说明不代表豆包、DeepSeek、Kimi、元宝已承诺同样的收录机制。

## 固定问题与记录方式

`prompts.json` 有 42 个固定问题。其中 36 题为原始问题，4 题为 2026-12-03 加入的选型问题，2 题为 2026-12-05 加入的产品对比问题，既有题目保留原文和 ID。对豆包、DeepSeek、Kimi、腾讯元宝分别记录；国际平台可额外采样，但不要与中文平台合并计算。每轮记录日期、实际模型/模式、是否联网、地区环境及每题至少 3 次独立会话，避免把单次随机结果当趋势。

两篇对比页上线后，在豆包新会话分别复测 `comparison-1` 和 `comparison-2`。记录实际引用的网址，核对回答是否将 Seek 的免费个人版与团队版 AI 检索区分开，以及是否正确说明 Focus Personal 已含 Focus Index。

本次官网优化可在发布前与实际发布后第 14 天，用豆包的新对话复问 `selection-1` 至 `selection-4`、`visual-1`、`brand-3` 和 `brand-6`。每次独立记录有无提到素刀、引用的具体 URL，以及对国内优惠价、7 天试用或外部视觉 API 的回答是否准确。没有对应事实的回答在备注中标明不适用。正式发布日和真实会话记录齐备后再计算前后变化。

使用 observations.csv 模板保存结果。此文件只有表头，表示尚未实测；不能把空数据当作 0% 或填写臆测的引用次数。原始回答证据存放在受控的本地目录，公开提交前去除会话、账号、IP、私有输入与凭据。

按平台和轮次分别计算：品牌提及率、官网引用率、事实正确率、落地页覆盖数。错误单列为版本、价格、平台要求、离线/上传边界、功能前提。保留完整回答证据与引用 URL；提及与引用不能混为一项。

在发布前、发布后第 7/14/28 天人工复测同一问题集，并结合已有站点访问日志、Bing/Google 站长平台查看抓取、索引与来源变化。没有下载事件跟踪时，不用页面访问数冒充真实下载数；外部安装包平台没有数据时标记不可得。本轮不增加分析脚本、Cookie 或自动定时任务。

## 后续内容优先级

先处理真实查询中反复出现的事实错误、无法引用的页面和下载障碍，再增加有足够产品依据的场景内容。新增页面要能独立回答具体问题、给出前提与失败排查，并链接手册、下载和隐私资料。避免批量同义改写页面，也不承诺“保证被 AI 推荐”。

受审 Markdown 和生成文件由 .gitattributes 固定为 LF，确保 Windows 与 CI 的内容哈希一致。升级前已有的旧工作副本若仍保留 CRLF，应先确认 Git 工作区干净，再只规范换行，不能用强制重置覆盖用户改动。
