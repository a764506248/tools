A player can accept two M3U8 addresses from the same HLS package, yet one offers several quality levels and the other plays only a single rendition. The file contents explain the difference. In HLS, a master playlist lists alternatives, while a media playlist lists the segments that make up one rendition. Check the first few tags to choose the address that matches your test.

## Start with the tags inside the file

Open the playlist you control as text and check for `#EXT-X-STREAM-INF`. The next line normally references a variant playlist. Here is a synthetic master playlist for two renditions.

```text
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360
360p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720
720p/index.m3u8
```

An HLS media playlist contains `#EXTINF` rows followed by the actual segment addresses. A media playlist may also contain tags for initialization data, byte ranges or discontinuities. Start with the segment rows to understand the file layout.

```text
#EXTM3U
#EXT-X-TARGETDURATION:4
#EXTINF:4.000,
part0000.ts
#EXTINF:3.000,
part0001.ts
#EXT-X-ENDLIST
```

You can see this structure in the ZIP from BinoryTools Video to M3U8. Its `index.m3u8` is already a playable media playlist when the segments are hosted beside it. A one-rendition package needs no master playlist to start playback.

## Use the master for adaptive playback

Open M3U8 Player and paste the direct master playlist URL when you want to test a stream that offers several renditions. The player can choose among the compatible variants. Start playback, then inspect the Network panel to confirm which child playlist was requested. For live HLS, watch whether that media playlist continues refreshing.

When the test concerns only 720p, open its media playlist directly. This makes a rendition-specific issue easier to isolate. Keep the same browser and source host for both checks. If the master loads but 720p fails, compare the two requests and inspect the first segment under the 720p path.

Some real master playlists provide audio or subtitles as separate renditions. Opening a video media playlist directly can omit those associated tracks. Use the master playlist to check the complete playback experience, including its intended audio and subtitle options.

## Resolve every relative path against its own playlist

Suppose the master address is `https://example.org/course/master.m3u8`. Its child `720p/index.m3u8` resolves to `https://example.org/course/720p/index.m3u8`. A segment named `part0000.ts` in that child resolves under `/course/720p/`. Moving the child file without changing its references changes where the player looks for its segments.

Treat these example.org addresses as a layout example. For a real playback test, use media you control and test the discovered addresses directly. Compare the exact path and capitalization when a child request returns 404. If the browser reports a cross-origin problem, the manifest, child playlist and segment responses each need the required permissions.

## Confirm the test outcome

Record the input playlist, child rendition and first successful or failing media request. Let playback cross a segment boundary before calling the stream healthy. For a recording, seek near the end as a second check. For live media, verify that the playback window advances without losing the player.

Read the [HLS specification on playlists](https://www.rfc-editor.org/rfc/rfc8216.html#section-4) for the master and media tags. Use the related playback troubleshooting guide when the same playlist succeeds in one browser and fails in another.
