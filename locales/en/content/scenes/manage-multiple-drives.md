# How can I search media across several drives and folders?

Add multiple local folders, drives and external disks as ClipKnife media sources to search their images, videos and audio in one library. Original files stay where they are; indexes, thumbnails and models require additional storage.

## Separate media files from application data

A media source defines the area to scan and watch. The application data directory stores models, indexes and caches. Adding a folder to the library does not copy its original files or create a backup.

For multiple computers using a NAS or shared directory, see [LAN sharing](../share-media-on-lan/). This page covers multiple locations accessible from one Windows computer.

## A suggested indexing workflow

You can add folders on internal drives, portable hard drives and mounted NAS shares that Windows can access. The original files stay in place.

1. Start with a small, accessible folder and confirm that scanning, indexing and previews work.
2. Add other folders or external drives gradually, checking paths, overlapping sources and available space.
3. Before adding an entire drive, review exclusions to keep system folders, development caches and the application's own data out of the scan.
4. Let background tasks run and use folder and media-type filters to narrow the library.
5. Once indexing finishes, search by [visual description](../search-video-content/) or [reference image](../find-similar-images/). Spoken content needs a separate transcription index.

![Example folders and media in the ClipKnife library](../../assets/screenshots/en/material-library.webp)

The screenshot uses example media; it does not represent your library size or indexing progress.

## What happens when an external drive disconnects?

A search record does not mean the original file is always online. Disconnected disks, changed drive letters, moved files or missing permissions can prevent files from opening. Restore access and check source and task statuses. Do not clear the database or delete media to repair a path.

To find out which drive holds a shot before reconnecting it, check the index kept on your computer. [What can I search with the drive unplugged?](../../blog/index-without-moving-files/#can-i-still-search-after-unplugging-an-external-drive)

If drone footage from different seasons is spread across drives, search for a landmark and note the drive and timecode for each candidate. Reconnect the relevant drive to check which pass it was. [Search aerial footage](../aerial-footage/)

Folder sources can track changes within their scope. Individually added files are one-time imports listed under "Individually added files"; their folders are not continuously scanned. Select and add the files again when they need updating.

## Organizing and removing media

Adding media to a group does not move the original file, and an item can belong to several groups. Removing group members changes membership only. Removing an item from the library keeps the original file and clears its indexes and related records. Watching, rescanning or restarting will not automatically add it back; you can add it again explicitly.

Use your system file manager to delete original files from disk. Distinguish originals, application indexes and exported copies before acting: removing a record is neither a backup nor a disk-file deletion.

## Learn more

If you are choosing a tool, see [how to search a video library across multiple drives](../../blog/multi-drive-video-library/) by filename, thumbnail or a line of dialogue.

Related help: [media source management](../../manual/#3.-添加和管理素材源) and [external drive FAQ](../../faq/#外接硬盘断开后会怎样). Initial indexing time depends on library size, formats and hardware; no fixed speed is promised.

[Check system requirements](../../requirements/) · [Download ClipKnife](../../download/) · [All use cases](../)
