# 首页宽度与辅助链接修正（2026-11-09）

本次根据用户截图修复首页首屏的系统要求、隐私链接与下载按钮贴合的问题，并统一首页主体宽度。

- 改前原生测量：通常内容宽 1232px，对比区内容宽 1376px；辅助链接与下载按钮间距 0px，链接高度 19.5px。
- 改后：宽屏下首页 12 处主体容器的实际内容宽均为 1440px，头部、首屏、正文各区和页脚共用对齐线；窄屏保留自适应边距。
- 辅助链接使用中性细边框和 36px 点击区，允许换行；与主要下载操作间距 24px，保留悬停、按下与键盘焦点。
- GEO 页面内容、链接地址、下载版本与结构化数据未改动。

## 验证

- 在改样式前运行新增的原生布局检查，实际复现宽度及间距问题；修复后通过。
- 中英文各验证 1920、1440、1280、1024、768、390 六档宽度；另检查桌面/窄屏页脚和减少动态效果，共 15 组、135 项运行态断言通过。
- 目视检查首屏链接、按钮、导航、图文比例、英文换行及移动端布局。使用隔离 Wry/WebView2 与本地 HTTP，未使用浏览器实例。
- powershell -NoProfile -ExecutionPolicy Bypass -File tests/docs-site.test.ps1：265 项通过，生成内容无漂移，44 页及 1273 处内部引用通过。
- pnpm dlx tailwindcss@3.4.17 -c scripts/tailwind.config.cjs -i scripts/utilities.input.css -o docs/assets/utilities.css --minify：成功；产物仅移除不再使用的 max-w-7xl 规则。Browserslist 旧数据提示不影响本次构建，未升级依赖。
- git diff --check：通过。未推送或部署。

原生回归场景在 scripts/demo-visual/qa.js，使用 layout-home-zh、layout-home-en、layout-footer-zh；沿用 capture.ps1，桌面宽屏建议 Width 1920、Height 1000、Scale 1。完整页面截图仍可能受本机原生合成缓存影响，布局结果同时依据真实元素尺寸与多次截图检查。
