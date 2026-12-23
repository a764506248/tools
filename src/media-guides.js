export const mediaGuides = [
  {
    slug: "install-favicon-ico-png",
    title: "Install a Favicon and Check Why It Is Not Showing",
    description: "Install favicon.ico and PNG icons from a ZIP, check document-relative paths and verify which image your browser actually loaded.",
    tool: "favicon-generator",
    tools: [],
    terms: ["how to install favicon ico and png", "favicon not showing browser tab", "favicon html link tag"],
    related: ["png-compression-file-size"],
    family: "reference",
    date: "2026-12-23",
  },
  {
    slug: "m3u8-to-mp4-ffmpeg",
    title: "Convert an Unencrypted M3U8 Recording to MP4 with FFmpeg",
    description: "Remux a local HLS recording you own into MP4 with FFmpeg. Check its segments, stream codecs and output using a reproducible test clip.",
    tool: "m3u8-player",
    tools: ["video-to-m3u8"],
    terms: ["convert m3u8 to mp4 with ffmpeg", "merge local m3u8 segments to mp4", "ffmpeg m3u8 to mp4 stream copy"],
    related: ["hls-master-vs-media-playlist", "mp4-to-hls", "m3u8-playback-errors"],
    family: "reference",
    date: "2026-12-23",
  },
  {
    slug: "hls-master-vs-media-playlist",
    title: "HLS Master vs Media Playlist: Which M3U8 URL Should You Use?",
    description: "Identify master and media M3U8 playlists, resolve relative variants and segments, and choose the right HLS address for a browser playback test.",
    tool: "m3u8-player",
    tools: ["video-to-m3u8", "url-parser"],
    terms: ["hls master vs media playlist", "m3u8 master playlist vs media playlist", "which m3u8 url to use"],
    related: ["m3u8-playback-errors", "mp4-to-hls", "hls-segment-duration-keyframes"],
    family: "reference",
    date: "2026-12-23",
  },
  {
    slug: "short-url-qr-code-for-print",
    title: "Test a Short URL and QR Code Before Printing",
    description: "Download a QR PNG and check the encoded short URL, redirect destination and print scan before sending a menu, flyer or sign to production.",
    tool: "url-shortener",
    tools: ["qr-code-decoder", "redirect-checker"],
    terms: ["test qr code before printing", "download short link qr code png", "check qr code redirect destination"],
    related: ["qr-code-from-link", "extract-url-from-qr-code", "redirect-final-url"],
    family: "reference",
    date: "2026-12-23",
  },
  {
    slug: "video-to-m3u-playlist",
    title: "Create an M3U Playlist from MP4 Video URLs",
    description:
      "Turn direct MP4 URLs into a downloadable M3U playlist. Test URL order, filenames and query strings, and choose when HLS packaging is needed.",
    tool: "m3u-playlist-generator",
    tools: ["video-to-m3u8", "m3u8-player"],
    terms: ["mp4 urls to m3u playlist", "create m3u from video urls"],
    related: ["mp4-to-hls", "hls-segment-duration-keyframes"],
    family: "reference",
    date: "2026-12-22",
  },
  {
    slug: "hls-segment-duration-keyframes",
    title:
      "HLS Segment Duration — Why a Six-Second Target Produces Longer Parts",
    description:
      "Inspect EXTINF durations, target duration and source keyframes. Reproduce an MP4 stream-copy example and choose a useful HLS segment target.",
    tool: "video-to-m3u8",
    tools: ["m3u8-player"],
    terms: [
      "hls segments longer than hls_time",
      "m3u8 segment duration",
      "ffmpeg hls_time keyframes",
    ],
    related: ["mp4-to-hls", "m3u8-playback-errors", "video-to-m3u-playlist"],
    family: "reference",
    date: "2026-12-22",
  },
  {
    slug: "qr-code-no-url",
    title: "QR Code Has No URL — Read Wi-Fi, Text and Contact Payloads",
    description:
      "Find out why a decoded QR code contains Wi-Fi settings, contact details or plain text. Check the payload and extract a web address when one exists.",
    tool: "qr-code-decoder",
    tools: ["qr-code-generator", "url-parser"],
    terms: [
      "qr code does not contain url",
      "extract link from wifi qr code",
      "qr code to text without camera",
    ],
    related: ["extract-url-from-qr-code", "qr-code-from-link"],
    family: "reference",
    date: "2026-12-22",
  },
];

export const mediaGuideDetails = {
  "mp4-to-hls": `<section class="notes">
    <h2>Convert MP4 to M3U8 in the browser</h2>
    <p>Open <a href="/tools/video-to-m3u8/">Video to M3U8</a> and start with a short H.264 MP4. AAC audio is supported, and a silent video can also be packaged. Choose a target segment duration of 2, 4, 6 or 10 seconds, then select the file. The status moves through engine loading, video reading and ZIP preparation. The engine download happens on first use. Processing then uses the selected file in this browser.</p>
    <p>For an initial check, use a clip you can easily recognize and keep the original file. After the result appears, download hls.zip and extract it. The output summary reports the number of segments and the target duration. Changing the duration setting starts a fresh job for the selected file. Clear discards the active result.</p>
    <h2>Check the playlist beside its media files</h2>
    <pre><code>#EXTM3U
#EXT-X-PLAYLIST-TYPE:VOD
#EXTINF:6.000,
part0000.ts
#EXTINF:2.000,
part0001.ts
#EXT-X-ENDLIST</code></pre>
    <p>This abbreviated eight-second example shows two references. Actual durations depend on your clip. Check that every referenced filename exists beside index.m3u8. Keep spelling and capitalization intact when copying the folder. Uploading the playlist alone leaves the player with missing media requests. The ZIP groups the files for transport, and the media host serves the extracted contents.</p>
    <h2>Test the hosted M3U8 URL</h2>
    <p>Publish the extracted folder, then open its direct HTTPS index.m3u8 address in the <a href="/tools/m3u8-player/">M3U8 player</a>. Check the first frame, audio, a segment transition and the end of the clip. Test seeking near the middle for a longer recording. If playback stops, inspect the first failed browser Network request and follow the <a href="/guides/m3u8-playback-errors/">playback troubleshooting guide</a>.</p>
    <h2>Choose a playlist workflow for your source</h2>
    <p>The browser packager copies the original streams into HLS output. For material requiring different codecs or extra resolutions, prepare the source in an encoding workflow first. If your goal is a list of existing MP4 links, use the <a href="/tools/m3u-playlist-generator/">M3U playlist generator</a>. For segment lengths that exceed the setting, read the <a href="/guides/hls-segment-duration-keyframes/">keyframe and duration example</a>. FFmpeg documents the packaging controls in its <a href="https://ffmpeg.org/ffmpeg-formats.html#hls-2">HLS muxer reference</a>.</p>
  </section>`,
  "m3u8-playback-errors": `<section class="notes">
    <h2>Start with one reproducible playback check</h2>
    <p>Open <a href="/tools/m3u8-player/">M3U8 Player</a>, select Use sample and press Play. Wait for the first frame and let the counter move across a segment boundary. When the public demo works, replace its address with your direct playlist URL and repeat the same steps. Record the browser, the input address with private tokens removed, and the first failing request.</p>
    <h2>Trace the first request that fails</h2>
    <p>Open the browser Network panel before pressing Play. A master playlist may load another playlist before the player requests video and audio segments. Follow that chain in order. A successful response for index.m3u8 covers just that request. The segment names inside the playlist still need working addresses.</p>
    <p>For example, part0000.ts in https://example.org/course/index.m3u8 resolves to https://example.org/course/part0000.ts. Moving only the playlist to another directory changes the destination. Check for a 404 caused by a missing file or changed capitalization. A 403 can come from a permission policy or an expired URL. Renew authorized source links through the hosting application.</p>
    <h2>Check browser access and source encoding</h2>
    <p>An HTTPS page can block an HTTP media request. Inspect both the playlist and child resources for mixed-content messages. When the console reports a cross-origin error, the media host owner needs to configure access for the requesting origin. The browser player contacts the source directly. The relevant browser behavior is described in the <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS">MDN CORS guide</a>.</p>
    <p>If all files arrive but the video still fails, compare the codec with browser support and try a known compatible H.264/AAC source. The player uses native HLS where available and HLS.js in supported environments. On an HLS.js fatal error, the status includes its detail code and the HTTP status when available.</p>
    <h2>Verify a repaired recording from beginning to end</h2>
    <p>After correcting the hosting issue, restart playback with a fresh address, cross the previously failing boundary and seek later in the recording. A local MP4 can be repackaged with <a href="/tools/video-to-m3u8/">Video to M3U8</a>. Keep all extracted files together, and use the <a href="/guides/mp4-to-hls/">MP4 packaging checklist</a> to check the output layout.</p>
  </section>`,
  "extract-url-from-qr-code": `<section class="notes">
    <h2>Extract a URL from a QR code screenshot</h2>
    <p>Save the image on the same device where you are reading it. Open the <a href="/tools/qr-code-decoder/">QR code decoder</a> and choose the screenshot, drag it into the file area or paste an image from the clipboard. You can read a saved QR code without using a second phone or granting camera access.</p>
    <p>The output keeps the decoded text so you can compare the complete path and query string. Recognized HTTP(S) addresses also appear as reviewable links. Check the displayed domain and parameters before opening an address. The tool waits for your click before navigating. Copy or download the text when you need a record of the exact result.</p>
    <h2>Keep enough detail for a reliable scan</h2>
    <p>Try the original image before a compressed chat preview. Crop surrounding UI while keeping a clear border around the code. For a screenshot with several codes, crop to the intended one when you need an unambiguous result. Native barcode detection is used where available. The fallback tries multiple image sizes and both normal and inverted codes. Browser support for the native API is documented by <a href="https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector">MDN</a>.</p>
    <h2>Compare the result with the original link</h2>
    <p>Generate a test QR code for https://example.org/docs?ref=print using the <a href="/tools/qr-code-generator/">QR generator</a>, save the PNG, then decode that saved file. Confirm the result contains the same scheme, hostname, path and ref parameter. This round trip helps separate an image-reading issue from a mistake in the original encoded address.</p>
    <h2>Check a decoded payload that has no website address</h2>
    <p>A Wi-Fi configuration, contact card, ticket number or plain sentence can also be stored in a QR code. The decoder displays the payload and reports when it contains no HTTP(S) URL. Check the <a href="/guides/qr-code-no-url/">QR payload examples</a> before trying to turn the result into a link. You can inspect a recognized address in the <a href="/tools/url-parser/">URL parser</a> to review its parts.</p>
  </section>`,
};
