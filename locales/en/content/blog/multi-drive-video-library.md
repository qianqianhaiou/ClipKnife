# How do I search terabytes of video spread across several drives?

You remember filming a station in the rain last year, but which drive holds the shot? Leave the originals on their external drives or NAS and build a searchable catalog on the SSD in your computer. Scan each drive while it is connected. Later, look up the drive, file and shot in the catalog and reconnect the source when you need to watch or edit it. This is in-place indexing.

## Choose by what you remember

| What you remember | Tools to try | What you can look up with the drive unplugged |
| --- | --- | --- |
| A project code, part of a filename or a folder name | Everything on Windows | Names and paths from an EFU file list you previously saved and added to the index. |
| A scene you can recognize, a shoot date or an existing tag | Fast Video Cataloger or Find That Shot on Windows | Thumbnails and metadata stored in the local catalog help identify the shot and its drive. |
| A visual detail, an interviewee or a spoken line | ClipKnife or ClipCatalog on Windows | Search the last completed index. Available results depend on which visual, speech and face analyses finished. |

### Find a drive by project or filename

Everything is free and indexes file and folder names by default. Give each archive drive a unique label such as “Interviews-03” and keep the label alongside the project name. While the drive is connected, add its folder in Everything’s File List Editor, save an EFU file, then add that file under File Lists in the indexing options. You can now search the saved names and paths while the drive is offline. Refresh the list when files change. If three cards all contain a clip called C0001, the filename alone says little about which one shows the station. [Everything file lists](https://www.voidtools.com/support/everything/file_lists/)

### Browse thumbnails before reconnecting a drive

Fast Video Cataloger extracts scene thumbnails on Windows. With its catalog on your computer, you can search keywords and browse thumbnails after you unplug the media drive. It also offers local transcription and visual search if a project warrants further analysis. On a Mac, NeoFinder can catalog each drive and store movie thumbnails for offline preview. [Fast Video Cataloger offline features](https://videocataloger.com/features/) · [NeoFinder offline previews](https://www.cdfinder.de/news.html)

If you log good shots after a shoot, Find That Shot on Windows lets you mark a range inside a clip. For example, set in and out points around a train arriving and tag that moment. Search its label, notes or tags later to see the in-point thumbnail, time range and source file. Entries on a disconnected drive stay in the catalog with an offline badge. Reconnect the drive for playback. [Find That Shot project and workflow](https://github.com/liknes/FindThatShot#readme)

### Find a shot or a spoken line across drives

**ClipKnife** can index a folder from each external drive or Windows-readable NAS share in place. Once visual indexing finishes, try a description such as “someone entering a train station with an umbrella at night.” Note the source path and the shot’s in and out points. For interviews, enable local transcription or person indexing as needed. Reconnect the original, then send the selected shot to a compatible Jianying draft or a Premiere Pro sequence with the ClipKnife panel open. The international edition is USD 20.00 once with a seven-day full-feature trial. [Multi-drive setup](../../scenes/manage-multiple-drives/) · [Editor handoff](../../scenes/send-shots-to-editors/) · [Price and trial](../../download/)

**ClipCatalog** suits video-only archives. The catalog retains drive identity, path and thumbnails. Finished tags and transcripts are searchable offline too. Reconnect the source to drag the selected video files into Premiere Pro or DaVinci Resolve and set the edit points there. A license is USD 99 once. The standard trial has no expiry and indexes up to 500 videos or 10 hours, whichever comes first. [ClipCatalog external drives](https://clipcatalogpro.com/features/external-drives) · [Official pricing and trial](https://clipcatalogpro.com/pricing)

## Start with one drive

1. **Give each drive and folder a stable name.** Use the same identifier on the physical label, volume and drive list. Record its drive letter, project folder or NAS share path. That lets you find the physical disk even if two drives contain identically named files.
2. **Keep the catalog and indexes on your local SSD.** Leave space for thumbnails, shot indexes, transcripts and models. Connect a representative drive first, add the media folder and wait for the analyses you need. Long clips, slow disks and additional analysis increase initial indexing time.
3. **Repeat one search with the drive disconnected.** Find a known clip and note the drive, source path and timecode. Safely eject the drive and repeat the query. You can look up saved entries offline. Reconnect the original for full playback, export or editor handoff. Restore access to the same share for NAS footage.
4. **Use the same routine for new footage.** Copy the originals, name them by project and scan the new folder. Keep a separate copy of the footage on another drive. Verify file counts, sizes or checksums and open a file from the backup. A surviving thumbnail cannot reconstruct a lost video.

For storage trade-offs, see [indexing in place versus copying into a library](../index-without-moving-files/). For platform support, transcription and editor handoff, see the [six-tool video asset manager comparison](../../compare/).

## FAQ

### Which drive should hold the index?

Use a local SSD that normally stays connected. The catalog remains available when you unplug the drive holding the originals. Index a typical project and measure its footprint before setting aside space for the rest. Keep at least two independent copies of important footage and open files from the backup to check them. Catalog entries and thumbnails cannot restore originals.

### Can I search footage stored on a NAS?

Yes. Open the NAS share in Windows first to confirm read access, then add that folder as a ClipKnife media source. Initial scans and updates need the share online. If the network disconnects, you can still search the existing local index. Reconnect the same source path for playback, export or editor handoff.
