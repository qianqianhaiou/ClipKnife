# How can I find a moment in a local video by remembering a line of dialogue?

After transcription finishes, ClipKnife can search spoken content in local audio and video and take you to the matching time range. Visual and speech search use different indexes: completing visual indexing does not make dialogue searchable.

## Identify your clue first

If you remember a person, scene or object, use [visual search](../search-video-content/). If you remember what was said, prepare the speech index first. A query such as "confirm the filming schedule next week" illustrates how to enter a query; it is not a tested search result.

Noise, accents, overlapping speakers and background music can affect recognition. Speech search does not search every word visible on screen and cannot guarantee a word-perfect transcript.

## Prepare the speech index

1. Add videos or audio to the library and confirm that the originals are accessible.
2. Enable transcription for the relevant media type. Audio and video have separate switches, both off by default.
3. On first use, review the download size, disk space and device requirements, then confirm model installation. Resolve download, verification or self-test failures before continuing.
4. For existing media, use "Fill in missing transcripts" and wait for the tasks in Task Center. This does not unconditionally redo valid existing transcripts.
5. Enter keywords or the line you remember in Smart Search, open a result and check its surrounding context.

## What if I already have SRT subtitles?

A valid SRT file in the same directory with the same filename stem can supply text for video shots. For example, clip.mp4 pairs with clip.srt. Once valid subtitles have been assigned to shots and indexed, they can be used without repeating transcription. Invalid or unindexed subtitles are not yet searchable.

Subtitles with extra language suffixes, other formats and embedded subtitles do not all qualify as matching SRT files. See the [speech manual](../../manual/#9.-音频与语音检索) for matching and rescanning conditions.

## What to check when there are no results

- Confirm whether audio or video transcription is enabled and whether the relevant tasks succeeded.
- Shorten the query and check whether the transcript contains the words. Something visible in a scene may never be mentioned aloud.
- Review folder and media-type filters, reconnect offline disks and restore access to original files.
- Check [hardware and component requirements](../../requirements/). CPU support for basic image search does not imply support for every timestamp mode.

## After finding a result

Listen to or play the original first, then export the clip or [send it to Jianying or Premiere Pro](../send-shots-to-editors/) when the required environment is available. The time range helps locate the content; check the exact boundaries before editing.

Installed transcription and speech indexing run locally. Online activation, online license verification and model downloads need internet access. See the [privacy notice](../../privacy/en/) for other optional features.

## Learn more

Related help: [user manual](../../manual/#9.-音频与语音检索) and [transcription FAQ](../../faq/#可以搜索视频里的说话内容吗).

[Download ClipKnife for Windows](../../download/) · [All use cases](../)
