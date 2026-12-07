# ClipKnife (素刀) — local media management and AI search for Windows

[简体中文](./README.md) · **English**

**ClipKnife is a Windows desktop app for finding pictures, video shots and spoken passages in your own media.** It indexes folders where they already live. Describe a scene or supply a reference image to find a shot and its start and end timecodes. Search a transcript to return to an interview quote. You can export the selected range or send it to Jianying or Adobe Premiere Pro.

This is the **official ClipKnife documentation repository on GitHub**. It hosts the website source, user guides, release notes and issue tracker. It does not contain the desktop application source code.

[International download](https://clipknife.net/download/) · [Mainland China download](https://clipknife.cn/download/) · [Interactive demo](https://clipknife.net/demo/) · [Report an issue](https://github.com/qianqianhaiou/ClipKnife/issues)

## Find the right guide

| What you want to do | Where to start |
| --- | --- |
| Set up a library with folders on your PC, removable drives or a NAS | [User manual](https://clipknife.net/manual/) · [Managing multiple drives](https://clipknife.net/scenes/manage-multiple-drives/) |
| Find a shot when you remember the picture but have lost the filename | [Search by visual content](https://clipknife.net/scenes/search-video-content/) · [Find similar images](https://clipknife.net/scenes/find-similar-images/) |
| Find where someone said a line in an interview | [Transcription, matching SRT files and dialogue search](https://clipknife.net/scenes/search-video-dialogue/) |
| Use a shot in the edit | [Send media to Jianying or a Premiere Pro sequence](https://clipknife.net/scenes/send-shots-to-editors/) |
| Search the same NAS library from a second computer | [Pair devices and share a library over a trusted LAN](https://clipknife.net/scenes/share-media-on-lan/) |
| Troubleshoot a task or check a version | [FAQ](https://clipknife.net/faq/) · [Version 2.12.4 release notes](./locales/en/content/changelog/v2.12.4.md) · [Release history](https://clipknife.net/changelog/) |

## Try one folder from a shoot

1. **Add a folder and let it finish indexing.** ClipKnife splits each video into shots and indexes the sampled frames. A large first scan takes time. Plan for the index and thumbnails to use space in addition to your original files.
2. **Use the clue you have.** Try “a person walking on a beach at sunset”, or supply a still with a similar composition. To find someone saying “after the tide goes out”, enable video transcription and process missing transcripts for existing footage. Audio and video transcription have independent switches, both disabled by default.
3. **Play the match in context.** A visual hit gives you a shot range. A dialogue hit takes you to the associated passage. A brief object can fall between sampled frames, and two different shots can look alike. Check the original, then group the result, export a clip or send it to the open timeline.

![ClipKnife demo showing a coastal video, the time range for each shot and the selected shot’s transcript](./docs/assets/screenshots/en/video-storyboard.webp)

## Frequently asked questions

### Where do the original files go? Can I unplug the drive?

The files stay in their original folders. ClipKnife can index local disks, external drives and NAS folders that Windows can read. Keep the source available for playback, export or editor handoff. Exporting a clip creates a separate output file. [Guide to multiple drives](https://clipknife.net/scenes/manage-multiple-drives/)

### What can I edit, and how do I send a shot to the timeline?

The shot detail view provides preview, export and **tag editing only**. It does not offer manual boundary changes, merging, splitting or deleting shots. Groups (formerly Project management) collect media and shots for a project. The separate batch shot tool detects and exports shots automatically. Other tools cover video analysis and highlights, text to speech, image upscaling and video enhancement. [User manual](https://clipknife.net/manual/)

Send one local image, whole video or shot at a time. A shot carries the full source video and its selected range so you can adjust the trim in the editor. Jianying needs the companion draft service and an open draft. The documented builds are 5.9.0.11632 and 11.6.0.14552. Premiere requires Windows Premiere Pro 26.0 or later, ClipKnife Connect 0.2.0 or later, and an active sequence. Version 26.0.0 is the verified Premiere build. The creative assistant can also create or edit Jianying drafts when you configure a model service. [Editor setup and compatibility](https://clipknife.net/scenes/send-shots-to-editors/)

### Which features use the network?

- Local indexing, shot detection, search and transcription keep original media on the device. The trial uses online activation. Online license checks, updates, notifications and component downloads also connect to their services.
- LAN sharing is disabled by default and uses unencrypted HTTP on a trusted local network. Paired devices exchange search text, reference images you submit, previews and original files requested by a reader. The host must stay online with a valid license and accessible media. The client has read-only access.
- An enabled external vision API receives the images or sampled frames you select. A remote creative model receives relevant conversation and description text. [Privacy and connectivity](https://clipknife.net/privacy/en/)

### What do I need, and how much does ClipKnife cost?

ClipKnife runs on **64-bit Windows 10 22H2 or Windows 11 with at least 16 GB of RAM**. Core local search can run on a CPU. Local visual description requires a compatible NVIDIA GPU with at least 4 GB of VRAM (6 GB recommended) and has no CPU inference mode. The current CUDA 13 vision component requires compute capability 7.5 or higher and Windows driver 580.88 or later. Image upscaling and video enhancement need a Vulkan-capable GPU. [Windows requirements](https://clipknife.net/#download) · [Hardware FAQ](https://clipknife.net/faq/#what-hardware-does-local-ai-require)

Each device can claim one free **7-day trial** in each region. The 168 hours run continuously from the first successful claim. Reinstalling, unlinking or switching accounts does not reset eligibility. The official stores listed these one-time prices on December 4, 2026. Orders and licenses are region-specific.

| Edition | One-time price | Official store |
| --- | --- | --- |
| International | **USD 20.00**, paid through Creem | [International store](https://clipknife.net/purchase/) |
| Mainland China | **CNY 49** promotional price, regularly CNY 99, paid through Alipay | [China store](https://clipknife.cn/purchase/) |

## How media tools compare

The differences below matter when you need a design reference, a line from subtitles or a shot you can send to an editor. Features and prices were checked on December 4, 2026.

| Tool and platform | Finding material | File handling and pricing | Source |
| --- | --- | --- | --- |
| ClipKnife · Windows | Find a timecoded shot by text or image, or a passage by locally transcribed dialogue | Indexes original paths. Regional one-time license. | [Visual search](https://clipknife.net/scenes/search-video-content/) |
| Eagle · Windows / macOS | Collect design references, organize by tags, find similar images and preview videos | Copies imports into an Eagle library by default. One-time license. | [Eagle import guide](https://en.eagle.cool/support/article/how-to-import-files-into-eagle-without-copying-the-original-files) |
| Billfish · Windows / macOS | Find design assets by image content, similarity and tags | Supports copying, moving or indexing imports. Free personal option. | [Product site, in Chinese](https://www.billfish.cn/) · [Import comparison, in Chinese](https://clipknife.cn/compare/billfish/) |
| VideoButler (影库管家) · Windows | Search a media collection or jump to a line in attached subtitles | Scans existing media folders. CNY 99 one-time. | [Product manual, in Chinese](http://www.fire-tu.com/help.html) |
| Feiniu Seek · fnOS / NAS | Review NAS project media. The Team plan can locate a visual match at a specific time in a video. | Free personal tier. Team was listed at CNY 299 per year on promotion. | [Features](https://fnnas.cn/seek) · [Plans](https://fnnas.cn/seek-price) |
| ShotAI · Windows / macOS | Find shots by description after AI analysis, then review the source footage | Keeps originals locally. Indexing is billed per minute and search per query. | [Features and pricing](https://www.shotai.io/en#pricing) |

## Feedback and documentation

For a bug report, include the app and Windows versions, steps to reproduce, and what you expected and observed. Redact private paths, credentials and model keys from public attachments. Purchase and license questions can go directly to support. [GitHub Issues](https://github.com/qianqianhaiou/ClipKnife/issues) · [Email support](mailto:support@clipknife.vip)

To work on the documentation, start with the [English source guide](./locales/en/README.md), [English release notes](./locales/en/content/changelog/) or [Chinese manual source](./docs/content/manual.md). The regional deployment guide covers building, publishing and rollback. [Deployment guide (Chinese)](./deploy/README.md)
