# ClipKnife limitations and data handling

Finding a shot in the catalog and playing the original have different requirements. The catalog needs a completed index. Playback needs the source drive. Where your data goes depends on whether you search your own library, connect to a shared one or enable an external model.

## What a search can miss

Visual search uses representative frames from each shot. A logo that flashes between samples can be missed. Two similar-looking frames may show different people or objects. First-time indexing and new footage take time to process. Task Center shows which jobs are waiting or have failed. [How shot search works](../scenes/search-broll-footage/)

Dialogue search needs indexed subtitles or a completed, indexed transcript. Audio and video transcription are independent and off by default. Noise and overlapping speakers can change a word, and approximate timestamps can drift. Face grouping is also off by default. It can split one person across groups or combine look-alikes. A visual match alone cannot establish someone’s identity. Play the original before attributing a quote, naming someone or setting a final cut point. [Dialogue search](../scenes/search-video-dialogue/) · [Face grouping](../scenes/organize-media-by-person/)

## What remains when a drive is unplugged

The index on your PC can still identify the drive, file path and previously indexed shot times. Full playback, clip export and editor handoff require access to the original file. Indexes, thumbnails and models use extra disk space. Recovering lost footage requires a separate backup. Collections store membership references. [Working across drives](../scenes/manage-multiple-drives/)

## What stays local and what leaves the computer

| Action | Where the data goes |
| --- | --- |
| Index a local folder, search it, detect shots or transcribe speech | Processing runs on your computer. These operations keep original media off ClipKnife’s public servers. |
| [Online media search](../manual/#全网素材搜索) | The providers you select receive your search keywords. Previews and downloads also require an internet connection. |
| Activate or validate an online license, check updates and notices, send status reports or download components | The app contacts the relevant online service. An imported perpetual offline license works on its bound device without periodic online checks. |
| Share a library on a LAN | Sharing is read-only and off by default. After pairing, searches send text or a selected query image to the host. Authorized devices can receive previews and download source files on demand. Transfers use unencrypted HTTP on a trusted LAN. Cloud sync and collaborative editing are outside this feature’s scope. |
| Use an external vision model | Once enabled, the configured provider can receive a selected image, one frame at a chosen time or up to three sample frames from a shot, without another prompt. The visual input is limited to those stills. A failed local analysis stays local. |

[Privacy policy](../privacy/en/) · [LAN sharing details](../scenes/share-media-on-lan/)

## Hardware and editor compatibility

ClipKnife runs on Windows 10 22H2 or Windows 11 x64 with at least 16 GB of RAM. Basic image search can run on the CPU. Optional local visual descriptions require a compatible NVIDIA GPU with at least 4 GB of VRAM, with 6 GB recommended. Speech transcription has its own models and device checks. [System requirements](../requirements/)

Jianying handoff supports builds 5.9.0.11632 and 11.6.0.14552. Premiere Pro handoff requires Windows Premiere Pro 26.0 or later and ClipKnife Connect 0.2.0 or later. The verified Premiere version is 26.0.0. The connector adds one local image, video or shot to an existing timeline. For standalone audio or a result from a shared library, import a local file in your editor. Finish the edit there. [Editor handoff guide](../scenes/send-shots-to-editors/)

[Feature definitions](../features/) · [ClipKnife vs Eagle](../compare/eagle/) · [ClipKnife vs ClipCatalog](../compare/clipcatalog/)
