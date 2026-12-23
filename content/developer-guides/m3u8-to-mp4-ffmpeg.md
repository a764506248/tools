If you own an unencrypted HLS recording and have its M3U8 playlist and segment files, FFmpeg can often package those existing streams into one MP4. This guide uses local files from a recording that has finished. You need FFmpeg and a complete set of media segments.

## Confirm that the export folder is complete

Consider a local folder containing `index.m3u8`, `part0000.ts` and `part0001.ts`. Open the playlist in a text editor. A media playlist lists segment URIs below `EXTINF` duration rows. Keep each segment at the path referenced by the playlist. For an export from [Video to M3U8](/tools/video-to-m3u8/), unzip the result into one directory before running the conversion.

Check for `EXT-X-ENDLIST`, which marks the end of a completed playlist. Use an unencrypted copy of media you own or are authorized to export. This local workflow reads the playlist and its referenced segments, so the playlist alone does not contain enough data to create an MP4.

## Create a short fixture if you need a known input

From an empty test directory, generate a four-second H.264 clip and split it with a two-second target. These source files are synthetic and silent. The `libx264` encoder is required for this fixture.

```bash
ffmpeg -f lavfi -i testsrc2=size=160x90:rate=25 -t 4 \
  -c:v libx264 -g 50 -sc_threshold 0 -f hls -hls_time 2 \
  -hls_playlist_type vod -hls_segment_filename 'part%04d.ts' index.m3u8
```

Open the generated playlist and check that the listed files exist beside it. For a source copied from another directory, compare the exact file names and case before trying to merge it.

## Copy the streams into MP4

Run the following command from the folder containing the playlist. It keeps the first video track and the first audio track if one exists. The output is a separate file.

```bash
ffmpeg -i index.m3u8 -map 0:v:0 -map '0:a:0?' -c copy \
  -movflags +faststart recording.mp4
```

Stream copy preserves the encoded video and audio when the streams are compatible with the MP4 container. The format wrapping changes. The `faststart` option relocates MP4 metadata so software downloading the resulting file can start reading it earlier. When a stream is incompatible, inspect its codec and plan a deliberate encode using the requirements of the intended playback device.

## Verify the finished file

Play the MP4 from the start and across the first segment boundary. For the synthetic fixture, playback should cover about four seconds and the picture should remain continuous across the two-second point. For your own file with audio, listen at a segment boundary and near the end. Compare the runtime with the sum of media-playlist durations to catch missing portions.

Use the [official FFmpeg manual](https://ffmpeg.org/ffmpeg.html#Streamcopy) for the mapping and stream-copy options. If your source is a master playlist, consult the [master versus media playlist guide](/guides/hls-master-vs-media-playlist/) to identify the rendition you mean to archive.
