# Search local video footage by describing what you saw

You remember a potter in white gloves putting a cup on a wooden shelf, but have no idea what the file was called. In ClipKnife for Windows, shot detection splits local footage into shots and a visual index records representative frames. Describe the scene to get candidate shots, their source files and their start and end timecodes.

## Try a folder whose footage you know

1. Add a shoot folder as a source in ClipKnife. Choose a local drive, an external drive or a NAS folder that Windows can read. The originals stay where they are.
2. Check Task Center for completed shot detection and visual indexing. In Smart Search, try “white gloves holding a ceramic cup” and look at the video shot results. Building the first index takes time. Shots already indexed are searchable while other files are processing.
3. Open a shot and play it from the start time to the end time. If it shows the cup but misses the action, try “a hand placing a cup on a wooden shelf” and check whether the movement is complete.

## Choose a search based on what you remember

| Your clue | Where to look |
| --- | --- |
| A filename such as `Trade_show_interview_03.mp4` | Use filename search in the library to open the original. One file may contain many shots. |
| White gloves, a ceramic cup and a wooden shelf | Describe the image in Smart Search. You can find individual shots even if the file is called `A003.mp4`. |
| An interviewee said “it needs another firing” | Enable local transcription, wait for indexing, then [search for the spoken line](../search-video-dialogue/). |
| A screenshot from the shoot | [Find similar shots from a reference image](../find-similar-images/) and check the timecodes. |

## Read the timecodes and send your selection to an editor

The start and end times are positions in the original video. A single file can match more than once. In the “blue truck” example, shot 945 runs from 00:32:27 to 00:32:29 and shows the forest road. Shot 946 immediately follows at 00:32:29–00:32:31 with a closer view of the cab. Pick the shot that suits the voiceover. [See the original search and shot screenshot](../search-video-content/#blue-truck).

Open a compatible Jianying draft with its companion component ready, or open your target sequence and the ClipKnife Connect panel in Premiere Pro. In ClipKnife, right-click the selected local shot and choose the editor under “Add to.” The timeline references the original footage and selected range. Keep the source drive connected. [Set up Jianying or Premiere Pro](../send-shots-to-editors/).

ClipKnife runs on 64-bit Windows. The international edition is USD 20.00 as a one-time purchase with a seven-day free trial per device. Try a recording you know so you can judge the results. [Other Windows apps for searching footage by description](../../faq/#which-windows-apps-can-search-local-video-footage-by-natural-language-description).

## FAQ

### Can I search by description without tags or subtitles?

Yes. Visual search compares your description with what appears in representative frames. You can leave the filenames as they are and do not need tags or subtitles. For a particular person, project code or spoken line, try person indexing, file details or transcription, depending on your clue.

### Why did my search miss a brief action?

Check that the video has been indexed and try a shorter description using the most distinctive visible object and action. A representative frame can miss a fleeting detail, and similar objects can produce false matches. Play adjacent shots in the original, or try a reference screenshot.
