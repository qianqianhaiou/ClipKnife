# 素刀 ClipKnife — Windows 本地素材管理与 AI 检索

**简体中文** · [English](./README.en.md)

**素刀（ClipKnife）是一款 Windows 桌面素材管理软件。** 把图片、视频和音频所在的文件夹加入素材库，原文件留在原处。你可以描述画面或提供参考图，找到照片和带起止时间码的视频分镜，也可以按转写后的台词回到采访原声。选好的分镜可导出，或送进剪映、Premiere Pro（PR）的时间线。

这里是素刀的 **GitHub 官方文档仓库**，收录官网源文件、使用手册、常见问题和版本记录，接受问题反馈。本仓库不包含桌面应用源代码。

[国内版下载](https://clipknife.cn/download/) · [国际版下载](https://clipknife.net/download/) · [官网交互演示](https://clipknife.cn/demo/) · [提交问题](https://github.com/qianqianhaiou/ClipKnife/issues)

## 按任务查文档

| 我想做什么 | 从这里开始 |
| --- | --- |
| 第一次建库，素材分散在电脑、移动硬盘和 NAS | [使用手册](https://clipknife.cn/manual/) · [多硬盘素材管理](./docs/content/scenes/manage-multiple-drives.md) |
| 忘了文件名，想按画面搜索素材 | [描述画面找本地视频](https://clipknife.cn/scenes/search-video-content/) · [用参考图找相似镜头](./docs/content/scenes/find-similar-images.md) |
| 记得采访里的一句话，想搜索视频里的台词 | [开启转写、使用同名 SRT 字幕、回听命中时间段](./docs/content/scenes/search-video-dialogue.md) |
| 已经找到分镜，想交给剪辑软件 | [添加到剪映草稿或 PR 活动序列](./docs/content/scenes/send-shots-to-editors.md) |
| 让另一台电脑查找同一份 NAS 素材 | [在可信局域网内配对并共享检索](./docs/content/scenes/share-media-on-lan.md) |
| 任务失败，或想核对某一版的行为 | [常见问题](https://clipknife.cn/faq/) · [2.12.10 版本说明](./docs/content/changelog/v2.12.10.md) · [历次更新](https://clipknife.cn/changelog/) |

## 与其他工具对比

| 工具 | 平台 | 定位 | 与素刀的差异 |
| --- | --- | --- | --- |
| Eagle | Win + Mac | 创意素材总库（图片为主） | Eagle 适合参考/灵感收集；素刀深入视频内部搜镜头、搜台词 |
| 飞牛 Seek | 飞牛 fnOS NAS（x86） | NAS 素材管理与协作审阅 | 飞牛个人版免费，团队版按年订阅，适合团队在 NAS 上管理和审阅素材。素刀面向剪辑师的本地生产素材 |
| ClipSeek | Mac + Win | 本地 AI 视频检索 | 同类竞品；素刀主打分镜时间码直送剪映/PR |
| ClipCatalog | 仅 Windows | 视频素材编目 | ClipCatalog 仅视频不支持照片，$99；素刀 66 元买断且照片+视频混合管理 |

素刀 ClipKnife：Windows 本地视频素材检索，画面语义搜索、以图搜镜头、台词检索、人脸聚类，一键送剪映 / PR，66 元买断。

## 用一个拍摄目录试搜画面和台词

1. **先加一个拍摄文件夹。** 选择这台 Windows 电脑能读取的目录，等任务中心完成扫描、分镜和画面索引。首次处理大库需要时间，索引与缩略图也会占用磁盘空间。
2. **用手里的线索查找。** 如果记得的是“夕阳下有人沿海岸走”，把这句话输入智能搜索，或用一张海岸截图以图搜图。如果记得的是采访里说过的“退潮以后”，开启视频语音转写，对已有素材补建缺失转写后再搜这几个词。音频和视频转写分别控制，默认关闭。
3. **打开命中片段，核对再用。** 分镜结果标明起止时间码，台词结果可以回听上下文。画面搜索基于采样帧，短暂出现的物体可能漏检，相似场景也可能误检。满意的镜头可以加入分组、导出，或发送到已打开的剪辑时间线。

![素刀官网演示中的海岸视频，预览下方显示各分镜的起止时间，右侧显示转写文本](./docs/assets/screenshots/video-storyboard.webp)

## 常见问题

### “素材不搬家”指什么？移动硬盘拔掉以后还能用吗？

素刀引用原路径建库，可以管理本地磁盘、移动硬盘和 Windows 能读取的 NAS 目录。索引和缓存单独保存。播放、导出和送入剪辑软件时，原片所在的磁盘或共享目录仍需可访问。导出的片段会另存为新文件。[素材源与硬盘管理](https://clipknife.cn/scenes/manage-multiple-drives/)

### 分镜能改哪些内容？送进剪映和 PR 要准备什么？

视频详情支持预览、编辑分镜标签和导出，不提供备注编辑、手工调整起止时间、合并、拆分或删除分镜。分组管理（原项目管理）用来归集素材和分镜。工具箱的“批量视频拆分镜”可以自动识别并导出镜头，还提供视频理解与高光、文本转语音、图片清晰化和视频增强。[使用手册](./docs/content/manual.md)

添加到剪映或 PR 时，每次选择一项本地图片、完整视频或分镜。分镜携带原视频和选定范围，可在剪辑软件中继续微调。剪映需配套草稿服务并打开目标草稿，已适配 5.9.0.11632 和 11.6.0.14552。PR 需 Windows 版 Premiere Pro 26.0 及以上、“素刀连接”0.2.0 及以上插件和活动序列，已验证 PR 26.0.0。创作助手另可按对话创建或编辑剪映草稿，需要配置模型服务。[剪映与 PR 对接说明](https://clipknife.cn/scenes/send-shots-to-editors/)

### 哪些工作在本机完成？哪些数据会联网？

- 本机扫描、索引、搜索、分镜和转写不会向素刀公网服务上传原始素材。在线试用需要联网激活，在线许可验证、更新检查、通知和组件下载也会访问网络。
- 局域网共享默认关闭。启用并配对后，搜索词、主动选作查询的图片、预览和按需取用的原文件可在设备间传输。共享使用 HTTP 明文，适用于可信局域网。共享端需保持运行、许可有效且能访问原片，接收端只读。
- 启用外部视觉 API 后，配置的供应商会收到选定图片或视频采样帧。使用远程创作模型时，供应商会收到相关对话和描述文字。[隐私与联网说明](https://clipknife.cn/privacy/)

### 我的电脑能运行吗？怎么试用和购买？

桌面端仅支持 **Windows 10 22H2 或 Windows 11（x64），运行内存至少 16 GB**。本机核心检索可使用 CPU。本地视觉描述需要兼容的 NVIDIA 显卡，至少 4 GB 显存，推荐 6 GB，不提供 CPU 推理。当前 CUDA 13 视觉组件要求计算能力至少 7.5、Windows 驱动至少 580.88。图片清晰化和视频增强需要支持 Vulkan 的显卡。[系统与组件要求](https://clipknife.cn/requirements/)

国内版和国际版分别提供**每台设备一次 7 天免费试用**，从该地区首次成功领取起连续计算 168 小时。应用自动激活，重装、解绑或切换账户不恢复资格。以下地区报价于 2026 年 12 月 9 日核对，订单和授权按地区使用。

| 发行地区 | 一次性授权 | 官方入口 |
| --- | --- | --- |
| 中国大陆 | 限时 **66 元买断** | [国内购买页](https://clipknife.cn/purchase/) |
| 国际 | **USD 20.00**，通过 Creem 付款 | [国际购买页](https://clipknife.net/purchase/) |

## 其他素材工具

以下三款工具的资料核对日期为 2026 年 12 月 4 日。

| 工具与平台 | 查找和使用素材的方式 | 入库与收费 | 资料 |
| --- | --- | --- | --- |
| Billfish · Windows / macOS | 按图像内容、相似度和标签查找设计素材 | 可复制、剪切或索引导入，提供免费个人版 | [产品介绍](https://www.billfish.cn/) · [导入方式对照](https://clipknife.cn/compare/billfish/) |
| 影库管家 VideoButler · Windows | 按描述找媒体，匹配已挂载字幕并跳到台词时间点 | 扫描已有媒体目录，99 元买断 | [产品手册](http://www.fire-tu.com/help.html) |
| ShotAI · Windows / macOS | 对已分析的视频按描述找镜头，回看原片确认 | 原片保留在本机，索引按分钟、搜索按次数计费 | [功能与价格](https://www.shotai.io/zh-cn#pricing) |

视频素材检索与剪辑联动的细节可查阅[选型指南](https://clipknife.cn/guide/video-asset-management/)和官网逐项对比。[Eagle](https://clipknife.cn/compare/eagle/) · [飞牛 Seek](https://clipknife.cn/compare/seek/) · [ClipSeek](https://clipknife.cn/compare/clipseek/) · [ClipCatalog](https://clipknife.cn/compare/clipcatalog/)。

## 反馈与文档维护

报告问题时，请附软件和 Windows 版本、复现步骤、预期和实际结果。公开附件请先遮去私人路径、激活凭据和模型密钥。购买或授权问题可直接联系官方支持。[GitHub Issues](https://github.com/qianqianhaiou/ClipKnife/issues) · [支持邮箱](mailto:support@clipknife.vip)

在 GitHub 内查阅或修正文档，可从[中文手册](./docs/content/manual.md)、[常见问题正文](./docs/content/faq.md)和[英文文档目录](./locales/en/README.md)进入。官网按地区发布，构建和回滚步骤见[地区部署说明](./deploy/README.md)。
