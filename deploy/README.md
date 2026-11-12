# 上海 / 硅谷官网部署与地区路由

本目录为可审阅的部署模板，未连接或修改生产服务器。国内官网使用 `clipknife.cn`，国际官网使用 `clipknife.net`。服务端和桌面端分别见对应仓库的 `docs/regional-deployment.md` 与 `docs/regional-editions.md`。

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
node scripts/build-regions.cjs all
node scripts/check-regions.cjs
```

- `.cache/regions/cn/` → 上海官网 web root。
- `.cache/regions/global/` → 硅谷官网 web root。
- `edition.json` 记录地区、主域、语言和安装包就绪状态，部署后可直接核对。
- 两套页面的 canonical、sitemap、robots、地区入口和下载地址分别生成。每套均检查所有页面和站内链接。
- 国内站 `clipknife.cn` 固定中文，购买页暂未开放；国际站 `clipknife.net` 的首页、付款页、在线演示及已有英文政策页固定英文。移除中英文切换和旧语言偏好的覆盖，原入口改为“国际站”或“国内站”，跳转到另一站首页并带明确地区参数。文档翻译另做，国际站部分手册仍为中文，页面如实标注。
- 国际站首页、付款页和在线演示的初始 HTML 在地区构建时直接生成英文，包括标题、无障碍文案及禁用 JavaScript 时的提示；加载语言脚本前也不显示中文。构建复用现有翻译词典，缺少英文文案时会报错。语言脚本 URL 带内容哈希，防止旧缓存与新页面混用。
- 旧政策路径保留同站跳转：国内 `/terms/en/`、`/refund/en/` 转到中文路径；国际 `/terms/`、`/refund/` 转到对应 `/en/` 路径。跳转页保留可点击入口，canonical 指向目标，sitemap 仅收录正式内容页；不跨域携带当前查询参数。
- 国际安装包未发布时，不提供国内安装包作为替代，下载页显示准备中，正式购买不可下单。Test Mode 和已有订单恢复仍可用。

国际安装包完成构建、签名和验收，并上传至受控公开下载地址后，设置地址再构建；文件名和版本必须属于国际产品：

```powershell
$env:CLIPKNIFE_GLOBAL_DOWNLOAD_URL = 'https://downloads.example.test/ClipKnife%20Global_2.8.2_x64-setup.exe'
node scripts/build-regions.cjs global
node scripts/check-regions.cjs
```

上述地址是不可用于生产的示例。脚本检查 HTTPS、产品名和当前版本，但不证明远端文件实际可下载、哈希正确或可安装；上传后仍需核对真实文件、签名和 HTTP 下载，再开放 Creem Live。

## Nginx / 宝塔

不要整体覆盖宝塔现有配置。先受控备份 `nginx -T`，按模板合并到准确站点，并替换证书、站点目录和 include 路径。每台仅启用自己的 `cn.conf` 或 `global.conf`；模板中的 3000 端口代理至本机对应 Bun 服务。

1. 安装与现有 Nginx 匹配的 `ngx_http_geoip2_module`，准备合法取得的 GeoIP2/GeoLite2 国家数据库并定期更新。如使用动态模块，`load_module` 位于配置最外层。
2. 在 `http {}` 中依次 include [geoip2-country.conf](nginx/geoip2-country.conf)、[region-maps.conf](nginx/region-maps.conf)，每份只引入一次。
3. 复制 [home-location.conf](nginx/home-location.conf)、[proxy-api.conf](nginx/proxy-api.conf) 到受控 include 目录。
4. 上海参考 [cn.conf](nginx/cn.conf)，硅谷参考 [global.conf](nginx/global.conf)。证书覆盖 apex/www 和 API 子域；宝塔现有证书续期及 ACME 验证 location 要保留。
5. 执行 `nginx -t`，通过后 reload，再逐项验收，不直接 restart 中断服务。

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

## 上线与回滚

先把两站部署到各自服务器临时目录，在本机 hosts 或受控请求中验证 HTTPS/站内链接/`edition.json`，再原子切换 web root。服务端先更新，再更新客户端，最后开启官网自动选区。未完成国际密钥、组件和安装包验收前保持购买关闭。

发布时须完整使用对应地区目录，不能在旧地区产物上覆盖共用 `docs/`。仅看到 `edition.json` 为 `global` 不能证明页面部署正确：还须直接检查国际站 `/`、`/purchase/`、`/demo/` 的 HTTP 响应 HTML，确认 `lang="en"`、`data-edition="global"`、英文正文及 `clipknife.net` canonical；无需等待 JavaScript 才出现英文。

异常时先关闭首页自动跳转，回退同区上一个官网目录，保留订单、API 和回调；不交换两区数据库、不把 API 的 DNS 指到另一台。DNS、证书、GeoIP 数据库和线上灰度验收均尚未执行。

依据：[Nginx map 官方文档](https://nginx.org/en/docs/http/ngx_http_map_module.html)、[GeoIP2 模块项目文档](https://github.com/leev/ngx_http_geoip2_module)。
