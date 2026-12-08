# 上海 / 硅谷官网部署与地区路由

本目录为可审阅的部署模板，未连接或修改生产服务器。国内官网使用 `clipknife.cn`，国际官网使用 `clipknife.net`。服务端和桌面端分别见对应仓库的 `docs/regional-deployment.md` 与 `docs/regional-editions.md`。

## 直接上传国际站

需要单独生成国际站时，在 `ClipKnifeDoc` 目录运行：

```powershell
node scripts/build-regions.cjs global --upload
node scripts/check-regions.cjs --upload
```

这会生成或更新项目根目录下的 **`docs-global/`**。把这个文件夹里面的全部文件和子目录上传到 `clipknife.net` 的网站根目录，让 `index.html` 和 `edition.json` 直接位于网站根目录，不要再套一层 `docs-global`。

该目录已经包含国际站域名、英文首页与购买页、英文法律页面和国际版安装包链接，可直接作为静态网站上传。`docs/` 是共用源文件；每次官网修改完成后，必须同步更新 `docs-global/`。完整验证命令 `powershell -NoProfile -ExecutionPolicy Bypass -File tests/docs-site.test.ps1` 已包含这一步：检查通过后重建并校验 `docs-global/`，不能仅更新 `.cache/regions/global/` 就交付。目录由脚本生成并加入 Git 忽略，不在其中手工维护正文；本地生成不会自动上传网站。

上传后运行 `node scripts/check-deployment.cjs --edition global --review` 核对线上结果。

要复验本次补传的七个英文内容页，在 `ClipKnifeDoc` 根目录执行下面的命令。它会读取线上 sitemap，逐页请求目录 URL 和显式 `index.html`，将 canonical、语言、正文标题以及页面引用的 Markdown 与本地 `docs-global/` 对照。任何一项不符都会列出失败地址并返回非零退出码。

```powershell
node scripts/check-sitemap-deployment.cjs /compare/seek/ /compare/clipseek/ /compare/clipcatalog/ /compare/focus/ /scenes/search-broll-footage/ /scenes/aerial-footage/ /guide/video-asset-management/
```

核心页面补充包可用同一命令复验，路径为 `/features/ /limitations/ /compare/eagle/ /compare/`。省略路径会检查国际站整份 sitemap。加上 `--origin http://127.0.0.1:8000` 可以对本地 HTTP 预览执行相同检查。

## 2026-11-13 Creem 请求变更

本轮针对创作助手、语音生成及媒体编辑或生成补齐中英文可接受使用政策，并在政策和服务条款中明确禁止色情、露骨性内容、性暗示、NSFW 及有害用途。入口位于首页创作工具区、首页页脚、购买前政策提示和各法律页。发布后核对：

- `https://clipknife.net/acceptable-use/en/`：无需登录可读的英文政策，覆盖提示词、输入素材、输出、外部模型、本地及私人使用；含声音授权、禁止冒充、举报及复核说明。
- `https://clipknife.net/terms/en/`：更新日期 2026-11-13，包含明确禁令并将 AUP 纳入服务条款。
- `node scripts/check-deployment.cjs --edition global --review`：包含 AUP 的 9 项检查全部通过后，再到 Creem 的 Balance → Payout Account → Request re-review。

只有部署后才可使用以下复审说明；本地生成不代表已发布或已申请复审：

> We have published an Acceptable Use Policy covering the creative assistant, voice generation/text-to-speech, and media editing, enhancement and generation features: https://clipknife.net/acceptable-use/en/
>
> The policy and our updated Terms of Service explicitly prohibit sexually explicit, pornographic, sexually suggestive and NSFW content, as well as harmful uses, deceptive impersonation and rights violations: https://clipknife.net/terms/en/
>
> The AUP also explains voice consent requirements, reporting and enforcement, and is linked from the homepage, creative-tools section, purchase page and legal pages. Please re-review our store.

这是公开政策与入口更新，不代表新增自动内容审核、对本机原始素材的监控或远程删除能力。

## DNSPod / 腾讯云解析

在两个域名各自的 DNS 区域配置固定归属，解析套餐不负责修改浏览器地址：

| 域名 | 记录 | 目标 |
| --- | --- | --- |
| `clipknife.cn` | `@` A | 上海服务器公网 IPv4 |
| `clipknife.cn` | `www` CNAME | `clipknife.cn` |
| `clipknife.cn` | `api` A | 上海服务器公网 IPv4 |
| `clipknife.net` | `@` A | 硅谷服务器公网 IPv4 |
| `clipknife.net` | `www` CNAME | `clipknife.net` |
| `clipknife.net` | `api` A | 硅谷服务器公网 IPv4 |

两区 API 不做地域分流，不把 API 的默认线路和境外线路分别指向不同授权数据库。`AAAA` 只有在对应同区服务器已配置 IPv6/TLS 时才启用，不能留下指向旧实例的记录。初次切换可用 600 秒 TTL；稳定后按运维要求调整。实际 IP 未写进仓库，需要运维填入准确目标。

## 两套官网产物

`docs/` 继续作为共用内容和静态生成源。现在正式发布应使用地区构建目录，不能把共用源直接作为两个站点最终目录。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests/docs-site.test.ps1
```

- `.cache/regions/cn/` → 上海官网 web root。
- `docs-global/` → 硅谷官网 web root；`.cache/regions/global/` 为同内容的校验构建。
- `edition.json` 记录地区、主域、语言和安装包就绪状态，部署后可直接核对。
- 两套页面的 canonical、sitemap、robots、地区入口和下载地址分别生成。每套均检查所有页面和站内链接。
- 国内站 `clipknife.cn` 固定中文；国际站 `clipknife.net` 的首页、付款页、在线演示及已有英文政策页固定英文。国内购买页接入支付宝，直购买断价 CNY 88；国际版接入 Creem，标价 USD 20.00，真实可购买状态以本区服务端目录为准；配置模板仍默认关闭。`support@clipknife.vip` 仅为客服邮箱。移除中英文切换和旧语言偏好的覆盖，原入口改为“国际站”或“国内站”，跳转到另一站首页并带明确地区参数。文档翻译另做，国际站部分手册仍为中文，页面如实标注。
- 国际站首页、付款页和在线演示的初始 HTML 在地区构建时直接生成英文，包括标题、无障碍文案及禁用 JavaScript 时的提示；加载语言脚本前也不显示中文。构建复用现有翻译词典，缺少英文文案时会报错。语言脚本 URL 带内容哈希，防止旧缓存与新页面混用。
- 隐私政策、服务条款、退款说明和可接受使用政策均有中英文版本。旧政策路径保留同站跳转：国内 `/privacy/en/`、`/terms/en/`、`/refund/en/` 转到中文路径；国际 `/privacy/`、`/terms/`、`/refund/`、`/acceptable-use/` 转到对应 `/en/` 路径。跳转页保留可点击入口，canonical 指向目标，sitemap 仅收录正式内容页；不跨域携带当前查询参数。所有页面的法律链接直接指向对应语言，不依赖 JavaScript 翻译法律正文。
- 国际安装包未发布时，不提供国内安装包作为替代，下载页显示准备中，正式购买不可下单。Test Mode 和已有订单恢复仍可用。

当前国际版下载使用 `manual/site-facts.json` 中的 `globalDownloadUrl`：GitHub ClipKnifeGlobal 仓库的 `ClipKnife.Global_2.8.6_x64-setup.exe`。2026-11-13 已核对公开附件及 Range 下载；本轮未进行完整文件哈希、签名或安装验证，发布前仍应完成这些检查。日后更换已完成构建和验收的国际包，可更新事实文件，或临时覆盖地址再构建；文件名和版本必须属于国际产品：

```powershell
$env:CLIPKNIFE_GLOBAL_DOWNLOAD_URL = 'https://downloads.example.test/ClipKnife%20Global_2.8.6_x64-setup.exe'
node scripts/build-regions.cjs global --upload
node scripts/check-regions.cjs --upload
```

上述地址是不可用于生产的示例。脚本检查 HTTPS、产品名和当前版本，但不证明远端文件实际可下载、哈希正确或可安装；上传后仍需核对真实文件、签名和 HTTP 下载，再开放 Creem Live。

文件名接受已发布的 `ClipKnife.Global_<version>_x64-setup.exe`，以及既有的 `ClipKnife Global_<version>_x64-setup.exe` 命名；不接受国内安装包或不同版本。缺少国际下载地址时继续保留 Live 下单保护，不通过改标志绕过。

## Nginx / 宝塔

不要整体覆盖宝塔现有配置。先受控备份 `nginx -T`，按模板合并到准确站点，并替换证书、站点目录和 include 路径。每台仅启用自己的 `cn.conf` 或 `global.conf`；`proxy-api.conf` 中的 3000 是示例，必须替换成本区 Bun 的实际 `PORT`（已使用 5667 时继续使用 5667）。

1. 安装与现有 Nginx 匹配的 `ngx_http_geoip2_module`，准备合法取得的 GeoIP2/GeoLite2 国家数据库并定期更新。如使用动态模块，`load_module` 位于配置最外层。
2. 在 `http {}` 中依次 include [geoip2-country.conf](nginx/geoip2-country.conf)、[region-maps.conf](nginx/region-maps.conf)、[payment-limits.conf](nginx/payment-limits.conf)，每份只引入一次。没有 GeoIP2 时也必须加载支付限流配置。
3. 复制 [home-location.conf](nginx/home-location.conf)、[proxy-api.conf](nginx/proxy-api.conf)、[payment-protection.conf](nginx/payment-protection.conf)、[payment-locations.conf](nginx/payment-locations.conf) 到受控 include 目录。
4. 上海参考 [cn.conf](nginx/cn.conf)，硅谷参考 [global.conf](nginx/global.conf)。官网与 API 域的 HTTPS `server {}` 均 include `payment-locations.conf`，替换旧支付 location，不要重复定义。证书覆盖 apex/www 和 API 子域；宝塔现有证书续期及 ACME 验证 location 要保留。
5. 执行 `nginx -t`，通过后 reload，再逐项验收，不直接 restart 中断服务。

官网配置中明确包含 `location ^~ /api/payments/`，同源购买目录、订单和回调都转发至本区 Bun 服务。该路径不得被静态 `try_files`、SPA fallback 或地区跳转接管。仅部署 HTML 不会修复 `/api/payments/catalog` 的 404；必须同时核对准确站点的代理 include 及后端运行状态，不能用前端假目录代替真实接口。

本轮支付防滥用还需要配套服务端、官网和 Nginx 一起发布。完整增量配置、可信 IP、回调隔离、日志处理和回滚步骤见 [支付限流部署](payment-protection.md)。

若暂未安装 GeoIP2，先不用 `geoip2-country.conf`，在 `http {}` 定义 `map $remote_addr $clipknife_country { default ZZ; }`，两站和手动地区切换仍能工作，自动地区识别不启用。不能伪称已完成 GeoIP 实测。

国家识别取连接 IP；中国大陆 `CN` 进入国内，其余已识别国家/地区进入国际；未知/`ZZ` 留在当前域名。使用 CDN 时必须另行限定可信代理 IP 和 real_ip 配置，不能直接信任浏览器提供的 `X-Forwarded-For` 或国家头。

## 跳转契约

- 仅精确首页 `/` 的 GET/HEAD、且没有 query 或仅有合法 `edition=cn/global` 参数时参与选区；`/index.html`、手册、下载、购买页等深链接不跳。
- 优先级：明确 `edition` 参数 → 本域地区 Cookie → IP 国家。Cookie 只保存选区，`Secure`、`HttpOnly`、`SameSite=Lax`，有效 180 天；两域 Cookie 独立。
- 跳转是不可缓存的 302，目标只允许两个固定域的首页。目标带明确地区参数，防止两台机器的地理库判断不一致导致循环。用户点击地区链接后可以固定选区；语言不充当地区信号。
- 有订单号、token、支付签名、UTM 或其他查询参数的首页不自动跨域，避免把查询数据带往另一地区。地区链接只携带地区，不携带当前页路径或凭证。
- `/api/*`、支付返回页、Webhook、更新请求没有地理跳转；代理保持方法、原始请求体和签名头。官网同源支付代理只连本区服务。国际付款响应缺少 `X-ClipKnife-Edition: global` 时拒绝继续，订单存储键也按地区区分。
- `www` 和 HTTP 仅做同区 HTTPS 规范化，不切到另一地区 API。

Nginx 的地区映射与首页规则已用 Windows Nginx 1.30.6 执行语法检查和 20 个真实 HTTP 场景；该测试以受控国家输入验证路由，没有验证生产 GeoIP 模块、数据库准确性、证书或服务器防火墙。本机不启动浏览器实例验收。

可复跑的真实 Nginx 检查：设置 `CLIPKNIFE_NGINX` 为本机 Nginx 可执行文件绝对路径，然后执行 `node scripts/test-nginx-regions.cjs`。脚本只监听 loopback，使用独立临时配置和伪后端，结束后清理自身进程与数据，不修改现有 Nginx。

## 支付宝按钮点击后停留在原页

若控制台出现 `form-action` CSP 拦截，检查 `/purchase/` 的响应头和 HTML 中的 CSP。浏览器可能对提交后的 HTTP 重定向继续检查 `form-action`，仅放行 `openapi.alipay.com` 并不足以到达收银台，参见 [MDN form-action](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/form-action)。

购买页仅在 `form-action` 放行 HTTPS 下的支付宝子域，以及实际验证过的三个沙箱域。真实沙箱 HTTP 链路为 `openapi-sandbox.dl.alipaydev.com` → `unitradeprod-sandbox.dl.alipaydev.com` → `excashier-sandbox.dl.alipaydev.com`；该检查到达收银台 HTTP 200，未执行付款。前端初始 POST 仍只接受对应环境的精确网关 `/gateway.do`，并核对订单号、金额、方法及签名类型。其他 CSP 指令保持不变。

更新时同时发布对应地区产物里的 `purchase/index.html`、`assets/purchase.js`、`assets/purchase-i18n.js`；按完整地区目录发布可以避免 HTML 与脚本缓存版本混用。若 Nginx/CDN 另有 CSP 响应头，多个策略会同时生效，需要将其中的 `form-action` 与页面保持一致，不能只在 HTML 中添加域名，也不要删除整份 CSP。仅上述 CSP 修复不要求修改服务端环境变量或重新编译服务端；同时发布购买邮箱流程时，须按下一节升级服务端与官网。

付款准备和跳转期间会显示进度并阻止重复提交；被拦截或 10 秒仍未离页时会显示可保留的错误。超时仅表示页面尚未离开，不代表交易失败；如已扣款应查单，勿再次付款。排查时只提供指令名称和域名，不复制含签名的完整网关地址或订单凭证。

## 2026-11-16 购买邮箱流程升级

本轮改动需同时发布两区服务端与各自官网。新建订单提交 `{ productId, buyerEmail }`，服务端验证并保存购买邮箱；邮箱与订单、激活码继续按国内和国际版本隔离。查单仍需原订单凭证，填写邮箱不授予查询或领取激活码的权限。客服按购买邮箱与付款记录人工核对找回，本轮不需要新增环境变量或 SMTP 配置，也不提供自动发信。

1. 分别备份上海国内版和硅谷国际版数据库及当前程序。使用各区原有数据库、授权密钥和支付配置，不复制另一地区的数据库，不重建或清空订单表。
2. **先更新两区服务端**，保持各自现有启动参数和环境文件。程序启动时为本区订单表补充邮箱字段；原订单记录继续保留。分别核对本区 `/api/payments/catalog` 返回 `buyerEmailRequired: true`，以及原有地区、渠道、币种和金额正确。
3. **紧接着完整发布各区官网**：`.cache/regions/cn/` 到上海 `clipknife.cn`，`docs-global/` 到硅谷 `clipknife.net`，同时包含购买页、脚本、样式和更新后的隐私政策。完成后清理相关 HTML/CDN 缓存，重新打开购买页；不要用上一轮仅 3 个文件的 CSP 修复包替代本轮完整产物。
4. 新官网在目录缺少 `buyerEmailRequired: true` 时关闭新建订单并显示重试提示，仍保留已有订单的查询及付款入口。旧官网不提交邮箱，新服务端会拒绝其新建请求，因此服务端升级后应及时发布新官网并刷新缓存；不要移除服务端必填校验来兼容缓存页面。
5. 核对两区邮箱必填及错误提示、购买授权按钮、订单中的购买邮箱、可跳过的保存凭证提示和正确支付渠道。订单找回说明应指向 `support@clipknife.vip` 人工核对，不应出现已发送验证码或自动发送激活码的文案。退款、付款完成和授权交付结果仍须以实际交易验证记录为准。

如需回滚，保持官网与服务端版本匹配；恢复程序前先核对数据库迁移兼容性，不能为回滚而删除新订单或将两区数据互换。不要把本地构建通过写成生产部署或真实付款已经通过。

## 2026-11-16 过期订单恢复

支付宝过期订单的核对与关闭由服务端负责，官网仅展示返回结果。先部署配套服务端修复，再发布两区官网脚本并刷新缓存；不要手工改订单状态或删除浏览器凭证来绕过待核对状态。恢复原订单后点击“刷新付款结果”，服务端确认关闭后会显示“订单已关闭，可以重新购买。”及“重新购买”按钮；点击后回到购买邮箱表单，下一次购买使用新凭证创建订单。

本机时间判断超时只能显示“已超时，待核对”，不能证明未扣款或允许新建订单。网络错误、查单未确认或 Creem 付款创建结果不明确时继续保留原凭证；已确认的付款仍显示原订单的授权交付信息。

## 上线与回滚

先把两站部署到各自服务器临时目录，在本机 hosts 或受控请求中验证 HTTPS/站内链接/`edition.json`，再原子切换 web root。服务端先更新，再更新客户端，最后开启官网自动选区。未完成国际密钥、组件和安装包验收前保持购买关闭。

发布时须完整使用对应地区目录，不能在旧地区产物上覆盖共用 `docs/`。仅看到 `edition.json` 为 `global` 不能证明页面部署正确：还须直接检查国际站 `/`、`/purchase/`、`/demo/` 的 HTTP 响应 HTML，确认 `lang="en"`、`data-edition="global"`、英文正文及 `clipknife.net` canonical；无需等待 JavaScript 才出现英文。

发布后运行只读 HTTP 检查，不启动浏览器、不创建订单，也不发送邮件：

```powershell
node scripts/check-deployment.cjs --edition global
node scripts/check-deployment.cjs --edition cn
node scripts/check-deployment.cjs --edition global --review
```

检查覆盖地区产物身份、初始 HTML、canonical、四份法律页面正文与链接、客服邮箱、国际下载地址，以及真实同源购买目录的 HTTP/JSON、地区响应头、对应地区的支付渠道、币种、价格（国内 CNY 88，国际 USD 20.00）和 2 台设备上限。`--review` 进一步要求下载就绪、目录可用；Test Mode 可以通过此项技术检查，不要求审核前收取真实付款。HTTP 404、错区、HTML 错误页和旧价格均返回非零退出码。用 `--origin http://127.0.0.1:<port>` 可检查本地 HTTP 服务；它不验证支付回调、实际发货或 Creem 账号是否获批。

## 提交 Creem 前的账户与交付核对

- 公开运营者为 qianqianhaiou（中国上海），官网主域填 `https://clipknife.net`，产品名使用 ClipKnife。身份或收款资料按 Creem 的实际要求填写，不能把公开作者名当成已完成身份验证。
- Business Details、客服信息和测试收据均使用 `support@clipknife.vip`；实际验证收信及回复，并能在 3 个工作日内回应支持请求。代码和 DNS 收信记录不能证明具体邮箱已经可用；本轮未代发邮件或修改 Creem 后台。
- 产品说明如实写本地素材管理、自然语言检索、分镜、转写、图片清晰化、视频增强和配音。当前功能定位不按文生图或文生视频申报；若日后加入这类功能，先核对 Moderation API 和内容政策要求，不能只修改宣传词规避审核。
- 确认购买币种、金额、设备上限、税费显示及退款规则与官网一致。用 Test Mode 复核付款、回调、订单恢复与退款；正式授权的交付应在准确环境中核验，不能把沙箱“不发正式授权”的结果当作真实激活成功。
- 核对国际安装包的身份、签名、完整哈希、安装和对应地区授权行为。已发布附件及 HTTP 206 只证明下载入口可达。
- 产品名称、素材及模型许可按实际销售范围核验。独立产品声明不会自动证明商标无冲突；没有商标检索和权利依据时，不对外声称“已通过商标审核”。

要求来源：[Creem Account Reviews](https://docs.creem.io/merchant-of-record/account-reviews/account-reviews)、[AI Wrapper Compliance](https://docs.creem.io/merchant-of-record/account-reviews/ai-wrapper-compliance)。本轮官网改动及本地检查不代表已提交、已部署或已获批。

异常时先关闭首页自动跳转，回退同区上一个官网目录，保留订单、API 和回调；不交换两区数据库、不把 API 的 DNS 指到另一台。DNS、证书、GeoIP 数据库和线上灰度验收均尚未执行。

依据：[Nginx map 官方文档](https://nginx.org/en/docs/http/ngx_http_map_module.html)、[GeoIP2 模块项目文档](https://github.com/leev/ngx_http_geoip2_module)。
