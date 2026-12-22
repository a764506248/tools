You have three MP4 addresses and want to play them in order. A video-to-M3U workflow starts with those existing addresses and writes a small text playlist. Open the Video to M3U Playlist Generator, paste one direct HTTP(S) media URL per line and click Run. The generated file preserves your input order and can be downloaded as `.m3u`.

## Generate a two-video playlist

Start with these illustrative addresses. Replace them with videos on a host you control before testing playback. The example.org paths demonstrate the input format and have no accompanying demonstration media.

```text
https://example.org/video/lesson-1.mp4
https://example.org/video/lesson-2.mp4?version=2
```

The generator produces the following text. The first row identifies an extended playlist. Each `EXTINF` row supplies a display title. The value `-1` represents an unspecified duration for this generated list. Each following row keeps the original media address, including its query string.

```text
#EXTM3U
#EXTINF:-1,lesson-1.mp4
https://example.org/video/lesson-1.mp4
#EXTINF:-1,lesson-2.mp4
https://example.org/video/lesson-2.mp4?version=2
```

Copy the result into a text editor and compare both URL rows with the input. Swap the input rows and run the generator again. The output should follow the new order. If you repeat an address, its repeated position remains in the list. Blank input rows are skipped. These checks make the behavior reproducible before you add a longer collection.

## Check the address behind every entry

Use direct media URLs that the intended player can access. A sharing page may return HTML containing buttons and a player. Test the response from your own media host and confirm it serves the expected video. A session-specific address can expire after the playlist has been generated, so retain a way to obtain a fresh authorized link.

The generator performs local text processing and keeps up to 1,000 entries per run. It accepts HTTP and HTTPS addresses and reports malformed entries. Embedded usernames, passwords and raw whitespace are rejected. Percent-encode a space in a filename before pasting it. Signed query parameters remain part of the output, so review the saved file before sharing any private source address.

## Open and verify the downloaded M3U

Save the generated `.m3u` file and open it in a player that supports ordinary video playlists. Test the first entry, advance to the second and confirm the order. Different players have different codec and remote-access support. A playlist can be syntactically readable while one of its referenced videos is unavailable to that player.

The original video files stay at their existing addresses. Moving a video, changing its access policy or deleting it requires updating the affected URL. For a collection intended to remain usable, keep a source list alongside the playlist so you can regenerate it after a hosting change.

## Choose HLS packaging when you need segments

An HLS workflow creates a media playlist whose entries describe video segments. The site's Video to M3U8 tool accepts a local MP4 and packages its tracks into `index.m3u8` and TS segments. Its download is a ZIP that you extract and host as a complete folder. The MP4 conversion guide covers that workflow, including the playback check after publication.

Choose the workflow by describing the desired result. For an ordered list of existing full-video addresses, use the M3U generator. For a local clip that needs HLS packaging, use Video to M3U8 and review the segment duration guide. The HLS player is intended for direct HLS playlist URLs. The protocol's playlist structure is documented in [RFC 8216](https://www.rfc-editor.org/rfc/rfc8216.html#section-4).
