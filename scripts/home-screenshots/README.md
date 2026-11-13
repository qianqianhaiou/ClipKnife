# 英文首页截图

`docs/assets/screenshots/en/` 的四张 WebP 来自相邻 `clip-knife/` 的真实 React 组件，在独立 Wry / WebView2 宿主中捕获。使用英文应用语言、隔离接口和示例素材，不启动浏览器实例、Bun 服务或真实用户素材库。

示例照片复用 `docs/assets/demo/`。`fixtures.en.json` 只翻译预览夹具中的文件名、目录、搜索词、标签和描述；应用控件使用桌面端现有英文翻译。搜索截图展示图片与视频结果。安装状态、统计和检索结果均为示例，首页保留相应说明。

## 重新截图

需要已安装依赖的相邻 `clip-knife/`、该仓库已构建的 `.cache/settings-ui-review/native-target/debug/settings-visual.exe`、Windows WebView2 和 FFmpeg。无需给静态官网安装依赖。

在本仓库启动一个预览服务，每次只运行一种模式，完成对应截图后停止服务，再切换模式：

```powershell
node scripts/home-screenshots/serve.mjs search
# 或 library、tools；固定监听 127.0.0.1:41387
```

在另一个终端进入 `clip-knife/`，执行当前模式的截图命令：

```powershell
# search
& scripts/search-visual/capture.ps1 -Inspect gallery -Width 1440 -Height 900 -Run website-en-search -DeviceScaleFactor 1
& scripts/search-visual/capture.ps1 -Inspect roaming-video-dialog -Width 1440 -Height 900 -Run website-en-storyboard -DeviceScaleFactor 1
# library
& scripts/material-library-visual/capture.ps1 -Inspect overview -Shell -Photographic -Port 41387 -Width 1440 -Height 900 -Run website-en-library -DeviceScaleFactor 1
# tools
& scripts/settings-visual/capture.ps1 -Tab toolbox-home -Shell -Language en-US -Port 41387 -Width 1440 -Height 1080 -Run website-en-tools
```

Windows 自动化命令按工作区约定使用 `tty: true, login: false`；后台启动使用隐藏窗口。原生截图脚本只关闭自己创建的预览窗口。

检查每张 PNG 及同名 JSON：运行错误和中文残留为空、图片加载成功、DPR 为 1；逐张确认文字、构图与示例内容。语言切换前的原有交互报告不能代替英文截图的目视检查。工具页头图允许局部装饰超出容器，不应裁切正文或按钮。预览依赖 `@ant-design/x` 的动态语法高亮导入会触发 Vite 分析警告，不影响这四个页面的截图。

## 编码与校验

回到本仓库，用以下源文件分别编码为同名目标。保持原始尺寸，使用无损 WebP，不覆盖中文图片：

| 桌面端 `.cache/` 下的 PNG | 英文目标文件 | 尺寸 |
| --- | --- | --- |
| `material-library-ui-review/library-website-en-library.png` | `material-library.webp` | 1440 × 900 |
| `search-ui-review/library-website-en-search.png` | `smart-search.webp` | 1440 × 900 |
| `search-ui-review/library-website-en-storyboard.png` | `video-storyboard.webp` | 1440 × 900 |
| `settings-ui-review/toolbox-home-website-en-tools.png` | `creative-tools.webp` | 1440 × 1080 |

```powershell
ffmpeg -hide_banner -loglevel error -y -i ../clip-knife/.cache/search-ui-review/library-website-en-search.png -c:v libwebp -lossless 1 -compression_level 6 docs/assets/screenshots/en/smart-search.webp
node scripts/image-metadata.cjs --write
node --test tests/home-screenshots.test.cjs tests/home-language.test.cjs tests/static-language.test.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File tests/docs-site.test.ps1
```

图片路径统一在 `docs/assets/home-i18n.js` 中映射；`scripts/render-language.cjs` 也读取该字典，使国际版初始 HTML 及原图链接直接指向英文图。中文站继续使用中文图。`image-dimensions.json` 由上面的元数据脚本生成。

生成后核对 `manifest.json` 中的组件源提交、尺寸和 SHA-256；更新截图时同步记录。PNG、原生报告、预览缓存和地区构建产物留在 `.cache/`，不提交。
