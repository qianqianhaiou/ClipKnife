# Which media managers can index files without moving them?

In-place indexing, sometimes called non-invasive media management, reads the folders you already have and records file paths, thumbnails and searchable details in a catalog. Your footage stays on its original drive, at its original path. The catalog still takes up space, particularly when it includes shot previews and a vector index for long videos.

On Windows, ClipKnife can find a shot by what it shows and give you its timecode. ClipCatalog can tell you which drive holds a video. On a Mac, paid editions of Focus can find a passage by its dialogue, and NeoFinder can catalog a whole drive. For a photo collection, digiKam can work with the album folders you already use.

## In-place indexing and copying on import

| What matters to you | Index in place | Copy on import |
| --- | --- | --- |
| Disk space | Keep one set of originals and allow space for the index, thumbnails and other derived files. | The library stores another full copy of each imported file, plus its index. |
| Unplugging an external drive | A catalog kept on your computer may still tell you which drive holds a file. Reconnect the drive to open the original. | You can open the copies as long as the drive containing the library is connected. |
| Changes in the original folder | Some tools watch folders for changes. Others need you to rescan a folder or relink a path. | Editing the original usually leaves the library copy as it was. Check whether the tool can update an existing copy. |
| Best fit | You organize drives by project, search across them or need existing edits to keep finding their footage. | You collect selected assets from several places and want one independent library to organize and carry. |

## How eight tools handle original files

| Tool | Where the files live | What you can use it for |
| --- | --- | --- |
| ClipKnife | On Windows x64, add folders on local drives, removable drives or a NAS you have permission to read. The originals stay in place. | Once visual indexing finishes, a description can find a shot and its start and end timecodes. To find a spoken line, first enable video transcription and let it finish. [Shot search example](../../scenes/search-video-content/#blue-truck) · [Using a NAS](../../scenes/share-media-on-lan/) |
| Eagle | Eagle copies imported files into its library. Its documentation says there is currently no option to reference the originals by path. | Useful for building an independent reference collection. Include the copies when estimating disk space. [Eagle on file references](https://en.eagle.cool/support/article/does-eagle-support-index-mode-import-or-file-references) |
| Billfish | A local library offers copy, cut and index options. Select the index option before importing to reference originals without storing a second copy. | Search design assets across drives. Moving or renaming an original may require relinking it. [Developer’s import example (Chinese)](https://meta.appinn.net/t/topic/31709) |
| Focus | Open folders, SD cards or mounted network drives directly on a Mac or Windows PC. | The free edition browses and plays footage. Personal and Pro can index it locally for dialogue and visual search. [Focus editions and features](https://use-focus.com/press) |
| ClipCatalog | Scan existing video folders on Windows and keep the catalog on your PC. | Search and shortlist cataloged clips while a shoot drive is unplugged, then reconnect it to get the file. [Searching external drives](https://clipcatalogpro.com/features/external-drives) |
| Daminion | The Windows client lets you catalog files in their current folders or copy them to a destination you choose. | For a team collection, use a shared path that both the server and the people using the files can reach. [Import options](https://daminion.net/docs/importing/) · [System requirements](https://daminion.net/docs/installation/system-requirements/) |
| NeoFinder | Catalog a disk or a folder on a Mac. NeoFinder stores the catalog file separately. | Find archived material by name, date or media details. Update the catalog when the contents of a disk change. [NeoFinder cataloging guide](https://www.cdfinder.de/guide/3/cataloging.html) |
| digiKam | Add an existing photo folder as a collection root on a local disk, removable medium or mounted network share. | Organize photos on Windows, macOS or Linux. You can enable monitoring for changes to albums. [digiKam collection settings](https://docs.digikam.org/en/setup_application/collections_settings.html) |

If you review footage directly on a drive, check which edition covers spoken-line search, lossless trimming and sending a shot to your editor. [Compare ClipKnife and Focus](../../compare/focus/)

## Indexing a drive you already use

1. **Allow space for the index.** Start with one typical project folder. Check how much space its thumbnails, shot previews and vector index use before choosing a drive for the full catalog. Keep a separate backup of the originals.
2. **Check old entries after a path changes.** Moving or renaming a file, or changing the drive letter, can leave an entry pointing to the old path. Check that you can open the new location, then relink or rescan the folder. In ClipKnife, select and add individually imported files again.
3. **Try a search before unplugging.** Let indexing finish, find a familiar shot and note its filename and timecode. Safely eject the drive and run the same query to see which records and previews your tool keeps available offline.

## FAQ

### Will in-place indexing change my files?

When ClipKnife scans an existing folder, it reads the media and leaves each original file, name and path intact. Organizing items into groups also preserves their paths. In tools that offer to write tags into photos or batch-rename files, those separate operations do change files.

### Can I still search after unplugging an external drive?

Yes. Add a folder on the external drive as a ClipKnife media source and let indexing finish on your computer. With the drive unplugged, you can search available catalog entries and see existing shot timecodes and locally retained previews. Reconnect to play the original, export a clip or generate a missing preview. If the index itself is on the unplugged drive, reconnect it before searching. A shared library requires its host to be online.

### Where does ClipKnife keep its index?

ClipKnife uses its local application data folder by default. A SQLite database holds records such as file paths and shots. The vector index for visual search and the preview cache also use local storage. You can choose an index location during advanced setup or migrate the application data later in Settings → Data and Backup. The originals stay on the media drive. [Moving the application data folder](../../manual/#迁移应用数据目录)
