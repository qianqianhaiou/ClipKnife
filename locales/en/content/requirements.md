# ClipKnife system, hardware and component requirements

ClipKnife 2.12.10 runs on **Windows 10 22H2 or Windows 11 x64** with **at least 16 GB of RAM**. Basic image search can use the CPU. GPU and model requirements depend on the optional feature you choose.

## Requirements by feature

| Feature | What you need | What to expect |
| --- | --- | --- |
| Image and video shot search | A completed visual index. Basic image search can use the CPU. | Initial indexing time depends on your media, formats and hardware. Video search uses sampled frames. |
| Speech search | Enable transcription for the media type, install the speech model and pass the device check. | Audio and video have separate switches, both off by default. Approximate and precise timestamps have different requirements. |
| Local visual descriptions | A compatible NVIDIA GPU with at least 4 GB of VRAM, with 6 GB recommended. | This model requires a GPU. Available memory and model settings also affect which configurations can run. |
| CUDA 13 components | NVIDIA compute capability 7.5 or higher and Windows driver 580.88 or later. | Compute capability depends on the GPU hardware. Check the component list in the app. |
| Image upscaling and video enhancement | A Vulkan-capable GPU and the corresponding installed tool. | These tools have their own requirements, separate from CPU search and CUDA components. |
| Jianying and Premiere Pro handoff | A compatible editor, its draft service or plugin, and an open target timeline. | Check the supported builds in the editor handoff guide below. |

Visual search, face indexing, speech and visual descriptions can use different components. Use the devices, install prompts and self-test results shown in Settings to select a matching configuration.

## Choosing a device for transcription

Approximate timestamps locate a passage. Precise timestamps offer word-level timing and require an additional model download. Check download size, disk space and VRAM requirements before installation. Enable the feature after installation and the device check complete.

A computer that meets the RAM requirement can use CPU transcription with approximate timestamps. Processing time depends on the recording and hardware. Precise GPU and experimental modes depend on available memory, components and the device check. A 6 GB GPU still needs to pass that check. [Audio and speech search in the manual](../manual/#9.-audio-and-speech-search)

## Storage and network access

Allow space for originals, models, indexes, thumbnails, temporary files and exports. Check which directory holds the originals before clearing application data. Try a small folder first to estimate how much space your library needs.

Online activation and license checks, component downloads, the tool catalog and updates use the internet. Core local search runs on your computer. [Data transfers for LAN sharing and external models](../privacy/en/)

## Editor compatibility

Supported Jianying builds include 5.9.0.11632 and 11.6.0.14552. Premiere Pro needs the ClipKnife Connect plugin. The verified Windows Premiere Pro version is 26.0.0. Check the requirements before using another build.

[Set up Jianying or Premiere Pro handoff](../scenes/send-shots-to-editors/)

## Checking your own computer

Check the operating system, RAM and available disk space, then choose the features you need. After installation, run the component checks and try a small set of your own media. If a check fails, keep the error message and consult the [FAQ](../faq/).

[Download the Windows edition](../download/) · [Browse use cases](../scenes/)
