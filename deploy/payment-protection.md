# 官网与 API 支付限流部署

适用于上海 `clipknife.cn` / `api.clipknife.cn` 和硅谷 `clipknife.net` / `api.clipknife.net`：每区一个 Bun 实例，访客直接连接本机宝塔 Nginx，没有 CDN/WAF。两区分别维护配额；每区官网与 API 域共享同一来源配额。代码交付不代表已修改生产服务器。

## 先核对服务端

更新配套服务端，在现有受保护环境文件补充以下三项；保留已有密钥、数据库、地区和 `PORT`：

```dotenv
BIND_HOST=127.0.0.1
TRUST_PROXY=true
TRUSTED_PROXY_IPS=127.0.0.1,::1
```

重启后用 `ss -lntp` 核对只监听 `127.0.0.1:实际端口`。若现有端口是 5667，继续使用 5667，`proxy-api.conf` 的示例 3000 也要改成 5667。防火墙不开放 Bun 端口，访客通过 HTTPS 站点访问。

`proxy-api.conf` 已使用 `$remote_addr` 覆盖 `X-Forwarded-For` 和 `X-Real-IP`，不能改为追加浏览器提供的地址链。当前直连部署不要启用信任任意来源的 `real_ip_header` / `set_real_ip_from`。若以后接入 CDN、多级代理或多个 Bun 实例，必须重新设计可信来源及共享配额。

## 增量合并宝塔配置

先在受保护位置保存当前站点、Nginx 主配置与程序的回滚副本。不要把含内部路径和配置的 `nginx -T` 输出公开粘贴，也不要覆盖宝塔整份配置。

1. 将 `nginx/payment-limits.conf`、`nginx/payment-protection.conf`、`nginx/payment-locations.conf` 与已有的 `proxy-api.conf` 放进同一受控目录。模板使用 `/etc/nginx/clipknife/`；若使用宝塔自定目录，统一替换全部 include 路径。
2. 在 Nginx 主配置的 `http {}` 中，所有站点 `server {}` 之前仅添加一次：

   ```nginx
   include /etc/nginx/clipknife/payment-limits.conf;
   ```

   `map` 和 `limit_req_zone` 不能放在宝塔单站的 `server {}` 内。已启用 GeoIP 时保留原有 maps；没有 GeoIP 也可独立使用支付限流。
3. 在**官网与 API 域两个 HTTPS `server {}`** 分别添加：

   ```nginx
   include /etc/nginx/clipknife/payment-locations.conf;
   ```

   删除被替代的旧 `location ^~ /api/payments/` 或同路径精确 location，防止重复定义。保留原有首页选区、静态资源、`/api/` 或 API 域 `/` 的通用代理，以及证书续期与 ACME 配置。模板 [cn.conf](nginx/cn.conf) 和 [global.conf](nginx/global.conf) 已给出位置。
4. 正常支付 location 不新增 `add_header`，继承原站点安全头。专用 `@clipknife_payment_rate_limited` 定义了自己的响应头，因此 Nginx 旧版不会继承上一层 `add_header`：若原站有 HSTS、CSP 等额外安全头，将原安全头 include 或相同配置一并放进这个 named location；不要删除原站安全头，也不要依赖新版才支持的继承指令。
5. 使用宝塔实际的 Nginx 可执行文件运行 `nginx -t`；全部通过后 reload。宝塔安装通常使用 `/www/server/nginx/sbin/nginx -t`，以实际路径为准。不要在语法失败时重启或覆盖原配置。

## 限流与正文边界

| 请求 | Nginx 限额 | 正文上限 |
| --- | --- | --- |
| `/api/payments` 与 `/api/payments/` 下的买家、未知路径及错误方法 | 每连接来源 IP 10 次/秒，突发 20 次，不排队 | 8 KiB |
| 精确 `POST /api/payments/notify` | 独立回调配额：每来源 IP 20 次/秒，突发 100 次 | 32 KiB |
| 精确 `POST /api/payments/creem/notify` | 与支付宝通知共用回调配额，不占买家额度 | 128 KiB |
| 精确 `GET /api/payments/return` | 不占买家或回调限流额度；该返回页不确认付款，以后端核对为准 | 8 KiB |

精确通知 location 的正文上限对该路径所有方法生效；错误方法仍消耗买家额度并由应用拒绝。路径与方法大小写必须完全匹配才获得豁免。正常回调的原始正文、签名头和方法保持原样，支付成功仍以服务端验签及到账核对为准。

两种共享内存区以 `$binary_remote_addr` 为键；改变 Host、路径、查询参数或伪造转发头不会得到新配额。每区两个域必须使用同一个 `payment-limits.conf` 定义的 zones。只配置官网会留下 API 域的绕过入口。

所有支付正文由 Nginx 缓冲后再代理，读取正文期间连续 10 秒没有数据即超时关闭；这是相邻读取之间的空闲期限，不是总上传时长。Nginx 的买家粗限流之外，配套 Bun 继续按操作、已验证订单和并发实施限额，并用 SQLite 保留创建订单的小时额度。

边缘拒绝返回 429、`Retry-After: 60`、`Cache-Control: private, no-store` 和稳定的 JSON 错误码。`proxy_intercept_errors off` 保留 Bun 原有 429，包括更长的真实等待时间；不能将小时额度的冷却覆盖为 60 秒。后台、客户端签名接口和更新路由不使用这些支付限额。

## 日志与排障

支付 location 及限流错误 location 关闭逐条访问日志，并将本 location 的错误日志定向到 `/dev/null`，避免限流、超大正文或上游错误日志写入原始 IP、带签名的 query 和持续刷盘。其他站点/接口原有日志保持不变，继续配置宝塔或系统日志轮转与磁盘保留上限。支付应用提供不含原始 IP、邮箱、凭证和正文的聚合拒绝日志；业务审计仍按既有规则保留。

若 502，检查本机进程、实际监听端口、代理端口及应用启动日志；不要临时开启包含支付 URL/正文的公开日志。若所有买家得到来源不可用错误，检查上述三项环境变量和 Nginx 覆盖头，不要改为信任任意转发头或对公网开放 Bun。

## 发布、验证与回滚

依次发布配套服务端、完整地区官网、Nginx 增量配置。国内上传 `.cache/regions/cn/` 的内容，国际上传 `docs-global/` 的内容；官网完整验证脚本会生成两套产物。实际目录与本区授权数据库保持不变。

reload 后逐区检查目录、正常创建订单、原凭证恢复、收银台跳转与查询。测试环境验证回调重试和重复通知，冷却结束后能继续且不丢失原订单。使用隔离本地服务执行压力检查，不对生产支付网关连续造单或刷请求。

本仓库的实际代理测试只监听 loopback，使用临时配置和伪后端，结束后关闭自身 Nginx 并删除测试目录：

```powershell
$env:CLIPKNIFE_NGINX = 'C:\tools\nginx\nginx.exe'
node --test tests/nginx-payments.test.cjs tests/regions.test.cjs
```

Linux 可用 `CLIPKNIFE_NGINX=/实际路径/nginx node --test tests/nginx-payments.test.cjs tests/regions.test.cjs`。未设置变量时真实 Nginx 用例明确跳过，不算代理验证通过。测试执行 `nginx -t` 和真实 HTTP 请求，覆盖两个地区的官网/API 域共享配额、未知路径、伪造来源头、合法/错误方法回调、正文边界、慢请求、上游冷却保留、非支付路由和首页选区。测试不连接支付宝/Creem，不验证生产 TLS、GeoIP 数据库或防火墙，也不启动浏览器实例。

回滚时恢复上一套匹配的程序、官网和 Nginx 配置，仍先 `nginx -t` 后 reload；保留数据库、密钥、已有订单和回调代理。不要清库、手改订单状态或交换两区数据。此方案抑制单来源滥用，不替代云端流量清洗。

配置语义依据：[Nginx 请求限流](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)、[正文限制与超时](https://nginx.org/en/docs/http/ngx_http_core_module.html)、[响应头继承](https://nginx.org/en/docs/http/ngx_http_headers_module.html)、[代理错误处理](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)。
