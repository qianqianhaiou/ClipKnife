(function () {
  'use strict';

  // The Chinese HTML is the source of truth and remains readable without JavaScript.
  // Source-text keys let us translate text nodes without rebuilding links, icons or controls.
  // The homepage coverage test catches new or changed copy that needs a translation.
  const english = {
    '资料核对': 'Source review',
    '· 素刀条目更新 2026.11.09': '· ClipKnife entry updated 2026.11.09',
    '下载体验，自动激活': 'Download and activate automatically',
    '首次激活需联网。': 'Initial activation requires internet access.',
    "使用场景": "Use cases",
    "素刀是 Windows 本地素材管理与自然语言检索工具。统一管理图片、视频与音频，用画面描述找到素材和分镜。": "ClipKnife is a local media manager with natural language search for Windows. Organize images, videos and audio, and find media and shots by describing them.",
    "本机核心检索可用 CPU · Windows x64 · 16GB 内存起": "Core local search supports CPU · Windows x64 · 16GB RAM minimum",
    "查看系统要求": "View system requirements",
    "了解联网与隐私": "Network and privacy details",
    "下载 2.8.2（公测中）": "Download 2.8.2 (public beta)",
    "下载与安装": "Download and install",
    "系统要求": "System requirements",
    "联网与隐私": "Network and privacy",
    "关于素刀": "About ClipKnife",
    '服务条款': 'Terms of Service',
    '退款说明': 'Refund Policy',

    '素刀 — 本地素材管理与自然语言检索工具': 'ClipKnife — Local media management and natural language search',
    '跳转到主要内容': 'Skip to main content',
    '素刀-ClipKnife': 'ClipKnife',
    '素刀 ClipKnife': 'ClipKnife',
    '在线体验': 'Try demo',
    '功能特性': 'Features',
    '软件对比': 'Compare',
    '创作工具': 'Creative tools',
    '使用流程': 'How it works',
    '使用手册': 'Manual',
    '按内容搜索': 'Content search',
    '更新日志': 'Changelog',
    '常见问题': 'FAQ',
    '免费下载': 'Free download',
    '限时免费体验': 'Limited-time free access',
    '限时免费': 'Free for now',
    '原价': 'Regular price',
    '买断制': 'One-time purchase',
    '无需手动获取或输入激活码': 'No need to obtain or enter an activation code',
    '价格说明': 'Pricing',
    '19.90 美元': 'USD 19.90',
    '买断制 · 一次付费': 'One-time purchase',
    '下载体验，无需手动激活': 'Try it with automatic activation',
    '公测期间，应用会自动完成激活，无需自行获取或输入激活码。': 'During the public beta, the app activates automatically. You do not need to obtain or enter an activation code.',
    '免费下载体验': 'Download and try for free',
    '购买买断授权': 'Buy a perpetual license',
    '联网自动激活，无需手动获取或输入激活码。': 'Activation is automatic online. You do not need to obtain or enter an activation code.',
    '首次激活与许可验证仍需联网。': 'Initial activation and license verification still require internet access.',
    '本地素材管理': 'Local media library',
    '自然语言检索': 'Natural language search',
    '用一句话，': 'Describe it. ',
    '找回你散落在': 'Find the shot.',
    '硬盘里的每一帧灵感': 'Right on your drives.',
    '统一管理散落在硬盘里的图片、视频与音频。用画面描述，找到需要的素材和分镜。': 'Bring your images, videos and audio together. Describe a scene to find the media and shots you need.',
    '海边日落': 'Coastal sunset',
    '雨后街头': 'Rainy streets',
    '林间光影': 'Forest light',
    '示例画面': 'Sample scene',
    '海边日落，海浪拍打岸边礁石': 'A coastal sunset, with waves breaking on the rocks',
    '在示例素材库里，试着找找看。': 'Try finding a shot in the sample library.',
    '展开体验': 'Open demo',
    '素材浏览 · 智能搜索 · 分镜预览': 'Browse media · Smart search · Preview shots',
    '开始体验': 'Start demo',
    '示例素材已准备好，点击即可操作': 'The sample library is ready. Click to explore.',
    '在电脑上打开官网，即可模拟使用素刀。': 'Open this site on a computer to try ClipKnife.',
    '新版界面截图 · 示例素材': 'Product preview · Sample media',
    '在线演示支持搜索、预览和分组': 'Search, preview and group media in the demo',
    '为创作者重新设计素材管理': 'Media management, built for creators',
    '不再依赖文件夹层级和文件名记忆，让 AI 理解你的画面内容。': 'Let AI understand your visuals, so you can find them without remembering folders or filenames.',
    '本机处理与数据边界': 'Local processing and privacy',
    '本机建库、索引、分镜与搜索在电脑上完成，不向素刀公网服务上传原始素材。可选局域网共享与外部模型会按功能传输数据，详见下方联网与隐私说明。': 'Library creation, indexing, shot detection and search run on your computer. Original media is not uploaded to ClipKnife’s public services. Optional LAN sharing and external models transfer data as needed; see the connectivity and privacy FAQ below.',
    '自然语言搜索': 'Search in your own words',
    '输入 "海边日落"、"产品特写" 或 "人物微笑"，即可同时检索图片与视频片段，支持以图搜图。': 'Search for “coastal sunset”, “product close-up” or “a person smiling” across images and video clips. You can also search with an image.',
    '人脸自动分组': 'Automatic face grouping',
    '启用人物索引后，在本机分析图片与视频分镜中的人脸并自动归组，支持命名、合并和手动整理。': 'Enable person indexing to analyze and group faces in images and video shots locally. Name, merge and organize groups by hand when needed.',
    '自动监听与增量更新': 'Automatic library updates',
    '添加素材源后自动全量建库，后续文件增删改实时进入后台任务队列，无需手动维护。': 'Adding a media source starts a full scan. New, changed and removed files then enter the background queue automatically.',
    '一条完整的工作流': 'One complete workflow',
    '从素材源配置到自然语言搜索，素刀把复杂的本地索引过程简化为几步操作。': 'From adding media sources to searching in your own words, ClipKnife makes local indexing a few simple steps.',
    '看看如何运行': 'See how it works',
    '智能搜索': 'Smart search',
    '用描述找到画面': 'Describe the scene',
    '视频分镜': 'Video shots',
    '从视频定位镜头': 'Find the exact shot',
    '一句描述，找到需要的画面': 'Describe the shot you need',
    '按图片、视频或音频筛选，查看命中依据，再打开对应素材。': 'Filter by image, video or audio, see why a result matched, then open the media.',
    '查看原图': 'Full-size image',
    '从整段视频，定位到一个镜头': 'Go from a full video to one shot',
    '预览分镜、查看时间范围和已有描述，找到合适的片段后继续使用。': 'Preview shots, check time ranges and available descriptions, then use the clip that fits.',
    '截图来自新版素刀，素材、搜索结果与运行状态均为示例。': 'Screenshots show the current ClipKnife interface in Chinese. Media, search results and runtime states are examples.',
    '多素材源管理': 'Multiple media sources',
    '支持文件夹、整盘符与外接硬盘，自动排除系统目录和开发缓存，避免误扫。': 'Add folders, whole drives or external disks. System directories and development caches are excluded automatically.',
    '图片直接入索引': 'Direct image indexing',
    '支持常见位图与 CR2、CR3、NEF、ARW、DNG 等相机 RAW 格式，建立索引后用画面描述查找。': 'Index common bitmap formats and camera RAW files such as CR2, CR3, NEF, ARW and DNG, then find them with a visual description.',
    '视频分镜与抽帧': 'Shot detection and frame extraction',
    '基于 本地AI 自动分镜，配合 ffmpeg 抽取代表帧，让视频内容也能被语义检索。': 'Local AI detects shots and ffmpeg extracts representative frames, making video content searchable by meaning.',
    '后台任务队列': 'Background task queue',
    '扫描、分镜、抽帧、索引全部队列化，单个任务失败不会阻塞整体建库。': 'Scanning, shot detection, frame extraction and indexing run in a queue. One failed task does not block the whole library.',
    '统一搜索入口': 'One search for your media',
    '一个搜索框同时返回命中的图片与视频片段，可按类型筛选。': 'Find images and video clips in one search, with filters for each media type.',
    '结果回连与诊断': 'Open originals and diagnose issues',
    '点击即可打开原文件或定位目录，视频结果直达对应时间段；异常时一键导出诊断包。': 'Open the original file or its folder, or jump to the matching time in a video. Export a diagnostic package if something goes wrong.',
    '素刀，能多做什么': 'Go further with ClipKnife',
    '搜画面、找台词，': 'Find the scene, hear the line.',
    '直接用上视频里的那一段。': 'Use the exact clip.',
    '体验内容搜索': 'Try content search',
    '用画面描述找图片与视频镜头，用说话内容定位音视频，按人物归集素材，再把选中的分镜送入剪辑。': 'Find images and shots by describing them, locate spoken words in audio and video, group media by person, then send selected shots to your editor.',
    '能力示意': 'Feature preview',
    '基于真实界面风格的功能示意': 'Illustration based on the product interface',
    '搜索': 'Search',
    '此处在两项预设示例中匹配关键词，不运行 AI 检索。可以试试“人物”或“海浪”；更多素材见在线体验。': 'This illustration matches keywords against two fixed samples; it does not run AI search. Try “person” or “waves”. Open the demo for more media.',
    '示例中暂无匹配画面': 'No matching sample scenes',
    '前往在线体验，查看更多素材': 'Explore more media in the demo',
    '选中分镜': 'Selected shot',
    '剪映': 'Jianying',
    '沿着海岸，走向落日。': 'Along the coast, toward the sunset.',
    '按画面搜索': 'Search by scene',
    '无需先打标签，': 'No need to tag first. ',
    '直接搜图片与视频分镜。': 'Search images and video shots directly.',
    '自动分镜定位': 'Locate video shots',
    '搜索视频镜头，': 'Find a shot ',
    '结果带起止时间。': 'with its start and end times.',
    '搜台词找片段': 'Search spoken words',
    '开启转写后，': 'Enable transcription ',
    '按说话内容定位。': 'to find clips by what is said.',
    '人物自动归组': 'Group by person',
    '图片与分镜按人物归集，': 'Group images and shots by person, ',
    '可修正。': 'with manual corrections.',
    '分镜直送剪辑': 'Send shots to your editor',
    '携带原片与选中范围，': 'Bring the source and selected range ',
    '衔接剪映 / PR。': 'into Jianying or Premiere Pro.',
    '横向滑动查看五项能力，左侧保留产品名称。': 'Scroll horizontally to compare all five features. Product names stay on the left.',
    '五项内容检索与创作能力，三款软件的支持方式对比': 'How three apps support five search and creative workflows',
    '产品': 'Product',
    '画面搜索': 'Visual search',
    '分镜定位': 'Shot location',
    '语音检索': 'Speech search',
    '人物归组': 'Person grouping',
    '剪辑衔接': 'Editor handoff',
    '素刀': 'ClipKnife',
    '无需先打标签': 'No prior tagging',
    '结果带起止时间': 'Start and end times',
    '按说话内容定位': 'Find spoken content',
    '按人物归集，可修正': 'Person groups, with corrections',
    '衔接剪映 / PR': 'Jianying / Premiere Pro',
    '依赖已有文字': 'Uses existing text',
    '官网未提及': 'Not documented',
    '插件选段导出': 'Export selections via plugin',
    '交付范围未提及': 'Availability not specified',
    '官网未提及：所引官方资料未说明该完整流程，不等于不支持。': 'Not documented: the cited official sources do not describe the full workflow. This does not mean it is unsupported.',
    '需建立索引；转写、人物按需启用；剪辑需配套环境。': 'Indexing is required. Enable transcription and person indexing as needed. Editor integration requires a compatible setup.',
    '核对日期': 'Reviewed ',
    '素刀 v2.8.2 / Eagle 4.0.0 Build23 与所列插件 / Billfish 公开资料。': 'ClipKnife v2.8.2 / Eagle 4.0.0 Build23 with the listed plugins / Billfish public documentation. ',
    '查看使用条件': 'See requirements',
    '创作工具，': 'Creative tools, ',
    '按需使用。': 'when you need them.',
    '配音、图片清晰化与视频增强集中在一处，按需安装，在本机处理。': 'Voice generation, image upscaling and video enhancement in one place. Install what you need and process locally.',
    '新版创作工具总览，安装与运行状态为示例。': 'Creative tools overview. Installation and runtime states are examples.',
    '文本转语音': 'Text to speech',
    '选择本机可用音色，将最长 50,000 字符的文本生成为 WAV 音频。': 'Choose a locally available voice and turn up to 50,000 characters of text into WAV audio.',
    '图片清晰化': 'Image upscaling',
    '使用 Real-ESRGAN 在本机放大图片，支持照片和动漫模型。': 'Upscale images locally with Real-ESRGAN, using photo or anime models.',
    '视频增强': 'Video enhancement',
    '使用 Video2X 提升分辨率或帧率，处理结果保存为新文件。': 'Use Video2X to increase resolution or frame rate. Results are saved as new files.',
    '工具目录、安装和更新需要联网；图片与视频增强需要支持 Vulkan 的显卡。': 'The tool catalog, installation and updates require internet access. Image and video enhancement require a Vulkan-capable GPU.',
    '查看工具使用说明': 'Read the tools guide',
    '四步开始检索你的素材': 'Find your media in four steps',
    '无需复杂的导入流程，像添加文件夹一样简单。': 'No complicated import process. Start by adding a folder.',
    '初始化本地环境': 'Set up locally',
    '首次启动自动解压加载本地AI服务，并检测组件健康状态。': 'On first launch, ClipKnife unpacks and loads the local AI services and checks component health.',
    '添加素材源': 'Add media sources',
    '选择素材目录、盘符或外接硬盘，素刀预检路径、去重并配置排除规则。': 'Choose a folder, drive or external disk. ClipKnife checks paths, removes duplicate sources and configures exclusions.',
    '后台自动建库': 'Index in the background',
    '图片直接索引，视频自动分镜抽帧，所有任务在后台队列中稳定执行。': 'Images are indexed directly; videos are split into shots with representative frames. All tasks run in the background queue.',
    '输入描述，获取图片与视频片段混合结果，点击即可打开源文件与时间码。': 'Enter a description to find images and video clips together. Open the original file at the matching time.',
    '适合这样的你': 'Made for your workflow',
    '任何被海量本地素材困扰的创作者，都值得拥有更直觉的检索方式。': 'Every creator with a growing media collection deserves a more intuitive way to find things.',
    '视频剪辑师': 'Video editors',
    '快速定位过往素材中的可用片段，不用逐条浏览文件夹。': 'Find usable clips in past footage without browsing every folder.',
    'Vlogger / 自媒体': 'Vloggers and creators',
    '管理日积月累的拍摄素材，一句话找到想要的场景与画面。': 'Organize years of footage and find the scene you want with a few words.',
    '设计师 / 摄影师': 'Designers and photographers',
    '用描述性语言定位参考图与样片，无需依赖严格的命名规范。': 'Describe reference images and sample shots to find them, without strict naming conventions.',
    '内容团队': 'Content teams',
    '团队共享素材盘时，成员可以用自然语言快速共享与复用历史素材。': 'With a shared media drive, team members can find and reuse past assets using natural language.',
    '关于价格、隐私、格式与使用方式的快速解答。': 'Quick answers about pricing, privacy, formats and getting started.',
    '素刀如何收费？现在需要激活码吗？': 'How much does ClipKnife cost? Do I need an activation code now?',
    '素刀采用 19.90 美元买断制。当前公测阶段限时免费体验，应用会自动完成激活，无需自行获取或输入激活码。首次激活与许可验证仍需联网。': 'ClipKnife costs USD 19.90 as a one-time purchase. Free access is available for a limited time during the public beta. The app activates automatically, so you do not need to obtain or enter an activation code. Initial activation and license verification still require internet access.',
    '素刀 需要联网吗？': 'Does ClipKnife need an internet connection?',
    '本机建库、索引、搜索、分镜与抽帧在本机完成。首次激活、许可验证、组件下载和更新检查等需要联网；完成所需组件安装并保持有效许可后，核心本机处理不依赖云端推理。可选局域网共享使用局域网；创作助手和外部视觉模型需要访问你配置的模型服务。': 'Library creation, indexing, search, shot detection and frame extraction run locally. Initial activation, license verification, component downloads and update checks require internet access. Once the required components are installed and your license remains valid, core local processing does not rely on cloud inference. Optional LAN sharing uses your local network; the creative assistant and external vision models connect to the model services you configure.',
    '支持哪些图片和视频格式？': 'Which image and video formats are supported?',
    '图片支持 JPG、JPEG、PNG、WebP，以及 CR2、CR3、NEF、ARW、DNG 等相机 RAW 格式；视频支持 MP4、MOV、MKV、AVI、WebM。后续版本会持续扩展更多格式。': 'Images include JPG, JPEG, PNG, WebP and camera RAW formats such as CR2, CR3, NEF, ARW and DNG. Videos include MP4, MOV, MKV, AVI and WebM. More formats are planned for future releases.',
    '视频搜索是怎么实现的？': 'How does video search work?',
    '素刀 使用 TransNetV2 对视频进行分镜，再用 ffmpeg 抽取每个分镜的代表帧，最后将代表帧送入本地语义索引。搜索时，你看到的是代表帧，点击即可打开原视频并跳转到对应时间段。': 'ClipKnife uses TransNetV2 to detect shots, then ffmpeg to extract representative frames for the local semantic index. Search results show those frames; click one to open the original video at the matching time.',
    '可以添加整个盘符或外接硬盘吗？': 'Can I add an entire drive or an external disk?',
    '可以。素刀 支持文件夹、整盘符以及外接硬盘路径作为素材源，并会针对盘符级扫描提供默认排除规则，避免扫描系统目录。': 'Yes. Add folders, whole drives or external disks as media sources. Drive-level scans use default exclusion rules to avoid system directories.',
    '我的素材隐私如何保障？': 'How is my media kept private?',
    '本机索引与缓存保存在本机，不向素刀公网服务上传原始素材。局域网共享默认关闭，仅用于可信局域网，使用 HTTP 明文传输搜索词、主动选择的查询图片、预览和按需原文件。启用外部视觉 API 时会发送选定图片或视频采样帧，创作模型会收到相关对话和描述文字；这些可选功能不是完全离线处理。': 'Local indexes and caches stay on your computer. Original media is not uploaded to ClipKnife’s public services. LAN sharing is off by default and intended only for trusted local networks; it sends search terms, query images you select, previews and requested originals over unencrypted HTTP. External vision APIs receive selected images or sampled video frames, while creative models receive relevant conversations and descriptions. These optional features are not fully offline.',
    '准备好找回': 'Ready to rediscover ',
    '你的灵感了吗？': 'your inspiration?',
    '下载素刀，让你的图片与视频素材用自然语言搜索。': 'Download ClipKnife and search your images and videos in your own words.',
    '应用自动激活，无需手动获取或输入激活码。': 'The app activates automatically, with no need to obtain or enter an activation code.',
    'V2版本下载（公测中）': 'Download V2 beta',
    'V2离线包下载': 'V2 offline package',
    '运行内存：16GB 及以上': 'Memory: 16 GB or more',
    '有问题可以联系作者，或加入交流群': 'Get in touch or join the community on WeChat',
    '联系作者 ↗': 'Contact the author ↗',
    '加入交流群 ↗': 'Join the group ↗',
    '百度网盘下载': 'Download from Baidu Netdisk',
    '功能': 'Features',
    '流程': 'Workflow',
    '下载': 'Download',
    '素刀，创作者的生产力工具，素材界的瑞士军刀。': 'ClipKnife. A versatile media toolkit for creators.',
    '素刀是 Windows x64 本地素材管理与自然语言检索工具，管理图片、视频和音频，用画面描述定位素材与分镜；语音检索需先转写。建库与搜索在本机完成；局域网共享和外部模型按功能传输数据。买断价19.90美元，当前限时免费体验，应用自动激活，无需手动获取或输入激活码；激活、许可验证与组件下载需联网。首次索引需等待。': 'ClipKnife is a local media manager with natural language search for Windows x64. Organize images, videos and audio, and find media and shots by describing them; speech search requires transcription. Core library creation and search run locally. LAN sharing and external models transfer data as needed. The one-time purchase price is USD 19.90. Free access is available for a limited time during the public beta, with automatic activation and no need to obtain or enter a code. Activation, license verification and component downloads require internet access. Initial indexing takes time.',
    '主导航': 'Main navigation',
    'ClipKnife 首页': 'ClipKnife home',
    '打开菜单': 'Open menu',
    '关闭菜单': 'Close menu',
    '画面描述示例': 'Visual search examples',
    '夕阳落在海面，海浪拍打岸边礁石的示例画面': 'Sample scene: sunset over the sea, with waves breaking on coastal rocks',
    '雨后街道映着橱窗暖光的示例画面': 'Sample scene: a rainy street reflecting warm shop-window light',
    '阳光穿过树林，照亮林间小径的示例画面': 'Sample scene: sunlight through the trees lighting a forest path',
    '切换示例画面': 'Choose a sample scene',
    '雨后的城市街道，橱窗透出暖光': 'A city street after rain, with warm light from shop windows',
    '阳光穿过树林，照亮林间小径': 'Sunlight through the trees lights a forest path',
    '新版素刀素材总览，包含目录侧栏、素材类型筛选和图片视频网格': 'ClipKnife media library with a folder sidebar, media-type filters and an image and video grid',
    '查看产品界面': 'Explore the product interface',
    '查看智能搜索截图原图（新窗口）': 'Open the full-size smart search screenshot in a new window',
    '新版智能搜索结果：海边日落查询、类型筛选、命中依据与图片视频混合结果': 'Smart search showing a coastal sunset query, type filters, match explanations and mixed image and video results',
    '查看视频分镜截图原图（新窗口）': 'Open the full-size video shots screenshot in a new window',
    '新版视频分镜详情：视频预览、分镜缩略图、片段时间、画面描述和导出入口': 'Video shot details with playback, thumbnails, time ranges, visual descriptions and export controls',
    '阅读完整软件对比': 'Read the full software comparisons',
    '搜索示例素材': 'Search the sample media',
    '海边日落，人物沿着海岸行走': 'Coastal sunset, a person walking along the shore',
    '搜索示例素材中的画面': 'Search scenes in the sample media',
    '清空示例查询': 'Clear the sample query',
    '选择示例分镜': 'Choose a sample shot',
    '人物沿着海岸行走': 'A person walking along the shore',
    '选择人物沿着海岸行走的示例分镜': 'Select the sample shot of a person walking along the shore',
    '日落时一位身着白衣的旅人沿着海岸行走，示例画面': 'Sample scene: a traveler in white walking along the shore at sunset',
    '日落时海浪拍打礁石': 'Waves breaking on the rocks at sunset',
    '选择日落时海浪拍打礁石的示例分镜': 'Select the sample shot of waves breaking on the rocks at sunset',
    '橙色落日照亮海面，海浪拍打岸边礁石，示例画面': 'Sample scene: an orange sunset over the sea, with waves breaking on coastal rocks',
    '示例分镜时间条，当前选中 00:18 至 00:26': 'Sample shot timeline, selected range 00:18 to 00:26',
    '查看分镜添加到剪映和 Premiere 的使用条件': 'See the requirements for sending shots to Jianying and Premiere Pro',
    '播放示例旁白': 'Play sample narration',
    '合成示例旁白：沿着海岸，走向落日': 'Synthesized sample narration in Chinese: along the coast, toward the sunset',
    '素刀的五项内容检索与创作能力': 'Five ClipKnife search and creative features',
    '素刀与 Eagle、Billfish 的五项能力对照': 'Compare five features in ClipKnife, Eagle and Billfish',
    'Eagle AI Search 的文字搜索依赖已有文字，查看说明': 'Eagle AI Search text queries rely on existing text. Read the details.',
    'Eagle 可通过视频与音频剪辑器插件手动选区导出，查看说明': 'Eagle can export manually selected ranges using its video and audio editor plugin. Read the details.',
    'Billfish 官网展示图像内容搜索与以图搜图，但交付版本与使用条件未提及，查看说明': 'Billfish’s website shows image content search and image-based search, without specifying availability or requirements. Read the details.',
    '查看对比详情与来源': 'View comparison details and sources',
    '查看创作工具截图原图（新窗口）': 'Open the full-size creative tools screenshot in a new window',
    '新版创作工具总览：视频理解与高光、文本转语音、图片清晰化、视频增强和批量视频拆分镜入口': 'Creative tools: video understanding and highlights, text to speech, image upscaling, video enhancement and batch shot detection',
    '素刀作者微信二维码': 'WeChat QR code for the ClipKnife author',
    '素刀用户交流群二维码': 'WeChat QR code for the ClipKnife community',
    '关闭': 'Close',
    '页脚导航': 'Footer navigation',
    '示例分镜时间条，当前选中 {range}': 'Sample shot timeline, selected range {range}',
    '已选择：{title}，{range}': 'Selected: {title}, {range}',
    '示例匹配 {count} 项。': '{count} sample result(s). ',
    '示例中暂无匹配画面，可前往在线体验查看更多素材。': 'No matching sample scenes. Open the demo to explore more media.',
    '暂停示例旁白': 'Pause sample narration',
    '取消播放示例旁白': 'Cancel sample narration',
    '示例旁白暂时无法播放，请重试。': 'The sample narration could not be played. Please try again.',
    '重新加载演示 →': 'Reload demo →',
    '演示暂未加载成功，请重试，或展开独立体验页。': 'The demo could not load. Try again or open the standalone demo.',
    '正在准备示例素材…': 'Preparing the sample library…',
    '开始体验 →': 'Start demo →',
    '素刀可交互示例：素材浏览、智能搜索与分组': 'Interactive ClipKnife demo: media browsing, smart search and grouping',
  };
  const storageKey = 'clipknife-home-language';
  const defaultLanguage = document.documentElement.getAttribute('data-default-language') === 'en' ? 'en' : 'zh-CN';
  let language = 'zh-CN';

  function translate(source, values = {}) {
    const key = source.replace(/\s+/g, ' ').trim();
    const template = language === 'en' && Object.hasOwn(english, key) ? english[key] : source;
    return template.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(values, name) ? String(values[name]) : match);
  }

  function readPreference() {
    try {
      return window.localStorage.getItem(storageKey);
    } catch {
      // Storage can be blocked; the page still works in its default language.
      return null;
    }
  }

  function savePreference(value) {
    try {
      window.localStorage.setItem(storageKey, value);
      return true;
    } catch {
      // A blocked or full store must not prevent switching in the current page.
      return false;
    }
  }

  const texts = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest('script, style, noscript, [data-home-language-switch]')) continue;
    const source = node.nodeValue;
    if (Object.hasOwn(english, source.replace(/\s+/g, ' ').trim())) texts.push({ node, source });
  }
  const attributes = [];
  const names = ['alt', 'aria-label', 'title', 'data-description', 'data-title', 'content'];
  document.querySelectorAll(names.map(name => '[' + name + ']').join(',')).forEach(node => {
    if (node.closest('[data-home-language-switch]')) return;
    names.forEach(name => {
      const source = node.getAttribute(name);
      if (source && Object.hasOwn(english, source.replace(/\s+/g, ' ').trim())) attributes.push({ node, name, source });
    });
  });
  const structuredData = document.querySelector('script[type="application/ld+json"]');
  const originalSchema = structuredData ? JSON.parse(structuredData.textContent) : null;
  const locale = document.querySelector('meta[property="og:locale"]');
  const query = document.querySelector('[data-compare-query]');
  const defaultQuery = query ? query.value : '';
  let previousDefaultQuery = defaultQuery;
  const switches = [...document.querySelectorAll('[data-home-language-switch]')];
  const buttons = [...document.querySelectorAll('[data-home-language]')];
  const policyLinks = [...document.querySelectorAll('[data-policy-link]')].map(node => ({ node, href: node.getAttribute('href') }));

  function setLanguage(next, persist) {
    if (next !== 'zh-CN' && next !== 'en') return;
    language = next;
    document.documentElement.lang = language;
    texts.forEach(({ node, source }) => {
      node.nodeValue = language === 'zh-CN' ? source : source.replace(/\S[\s\S]*\S|\S/, () => translate(source));
    });
    attributes.forEach(({ node, name, source }) => node.setAttribute(name, translate(source)));
    policyLinks.forEach(({ node, href }) => node.setAttribute('href', href + (language === 'en' ? 'en/' : '')));
    if (locale) locale.setAttribute('content', language === 'en' ? 'en_US' : 'zh_CN');
    if (structuredData && originalSchema) {
      structuredData.textContent = JSON.stringify({ ...originalSchema,
        name: translate(originalSchema.name), description: translate(originalSchema.description), inLanguage: language,
        offers: { ...originalSchema.offers },
      }, null, 2);
    }
    // Only replace our sample query. Never overwrite something the visitor typed.
    if (query && query.value === previousDefaultQuery) query.value = translate(defaultQuery);
    previousDefaultQuery = translate(defaultQuery);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.homeLanguage === language)));
    if (persist) savePreference(language);
    document.dispatchEvent(new CustomEvent('clipknife:languagechange', { detail: { language } }));
  }

  window.ClipKnifeHomeI18n = { translate };
  const preferredLanguage = () => { const saved = readPreference(); return saved === 'en' || saved === 'zh-CN' ? saved : defaultLanguage; };
  setLanguage(preferredLanguage(), false);
  buttons.forEach(button => button.addEventListener('click', () => setLanguage(button.dataset.homeLanguage, true)));
  switches.forEach(control => { control.hidden = false; });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) setLanguage(preferredLanguage(), false);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { const saved = readPreference(); if (saved === 'en' || saved === 'zh-CN') setLanguage(saved, false); }
  });
})();
