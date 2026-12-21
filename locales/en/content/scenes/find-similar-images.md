# How can I find similar shots in my videos using a reference image?

Use a screenshot or reference image to search your indexed local videos in ClipKnife. Each candidate shot has start and end timecodes, so you can find the moment even if you have forgotten the video’s name. With the required editor components set up, you can send a local shot you have checked to Jianying or Premiere Pro. The same search can also return just similar images.

## Which clues work well for image search?

Try a product photo, a scene reference or a frame from the original video. For example, you might look for coastal shots with similar composition, the same kind of object or a similar color palette. These examples illustrate how to search; they do not guarantee a match.

Visually similar results may show different people or objects. To organize people, see the [person grouping workflow](../organize-media-by-person/). To find dialogue, use [speech search](../search-video-dialogue/).

## Searching video shots and searching still images

**Video search** matches your reference image against representative frames from video shots. Each match includes the source video and the shot’s start and end timecodes so you can play it back in context.

**Image search** matches the reference against still images with a similar composition, subject or color palette. Photos and representative video frames share a visual index. Once your media is indexed, you can use either search.

Duplicate detection asks whether two files are copies. Two separate aerial takes of the same bridge can both look like your reference and appear in the results.

## When to search videos by image

- You have a still or screenshot and want to find the video on your drive and the minute it came from.
- You have a reference shot of a coastline from the air or a person in backlight and want footage with a similar composition.
- You are cutting a montage and want clips with lighting, colors or a mood that matches a reference frame.

## Steps

1. Add local images or videos and wait for the required visual indexes to finish.
2. In Smart Search, choose image search and select a reference image. You can also search for similar visuals from existing media.
3. Select Videos to find shots or Images to see only still images. If you know the source folder, narrow the search to it.
4. Open a candidate shot and play the original video at the indicated timecodes to check the picture and the range. For a still image, open the original photo.
5. Add confirmed media to a group, export a clip, or [send the selected local shot to an existing Jianying or Premiere Pro timeline](../send-shots-to-editors/).

![Example media and filters in ClipKnife Smart Search](../../assets/screenshots/en/smart-search.webp)

This screenshot illustrates the interface. Its media, matches and statuses are examples.

## Why might the expected image be missing?

Visual video search uses frames sampled from shots. Representative frames may miss brief objects, small details or complex events. A tiny or obscured subject, or a reference image very different from the original, can also affect the results.

Check that indexing has finished, the source is accessible and filters are correct. Try a clearer reference image or add clues with [description search](../search-video-content/). Visual similarity does not establish that two subjects are identical.

## Where is the image sent?

Core searches of your local library run on your computer. When you choose image search in a shared library, the image you select is sent to that LAN host. External vision models have separate activation conditions and data boundaries. See [connectivity and privacy](../../privacy/en/).

## Learn more

To check whether two images came from the same frame, see [when to use image search or a perceptual hash](../../faq/#which-tool-can-find-similar-video-frames-from-a-screenshot). If all you have is a memory, [search the footage by description](../search-video-by-description/).

Related help: [image search manual](../../manual/#7.-使用以图搜图) and [search troubleshooting](../../faq/#以图搜图不能用怎么办).

[Download ClipKnife for Windows](../../download/) · [All use cases](../)
