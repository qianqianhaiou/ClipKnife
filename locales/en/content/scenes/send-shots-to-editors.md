# How can I use a video shot in Jianying or Premiere Pro after finding it?

With the required components, ClipKnife can add one local image, full video or shot to an existing Jianying timeline or the active Premiere Pro sequence. A shot includes the full original video and selected range, allowing further trimming within the original media.

## Find and verify the shot first

Find candidates by [visual description](../search-video-content/) or [dialogue](../search-video-dialogue/), then play the original to check the content and time range. Shot search relies on sampling and indexing; review the result before editing.

For a voiceover, shortlist B-roll by location, action or a reference still, then send the shots to your timeline one at a time. [B-roll search](../search-broll-footage/)

![Example video shots and source time ranges in ClipKnife](../../assets/screenshots/en/video-storyboard.webp)

The screenshot uses example media and does not promise automatic matches for every file.

## Add to Jianying

1. Install and prepare the matching draft service and set the Jianying draft location as described in the manual.
2. Open the existing draft and timeline that should receive the media.
3. In ClipKnife, select a local image, full video or shot and choose "Add to → Jianying".
4. Return to Jianying and check the new track at the end of the timeline and the selected range.

Supported integrations include Jianying 5.9.0.11632 and 11.6.0.14552 with matching components. Other versions have not been individually verified; compatibility is not guaranteed.

## Add to Premiere Pro

Requires the matching ClipKnife Connect plugin, version 0.2.0 or later, and Windows Premiere Pro 26.0 or later. Version 26.0.0 has been verified; other versions have not been individually tested. PR 25.x and macOS are not supported.

1. Obtain the matching plugin and follow the [installation instructions](../../faq/#素刀连接pr-插件如何安装双击-ccx-没有反应怎么办).
2. Open the target project and active sequence in PR and keep the ClipKnife Connect panel open.
3. Add one item from ClipKnife, then check the result in the active sequence.

Obtain the plugin through official distribution channels. If no installer is available or installation fails, contact support or export a clip and import it into PR.

## Limitations

- Each operation adds one item. It does not create a Jianying draft, PR project or sequence automatically.
- Separate audio files and direct additions from shared libraries are not supported.
- This entry point adds media to an existing timeline; subsequent editing and final export take place in the editor.
- If the result is unconfirmed, check the editor's timeline before trying again to avoid duplicate additions.

## Without the required integration

You can still drag original files or explicitly export clips and import them according to your editor's requirements. An exported clip is different from handing over the original video with a selected range; check which input you are using.

## Learn more

Related help: [system and hardware requirements](../../requirements/), [current manual](../../manual/) and [PR FAQ](../../faq/#pr-没有连接或者添加结果未确认怎么办).

[Download ClipKnife](../../download/) · [All use cases](../)
