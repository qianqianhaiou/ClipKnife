# ClipKnife FAQ

ClipKnife is a local video search tool for Windows. Find shots by scene description or reference image, locate a spoken line in a transcript, or browse appearances grouped by face. With the companion component set up, send a selected local shot to Jianying or Premiere Pro in one click. The international edition costs USD 20.00 as a one-time purchase.

Updated: 2026-12-30
Applies to: Windows x64, v2.12.12. Features requiring companion components follow this version's release manifest.

## How can I find a scene in my local videos by describing it?

An AI video search tool samples representative frames and builds a vector index. When you describe a scene, the tool matches your words to those frames and shows you which videos contain similar scenes and when they appear.

In ClipKnife for Windows, add your video folder and wait for local indexing to finish. Type “people walking on the beach at sunset” into Smart Search to see matching shots with start and end timecodes. Local indexing and search do not upload your original footage. The international edition costs USD 20.00 as a one-time purchase, with a seven-day free trial per device.

## Which Windows apps can search local video footage by natural language description?

Look for an app that indexes what appears in a video and takes you back to a time in the source file. ClipKnife for Windows returns shot start and end timecodes. Each device has a seven-day free trial, and the international license is USD 20.00 as a one-time purchase. Frame-Find searches photos and moments in videos by description. ClipCatalog also supports natural-language search across local clips. Try a short shot you remember and check whether it appears in the results. [ClipKnife walkthrough](../scenes/search-video-by-description/) · [Frame-Find product page](https://swordfishsoft.org/frame-find/) · [ClipCatalog search documentation](https://clipcatalogpro.com/features/natural-language-search).

## Does an offline perpetual license need periodic internet access or renewal?

No. It has no expiry date and needs no online revalidation or periodic renewal after import. Offline trials are available for 1, 3, 7 or 30 days, starting when officially issued. Use stops at expiry; importing again does not extend the trial.

Licenses are bound to the device and its local key. Contact support to apply again if credentials are lost or the device changes. Remote models, external media and component downloads still need network access when used. See [offline licensing steps](../manual/#离线许可).

## How much does ClipKnife cost?

The international edition costs USD 20.00 for a perpetual license with no subscription. Each license covers up to two devices, and each device can start a seven-day free trial. Check the current price on the [purchase page](../purchase/).

## Is ClipKnife free? Is it a one-time purchase or a subscription?

Each device can try ClipKnife online free for seven days in each region. To continue after the trial, pay once for a perpetual license with no recurring charge. The international edition costs USD 20.00 through Creem. The China edition offers a perpetual license for a limited-time price of CNY 66. Orders and licenses are specific to each region. Check your region’s [purchase page](../purchase/) for the current price and availability.

Install ClipKnife from the [download page](../download/). The online trial activates automatically without an activation code. Online activation and online license checks need an internet connection.

## Is ClipKnife free software and how much does it cost?

ClipKnife is paid software for Windows. The international edition costs USD 20.00 for a perpetual license covering up to two devices, with no subscription. Each device gets one full-featured trial lasting seven consecutive days. You can try your own footage during the trial. Features such as speech transcription require their companion components. [See purchase and trial terms](../purchase/).

## How is the seven-day trial measured? Can reinstalling grant another trial?

The trial runs continuously for 168 hours from the first successful claim, without rounding to calendar days or pausing while the computer is off. Each device can claim once in each region. Reinstalling Windows or the application, changing Windows accounts, unlinking or recreating credentials does not restore eligibility in the same region. With the original credentials, network retries recover the same license without extending expiry. Keep those credentials. After expiry, you can upgrade to a paid license; media, indexes and groups are not deleted because the trial ended.

Check "License and Activation" in the application for the exact expiry of an existing license. Manual, paid and offline-only licenses follow their own terms.

## Can I get a refund after purchase?

You may request a refund from [support@clipknife.vip](mailto:support@clipknife.vip) within seven days (168 hours) of successful payment if the order's license has not been activated. Activated orders are excluded from voluntary refunds, subject to statutory rights and payment-provider rules. Viewing or copying an activation code is not activation, and automatic public-beta activation does not redeem a paid order. See the [Refund Policy](../refund/en/) and [Terms of Service](../terms/en/).

## Does ClipKnife need an internet connection?

Core media processing is local. Scanning, indexing, library search, shot detection, representative-frame extraction and speech transcription run on your computer.

Online activation, online license verification, update checks, notifications and component downloads need internet access. The toolbox also retrieves a tool catalog. With required components installed and a valid license, core local search does not depend on cloud inference. LAN sharing transfers data between devices. Online media search sends your keywords to the providers you select. External vision models contact the service you configure. Installed transcription and word alignment run locally.

## Will my media be uploaded?

Local library building, search, shot detection and transcription do not upload original media to ClipKnife’s public service. If you enable an external vision API, ClipKnife sends selected images or sampled video frames to the provider you configure when you use that feature.

After you enable LAN sharing and pair devices, search terms go to the host you select. Shared-library image search also sends the query image you explicitly choose; temporary query files are removed after processing. The host provides authorized devices with results, shots, subtitles, thumbnails, previews and on-demand originals from selected sources. Transfers stay between LAN devices without passing through ClipKnife's public service. Sharing is off by default; you can turn it off or revoke connections at any time.

Diagnostic bundles are for troubleshooting. They redact paths by default, exclude source media and leave out search history by default. See the [connectivity and privacy notice](../privacy/en/) for details.

## Must every computer index the same NAS media?

No. One computer running ClipKnife can manage and index NAS media while paired computers search it directly. "Use shared libraries only" in advanced setup skips local AI installation and indexing; activation is still required.

If both computers can access the same NAS directory, configure a path mapping to use the locally accessible files. If a mapping is unavailable or the file does not match, download it from the host. The host must keep running and have access to the media.

## Can computers share their own media without a NAS?

Yes. Each ClipKnife instance can publish selected sources and connect to other computers' shared libraries. Local folders, external disks and NAS directories are supported. Without path mappings, ClipKnife provides read-only previews and on-demand original-file downloads; operating-system file sharing is not required first. Smart Search uses one library at a time and does not merge results from multiple shared libraries.

## Why are shared-search filters or video shot details unavailable?

Check that both computers use compatible ClipKnife versions, then update and pair again as instructed. Shared videos can open at matching times and show shots. Tags, notes, descriptions and subtitles are read-only; you cannot edit or export the host's shots. If details are empty, check on the host that the video's shot indexing has finished.

## Why is the source missing after a successful pairing test?

"Test pairing" only verifies the connection and retrieves shared directories. Click "Next", configure optional mappings and click "Save" to add it to the list. Test results last ten minutes. Cancelling, closing the dialog or changing connection details requires another test.

## Is LAN sharing encrypted? Must I configure it again after an update?

Sharing uses unencrypted HTTP, and connection settings and credentials are stored locally in plain text. Use it only on trusted LANs. If prompted to reconfigure, select shared directories, pair and set mappings again. Original media, indexes and downloaded copies are retained.

## Does cleaning shared downloads delete files on the NAS or the other computer?

No. In "Settings → LAN Sharing", click a source row and choose "More actions → Clean downloaded copies". It cancels unfinished downloads for that library and deletes copies stored in ClipKnife's data directory, keeping mapped NAS files and originals on the other computer. Removing a connection does not automatically delete existing copies. Clean them first when you want to free space.

## Which media formats are supported?

The library supports images, videos and audio. Camera RAW support includes DNG, CRW, CR2, CR3, NEF, NRW, ARW, SRF, SR2, RAF, ORF, RW2, RWL, PEF, PTX and SRW. The generic `.raw` extension is not supported. Some camera models may not preview correctly; convert those files to a common image format before adding them.

Images enter the visual search index directly. Videos are split into shots whose representative frames enter the visual index. Audio is transcribed into a speech index. Enabling video transcription also makes spoken content in videos searchable.

RAW previews and indexing run locally without changing originals. Rescan a source if existing files are missing; folder watching detects later additions and changes in supported formats.

## What hardware does local AI require?

At least 16 GB of RAM is required. Basic image search and local visual descriptions are different features. Basic image search can use the CPU. Local MiniCPM-V 4.6 descriptions need a compatible NVIDIA GPU with at least 4 GB VRAM, with 6 GB recommended; CPU inference is unavailable. Speech transcription has its own backend and self-test requirements. The vision-model GPU threshold does not apply to every feature.

## Can I add an entire drive or an external disk?

Yes. A source can be an ordinary folder, an entire drive or an external-disk path.

ClipKnife performs preflight checks for large sources and recommends exclusions to avoid system folders, caches, development dependencies and its own working directory.

## Does removing a source delete original files?

No. It stops ClipKnife managing that scope; it does not delete original media.

Similarly, removing media from a group changes membership only and does not delete originals.

## Are individually added files watched continuously?

Individually added files are one-time imports under "Individually added files", with originals kept in place. Other files in their directory are not scanned, and changes to the files or matching subtitles are not watched continuously. Add them again when they need updating. Files already inside a watched folder remain covered by that folder's watcher.

## Does removing a library item delete its original? Can I delete original media in the application?

After confirmation, "Remove from library" keeps the original and clears the item's application records, indexes, tags and group associations. Watching, rescanning and restarting will not add it back automatically. You can explicitly add the file again after cleanup finishes.

Use the system file manager to delete original media from disk.

Tool outputs and shared downloads have their own cleanup controls. Review their scope first.

## Can I move ClipKnife's data to another disk after building a library?

Yes. Under "Settings → Data and Backup", choose "Move application data directory" and select an empty folder on another local fixed disk. Follow copy progress or cancel during the operation, then choose "Switch and restart" when complete. Failures keep the old directory in use; old files that cannot be removed safely are retained. Original media does not move with application data.

## Why can I not find media immediately after adding it?

During setup, choose "Can't wait? Start searching" to search completed indexes while other media processes in the background. Unfinished or failed items are not searchable yet.

Media needs a completed index. Spoken content additionally requires the relevant transcription to be enabled and finished.

Check Task Center for waiting, running or failed tasks if newly added media does not appear in search.

## Must I select a folder during setup?

No. Select or drag in videos and images directly. They appear under "Individually added files" and originals stay in place. Try 2–3 videos or 100 images initially, or choose another amount. Use "Advanced setup" to add folders or drives, connect to shared libraries or restore a backup.

## Must I select my media again if setup installation fails?

Usually not. Reopen the application to continue preparation, retry or change the data location. If files moved, were deleted or are on a disconnected drive, restore them or select them again first.

## How does Smart Search differ from library search?

Library search primarily searches metadata such as filenames, paths and tags.

Smart Search uses natural language to find images, video clips and spoken audio/video content. Try "sunset by the sea", "a close-up of red packaging" or "a meeting discussing a budget adjustment".

It can match titles, tags, descriptions, subtitles, transcripts and extracted on-screen text. Use library search for filenames or paths.

## Why does the application say the text index is upgrading?

Some text is temporarily unavailable for search while visual search remains usable. Check "Text index backfill" in Task Center.

You can pause, resume or retry this task after failure, and continue after restarting. It does not repeat transcription or modify original media.

## Why are some tags still syncing?

The tags have been saved, but search results need time to update. Use "View tag sync tasks" beside the message to follow progress. Other tasks can delay updates. This is local index synchronization, not cloud sync, and does not upload originals.

Resume paused tasks. For persistent failures, check local AI components and choose "Retry failed". Clearing task records does not delete saved tags.

## Will new tasks run after I click Pause all?

Yes. "Pause all" affects pausable tasks already present when clicked. The queue continues running, so new tasks execute normally. "Start all" resumes manually paused tasks that can run, including individually paused tasks. Resolve missing resources or pending index checks first. Tasks already submitted to Jianying or Premiere and awaiting confirmation cannot be interrupted; bulk pause reports their count.

## What should I check when search returns no results?

Try this order:

1. For a text search sorted by relevance, select “Broaden search” to find related material, or try a more specific description.
2. Check that the search mode is not too narrow.
3. Confirm in Task Center that indexing has finished.
4. Check that media sources remain accessible.
5. Use diagnostics to check the search service and local components.

## Which tool can find similar video frames from a screenshot?

A reverse image search can compare a screenshot with representative frames from your videos. Use image search in ClipKnife for Windows, filter for video shots, then play a match at its timecode. The international edition is USD 20.00 once and each device can try it free for seven days. To check whether two images are compressed or resized copies of the same frame, a perceptual hash (pHash) can also compare extracted frames. If the framing or viewpoint changed significantly, inspect the candidates yourself. [Find shots from a reference image](../scenes/find-similar-images/).

## What should I do if image search is unavailable?

Confirm that the image or video has finished indexing. Missing, failed or invalid indexes prevent image search.

Inspect failed tasks in Task Center, then retry or rebuild the AI index as instructed.

## Does video search examine the whole video?

Video results show a matching visual and time range. Open the result to view that moment in the original.

Search uses sampled frames rather than every frame. Brief details may be missed, and understanding of the full plot is not guaranteed. Verify results against the footage.

## Can I search spoken content in videos?

Yes, with video transcription enabled. Audio and video transcription have independent switches, both off by default. Turn on the relevant switch to create transcription tasks for that media type.

Video speech then enters the speech index while results retain their video identity, making it easy to return to the surrounding footage.

## Can I search dialogue in a video without subtitles?

Yes. ClipKnife for Windows can transcribe an unsubtitled video on your PC and index its speech. Enable video transcription and let the index finish. You do not need an SRT file, a transcript from another tool, or an upload of the original footage. Search for a spoken line and open the result at the matching timecode. The international edition costs USD 20.00 as a one-time purchase, with a seven-day free trial per device. [Search dialogue in unsubtitled footage](../scenes/search-video-dialogue/#can-i-search-dialogue-in-a-video-without-subtitles).

## How can I search for a line spoken in a video?

You can search for spoken words without existing subtitles. ClipKnife turns the original audio into searchable text on your PC. Enable video transcription in ClipKnife for Windows, process your existing files locally, then search for a line or a few words from it. Open a result to jump to the matching timecode. To send the corresponding local shot to Jianying, open the draft and prepare the companion component first. The international edition is USD 20.00 once, with a seven-day free trial per device. Accents, similar-sounding words and background music can affect the transcript. Listen to the original before quoting it. [Prepare the speech index](../scenes/search-video-dialogue/#prepare-the-speech-index).

## Why does first-time transcription require a model download?

Speech models are installed on demand. First-time setup shows download sizes, disk space and VRAM requirements. Enablement requires confirmation, installation and a successful self-test. Cancellation or failure leaves the switch off.

Approximate mode locates passages; precise mode provides word-level timestamps and needs an additional model. After installation, media is processed locally without uploading originals or transcripts to ClipKnife's remote service.

## Can a 6 GB GPU use precise word-level timestamps?

You can try experimental precise timestamps after passing the device self-test. Compatible 6–8 GB GPUs default to approximate mode. If the test fails, use approximate mode or free VRAM before retrying.

Compatible GPUs with at least 8 GB total VRAM offer precise mode by default, but successful operation still depends on available VRAM and the self-test. Tasks may wait when VRAM is scarce; cancel them or close other GPU-heavy applications. Without a compatible GPU, a computer with at least 16 GB RAM can use CPU approximate mode, with speed depending on the device.

## Does turning transcription off delete models or existing indexes?

No. It stops or cancels corresponding tasks while retaining downloaded models and valid indexes. To free storage, use "Delete speech models". That disables audio and video transcription and deletes ClipKnife's speech models only, not models belonging to other software.

## Does editing shots modify the original video?

No. Editing currently supports shot tags only and does not change original video content. Video details do not offer notes, boundary changes, merging, splitting or shot deletion.

Exporting clips creates new output files for editing or archiving. The toolbox's batch splitter automatically detects and exports every shot; it is separate from tag editing in video details.

## How do I add a shot directly to Adobe Premiere Pro?

Use the matching ClipKnife Connect plugin, version 0.2.0 or later, with Windows Premiere Pro 26.0 or later. Version 26.0.0 has been verified; other versions have not been individually tested. PR 25.x and macOS are unsupported.

Install the plugin once. After that, no pairing information needs to be copied and pasted:

1. Install or load ClipKnife Connect as described below and open its matching ClipKnife version.
2. Open the target project and sequence in PR. Click its timeline to make the sequence active.
3. Open ClipKnife Connect under "Window → UXP Plugins", wait for "Connected" and keep the panel open.
4. In ClipKnife's shot list or local search results, right-click the shot and choose "Add to → Adobe Premiere Pro".
5. Check Task Center, then inspect the new clip at the end of the active PR sequence. Play it, edit it or adjust its edges.

Each operation adds the one item you right-clicked on new tracks at the active sequence's end, preserving existing clip positions. Insertion at the playhead, bulk additions and automatic project or sequence creation are unavailable.

The same menu supports full local videos and images. Full videos use the original file. Images last about three seconds, aligned to the sequence frame rate. Separate audio files and direct additions from LAN shared libraries are unsupported.

## Can I extend a shot after adding it to PR?

Yes, within the original video's range. ClipKnife passes the full original and the shot's start and end times to PR instead of exporting a pre-trimmed file. Drag either edge on the PR timeline to shorten or extend it.

For example, after adding seconds 4–10 of a 24-second video, you can extend the left edge to second 3 and the right edge to second 11. An edge at the original's beginning or end cannot extend farther. PR's track and neighboring-clip rules still apply.

This does not alter the original file or ClipKnife's shot boundaries. Use Ctrl+Z in PR to undo the addition and Ctrl+Shift+Z to redo it. PR still references the original media; moving or deleting it, or disconnecting its drive, may require relinking in PR.

## How do I install ClipKnife Connect? What if double-clicking the CCX does nothing?

The plugin file is `ClipKnife-Premiere.ccx` and must match the ClipKnife version providing this feature. Adobe Creative Cloud desktop normally handles installation:

1. Install and open Adobe Creative Cloud desktop and confirm that a supported Premiere Pro version is installed.
2. Double-click `ClipKnife-Premiere.ccx` and follow Adobe's installation prompts.
3. In PR, open ClipKnife Connect under "Window → UXP Plugins". If the menu has not refreshed, save your project and restart PR.
4. Open ClipKnife and the target sequence, then wait for "Connected" in the plugin panel.

If double-clicking does nothing, check Creative Cloud desktop and the CCX file association. Follow [Adobe's plugin installation guide](https://developer.adobe.com/premiere-pro/uxp/plugins/distribution/install/). If you already have Adobe UPIA, see its [manual installation instructions](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/install-plugins-using-upia-tool.html).

Obtain the matching plugin from official channels. If an installer is unavailable or connection still fails, contact support to confirm compatibility. You can also export clips and import them into PR first.

## What if PR is disconnected or an addition is unconfirmed?

Check in this order:

1. Confirm that ClipKnife and the plugin match and that "Adobe Premiere Pro" appears in the context menu.
2. Open a project and target sequence in PR and keep ClipKnife Connect open. Merely launching PR's main window is insufficient.
3. Check connection status under "Settings → Video Editors" in ClipKnife and enable or reconnect as appropriate. If you paused the connection in the plugin, also click "Reconnect" there.
4. Keep only the PR instance you intend to use, and confirm that original media and its drive remain accessible.

Keeping the panel open allows automatic reconnection after ClipKnife's service restarts. If a task says its result is unconfirmed, check the end of the PR timeline before adding again to avoid duplicates. Reconnection does not automatically repeat an editing operation. For support, provide ClipKnife, PR and plugin versions and the Task Center error.

## How do I create and use groups?

Open "Media Library → Smart Categories → My Groups" and create a manual group. In the library, results or video details, right-click and choose "Add to group", then select the target.

Images, full videos, audio and shots can be grouped. An item can belong to several groups and repeated additions do not count twice. Smart-rule suggestions require confirmation. To continue editing, drag originals or explicitly export clips.

Groups are independent of Jianying drafts and Premiere projects.

## Does deleting a group affect original media?

No. It removes the group and its membership records, keeping originals and exported files. Removing a member also changes membership only.

## What happens when an external disk disconnects?

ClipKnife reports an abnormal source if its drive disconnects or path becomes invalid. Other available sources should continue working.

After reconnecting, check the source status if the drive letter or path changed, and rescan or repair as needed.

## What should I do when a task fails?

First inspect the failure in Task Center. Common remedies include:

- Repair or restore the source file.
- Reconnect an external disk.
- In Task Center, click "Retry" in the task’s row or click "Retry all failed" to retry tasks in bulk.
- Rebuild the library.
- Check local components in Diagnostics and Repair.

If you need a full rebuild, restore access to unavailable sources and preview the scope. A full rebuild reprocesses media and creates new indexes.

Index repair and compaction enter Task Center. Queued does not mean completed; resume a paused queue there. Compaction waits for its current step to finish before honoring a stop request.

## What is in a diagnostic bundle?

By default, it contains environment, task, index and log summaries for troubleshooting. Paths are redacted, source media is not copied and search history is not exported by default.

Review the export scope shown on the page before sending a bundle to the author or support.

## Does ClipKnife support cloud sync, accounts or collaboration?

It currently has no account system, cloud sync, multi-user collaboration or media marketplace. The desktop app does not embed checkout. See the [website purchase page](../purchase/) for one-time licenses and current purchase availability. The once-per-device seven-day automatic trial remains available.

ClipKnife focuses on local media management, content search, grouping and creative tools.

## How do I update ClipKnife?

Open "Settings → About", check for updates, read the notes and click "Update now". The application prepares the installer and required components, then prompts you to restart and install. If in-app updating is unavailable, use the [website download page](../download/).

Cancel as instructed before the installer starts; after it starts, ClipKnife cannot cancel it. Failed file verification prevents installation. Retry as instructed or contact support.

## Can updates download in the background and install on the next launch?

Yes. "Automatic updates" under "Settings → About" is on by default. After you dismiss the update prompt, the installer and required components prepare in the background while you keep working. Once ready, they wait for the next launch without proactively restarting. Restoring the tray window does not trigger installation.

Quitting stops downloads. Turning the switch off stops background preparation and prevents the next automatic install, but does not cancel a manual update already started. Speech and vision models and optional tools remain on-demand installations. Shared-library-only mode does not install local AI components.

A brief online check before installation confirms that the update remains available. Offline or timed-out checks open the existing version so you can retry later.

## Why do I still need to install and restart after downloading an update?

A completed download means the installer is ready, not that installation has finished. Save your work and follow the restart prompts. Installation may restart the application again. Review errors, retry and keep the error message for support.

## Toolbox

### Which tools are available, and why are some installed separately?

Creative tools include Video Understanding and Highlights, Text-to-Speech, Image Upscaling, Video Enhancement, Remove intros and outros, Subtitle Eraser, Dialogue Montage, Find people in videos, [Online media search](../manual/#全网素材搜索), and Batch Video Shot Splitting. Use Dialogue Montage to join clips from transcribed videos into a single video. Video understanding needs a local vision model. Batch shot splitting uses the bundled component. Install text-to-speech, image upscaling, video enhancement, intro and outro removal, and Subtitle Eraser as needed. Check installation failures in Task Center and retry. See the [toolbox manual](../manual/#11.-工具箱).

### How does batch shot splitting differ from automatic library shot detection?

Library shot detection supports indexing and search. The toolbox's batch splitter accepts multiple local videos, queues them immediately and automatically exports every shot with precise boundaries, without previewing or selecting clips. "Export settings" at the top right chooses and remembers the video's parent directory or a specified folder. This affects future imports only; queued tasks keep their original destination. Each video gets a folder named after its filename without the extension, with the existing shot naming pattern. Same-named folders or files cause a skip with a message, without overwriting originals or previous output. Open the output folder from the task list when complete. Clearing history keeps all files. Outputs inside a watched source follow that source's existing rules.

Use "Cancel all" and "Retry failed" in the task list, or retry individual failed or cancelled tasks. A retry keeps the task's original destination and updates its existing record; later export-setting changes do not affect it. Same-named output directories still cause a skip. Reimport the source video if a record cannot be retried.

### Can I use a local vision model? What if I do not have an NVIDIA GPU?

Select local MiniCPM-V 4.6 under "Settings → Vision Models" and install its components as instructed. It requires Windows x64 and a compatible NVIDIA GPU with at least 4 GB VRAM, with 6 GB recommended. CPU inference is unavailable. You do not need to install Python or the CUDA Toolkit yourself. Without a compatible GPU, you can configure an external vision API.

NVIDIA CUDA 13 components require compute capability 7.5 or higher and Windows driver 580.88 or later. Older GPUs such as the GTX 1050 Ti cannot run local visual descriptions; basic image search can use the CPU. See [system requirements](../requirements/).

Local vision failures do not automatically upload images. Review the [data transfer boundaries](../privacy/en/) before choosing an external API.

### What if a tool installation or update fails?

Check connectivity, then inspect download or installation errors in Task Center and retry. If no installable version is available, refresh later or contact support. Do not copy executables from unknown sources into tool directories.

### Why does image or video enhancement fail to start or run slowly?

Confirm that the tool is installed and your GPU supports Vulkan. Image upscaling uses a fixed 4× scale. TTA, RIFE UHD, higher resolution or frame-rate multipliers and combined resolution-then-frame-rate processing increase VRAM, disk and processing requirements. Try a smaller image or shorter video with default models first; use smaller image tiles when VRAM is limited. You can cancel processing at any time. ClipKnife does not overwrite original images or videos.

### Does text-to-speech input remain in task records after a failure?

No. Task Center stores necessary information such as tool, voice, progress, result files and errors, not the input text. WAV files generated from the tool are saved in the application-managed toolbox output directory. Listen under "Recent outputs" or show them in their folder.

## Do external agents need Skills after connecting to MCP?

No. MCP provides tools and enforces permissions; a Skill guides the agent in combining tools for tasks such as search, analysis, voice generation and editing. Installing a Skill does not expand access. The tools available in your ClipKnife version and the current authorization determine what the agent can do. Follow your client's supported installation method and keep MCP tokens separate from workflow files that you share.

## How can I quickly find the B-roll I need for a montage?

Add folders from your shoot drives or an accessible NAS to ClipKnife. The originals stay in place. Initial shot detection and visual indexing take time. Once they finish, try a description such as “a person seen from behind on a beach at sunset,” or use a reference image to find similar shots. Each match has start and end timecodes. Review the take, then use the compatible companion component to send the local shot to an open Jianying draft or Premiere Pro sequence. [See the B-roll search steps](../scenes/search-broll-footage/).

## How do editors quickly find B-roll and transition shots for a montage?

For B-roll, describe the picture your voiceover needs. For a transition, look for a matching direction of motion or an object that covers the frame. In ClipKnife for Windows, try “a bus crossing in front of the camera.” Play the timecoded results to find the frames where the bus fills the shot. With the companion component ready, send the selected local shot to Jianying or Premiere Pro. The international license is USD 20.00 once, with a seven-day free trial per device. A quick movement can fall between sampled frames, so choose the cut in the original. [B-roll search examples](../scenes/search-broll-footage/#ways-to-find-b-roll-for-a-montage).

## How do I find a particular quote in hundreds of hours of interviews?

Enable video transcription in ClipKnife and run it for interviews with missing transcripts. Transcription and indexing run locally, even for recordings with no subtitles. Search for a line or a few words you remember to see the source video, matching passage and timecode. The length of the recordings and your hardware affect the initial processing time. Noise, accents and overlapping voices can affect accuracy, so listen to the original before quoting it. [Find an interview clip by dialogue](../scenes/search-video-dialogue/)

## Which software can find video clips by face?

On Windows, ClipKnife and ClipCatalog can group appearances by face. If you already edit in DaVinci Resolve Studio, use the People Smart Bins in the Media Pool. ClipKnife analyzes faces on your PC without uploading the footage. Name a group, merge groups you confirm show the same person, then use the timecodes to review the original. With the companion component set up, you can send a selected local shot to an open Jianying draft or Premiere Pro sequence. The international edition of ClipKnife costs USD 20.00 as a one-time purchase. [Compare tools and workflows for finding a person in video](../blog/find-person-in-videos/).

## How do I find all the video segments that show a particular person?

If you have a reference photo, open [Find people in videos](../manual/#人物找片) and add a clear portrait and your local videos. To export clips of several people in the same frame, select those people, choose “Together” and review the matches before exporting. Without a photo, enable person indexing to group faces on your device and see the matching videos, shots and timestamps. Profiles, low light and obstructions can cause missed or incorrect matches. You can [merge groups that show the same person](../scenes/organize-media-by-person/) and check the original footage to confirm where they appear. [See the guide to finding a person across videos](../blog/find-person-in-videos/).

## How does ClipKnife compare with ClipSeek and ClipCatalog?

All three tools let you search local media by describing a scene. ClipKnife can send a selected shot and its time range directly to a compatible Jianying or Premiere Pro timeline. It also offers local speech transcription, face grouping and the Video Understanding and Highlights tool. ClipSeek and ClipCatalog can also transcribe unsubtitled recordings locally, and ClipCatalog lets you filter by face. For the differences in how shots reach the editor, see [ClipKnife vs. ClipSeek](../compare/clipseek/) and [ClipKnife vs. ClipCatalog](../compare/clipcatalog/). [See the six-tool video asset manager comparison](../compare/).

## How do I search footage stored on several drives at once?

[Add the media folders on each drive](../scenes/manage-multiple-drives/), including any mounted NAS folders that Windows can access, to the same local library. Once the folders are indexed, a single search covers those sources and the originals stay in place. An index kept on your computer can tell you which drive holds the shot. Reconnect that drive or NAS to play, export or send the shot to an editor. [See the guide to searching video across multiple drives](../blog/multi-drive-video-library/).

## How can I find one shot in footage I archived years ago?

Reconnect the old drive and write down something visible, such as “a child blowing out birthday candles.” In ClipKnife for Windows, add the external drive folder or accessible NAS share as a source and let the first index finish. Search that description without moving the originals. You can reuse the index while it is retained on the computer. Reconnect the drive or share to play or export the shot. The international license is USD 20.00 once, with a seven-day free trial per device. [Index an existing footage drive in place](../blog/index-without-moving-files/).

## How can I find a scene in years of footage on an old hard drive?

Add the old video folders from an internal or external drive to ClipKnife for Windows. The international edition costs USD 20.00 as a one-time purchase. ClipKnife detects shots and builds a visual index from their representative frames. Once indexing finishes, a search such as “children gathered around a birthday cake” shows matching source videos with start and end timecodes. Family photos and videos can share a library, so you can also use a photo from the party to find similar shots. [Find video shots with a reference image](../scenes/find-similar-images/).

## How can a video creator keep a growing footage library organized?

Give each project three folders for originals, selects and finished videos. Index the originals in ClipKnife to find shots by what they show. Turn on video transcription to search for a spoken line, or enable person indexing to find appearances by face. With the appropriate component set up, you can send a selected local shot directly to an open Jianying draft or Premiere Pro sequence. [Send a shot to an editing timeline](../scenes/send-shots-to-editors/).

## What software can help organize a video archive?

Organize files by project and shoot date first. Record things a frame cannot show, such as client names and usage rights, separately. ClipKnife for Windows indexes the existing folders so you can later find a shot with a description like “a lit shop sign in the rain.” Keep a separate backup of the originals. The international license costs USD 20.00 once and each device can try it free for seven days. Start with one project if you have a large archive. [Index existing folders](../blog/index-without-moving-files/).

## What tools help video creators manage a footage library?

Keep originals, selects and finished edits by topic, and group recurring intros and cutaways for reuse across episodes. In ClipKnife for Windows, describe a product close-up or search for a line from a previous episode after local transcription finishes. Check the timecode, then send the selected local shot to a prepared Jianying draft or Premiere Pro sequence. The international license costs USD 20.00 once, with a seven-day free trial per device. Similar products can look alike, so check the original before publishing. [Prepare the editing timeline](../scenes/send-shots-to-editors/).

## How do I find the highlights in a long video?

Open Video Understanding under Creative Tools in ClipKnife and choose a local video up to six hours long. Describe what to look for, such as “the demo succeeds and the audience applauds.” After analysis, use each event’s start and end timecodes in the full timeline to review the original footage and decide which moments to keep. You can also search for dialogue or event keywords in Assisted Selection, mark the ranges to keep and export those clips for editing in Jianying or Premiere Pro.

## Further reading

- [Find aerial shots by landscape and camera movement](../scenes/aerial-footage/)
- [Search a video library across multiple drives](../blog/multi-drive-video-library/)
- [Find the same person across videos](../blog/find-person-in-videos/)
- [Compare six video asset managers](../compare/)
