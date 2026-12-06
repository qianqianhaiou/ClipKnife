# How do I find one drone shot in hundreds of gigabytes of footage?

You flew the same coastline three times. The take you want skimmed the water, with backlit rocks passing on the left. Add the shoot folders to ClipKnife and wait for shot detection and visual indexing to finish. In Smart Search, try “low over the sea, sunlight on the water, rocks on the left,” or use a reference image to find similar shots. Each result lists the source video and the shot’s start and end timecodes. Play that range to confirm the take, then send it to an open Jianying draft or Premiere Pro sequence.

## Ways to search aerial footage

- **Find a takeoff, orbit or fly-through.** For a flight through a valley, try “rock walls on both sides, river in the middle.” To find an orbit around a lighthouse, use a still of the lighthouse as a reference. Play each candidate to see which way the camera went. Playback also helps distinguish a dive from a low pass over water.
- **Match the light.** If you flew the route twice in one day, try “aerial view at sunrise, golden backlight, bright streak on the sea.” Pick a shot with the right light, then check the cut against the preceding shot. [How to search by what you see](../search-video-content/)
- **Find a flight from a previous season.** Add folders from external drives and NAS directories accessible to Windows to the same local library. If the index is available on your computer, you can find the drive and the timecode first, then reconnect just that drive for playback. [Manage footage across drives](../manage-multiple-drives/)
- **Send the shot to your edit.** Review the original, right-click the local shot and choose “Add to.” For Jianying, open a compatible draft with the companion component ready. For Premiere Pro, open the target sequence and the ClipKnife Connect panel. The editor uses the original video and the selected range, so you can still trim the edges on the timeline. [Editor compatibility and setup](../send-shots-to-editors/)

## Why drone filenames only get you so far

`DJI_0001.MP4` identifies a file on a card. The shoot date and flight log narrow the search to a day and a route. To tell which of three passes captured a wave breaking over the rocks, you need the picture. Keep the original card folders and filenames, search the indexed shots for “white surf breaking over black rocks,” then use the source path and timecode to reopen that take.

ClipKnife runs on Windows x64. Visual search uses sampled frames from each shot. Similar passes may appear together, and a brief movement can fall between samples. For a precise cut or to identify a particular flight, play the original and check it against your shoot notes. [System requirements](../../requirements/)

## FAQ

### Can ClipKnife index 4K or high-bitrate drone footage?

ClipKnife indexes common video formats including MP4 and MOV. Two 4K files can use different codecs, and your computer needs to be able to decode the recording. Try a short original from the same drone with the same recording settings. Check that shot detection and visual indexing finish in Task Center before adding the rest of the drive. Allow disk space for indexes and previews. Initial processing time depends on running time, codec and hardware.

### Can I search drone footage across several drives at once?

Yes. Add the flight folders on each drive and any accessible NAS directories to the same local library. Once indexed, they can be searched together and the originals stay where they are. If a drive is disconnected, an index stored on your computer can still show existing records and timecodes. Reconnect the source drive or NAS before playback, export or sending the shot to an editor.

### How do I use a shot I find?

Open the result and play the original between the start and end timecodes to confirm the direction of travel and choose the cut. With the compatible editor components ready, right-click the local shot in ClipKnife and use “Add to” to send it to an open Jianying draft or the active Premiere Pro sequence. You can also export the selected range as a separate video file.
