# How can I share searchable NAS or computer media over a LAN?

ClipKnife LAN sharing lets one Windows computer publish indexed media for another computer to search and use with read-only access. Sharing is off by default and intended for trusted local networks. It is not cloud sync or collaborative online editing.

## Where are originals and indexes stored?

The host must run ClipKnife, hold a valid license and have access to the selected media sources. A NAS is not itself a ClipKnife server: typically, a Windows computer accesses and indexes NAS media, then provides shared search to other computers.

The receiving computer connects to the media scope published by the host. Previews and on-demand downloads require the host and original files to be online. Full offline access to all shared content is not promised.

## Set up a shared connection

1. Configure and index media sources on the host, then confirm that local search and file access work.
2. Enable LAN sharing and publish only the media sources you intend to share.
3. Add a connection on the other computer, pair as instructed and verify the accessible scope.
4. Save the connection and confirm its status in the source list. A successful pairing test does not mean the connection has been saved.
5. Search and preview the shared library, downloading original files only when needed.

For exact controls and path mapping, see the [LAN sharing manual](../../manual/#在局域网内共享-nas-或各自电脑上的素材).

## What is transferred?

Search terms are sent to the selected host. Image search in a shared library also sends the query image you explicitly choose. The host can provide authorized devices with results, shots, subtitles, thumbnails, previews and originals on demand. These transfers do not pass through ClipKnife's public servers.

Sharing currently uses unencrypted HTTP. Connection settings and credentials are stored locally, so use it only on a trusted LAN. Do not expose the sharing port to the public internet. You can disable sharing or revoke a device's connection. See the [privacy notice](../../privacy/en/) for the full boundaries.

## Which operations are limited?

Shared results are read-only; they do not directly support local group membership, remote tag editing or remote shot export. To use them in a local workflow, first obtain the local files through the available controls and confirm the intended use.

"Clean downloaded copies" removes only the copies ClipKnife stores for that shared library. It does not delete NAS files, originals on the host or copies from other shared libraries. Removing a connection and cleaning its downloads are separate operations.

## Troubleshooting access

Check that both devices are on the expected network and the host is running with a valid license. Then check the saved connection, published scope, disk permissions and original-file availability. If versions are incompatible, update ClipKnife on both computers and pair again. Do not open public internet ports to work around a LAN configuration issue.

## Learn more

Related help: [sharing FAQ](../../faq/#nas-素材是否需要每台电脑重复建库) and [media source manual](../../manual/#3.-添加和管理素材源).

[Download ClipKnife for Windows](../../download/) · [Manage multiple drives](../manage-multiple-drives/) · [All use cases](../)
