I reproduced a PNG compression problem with a 248-byte image. I opened it in Image Compressor, selected PNG, moved Quality from 100 to 78 and then to 20, and downloaded each result. Every download was still 248 bytes. Comparing the files showed that the tool had kept the original each time. That explained why the slider appeared ineffective for this image.

I then tested a transparent pattern and a multicolored texture. Their results changed substantially. I checked which encoder handled PNG, whether the output changed pixels, and whether the downloaded file was actually smaller.

## Reproduce the unchanged file

I made three synthetic 256 × 192 PNGs. You can save the same inputs and repeat the experiment with the current tool.

- [Four-color blocks, 248 bytes](/fixtures/png-compression/flat.png)
- [Transparent circle with a half-transparent ring, 1,121 bytes](/fixtures/png-compression/transparent.png)
- [Deterministic multicolored texture, 166,587 bytes](/fixtures/png-compression/texture.png)

Open Image Compressor, select the first file, choose PNG and set Max width to 256. Wait for the preview after each quality adjustment, then download the result. I used the browser's file chooser and download button for every measurement below.

The experiment ran on December 21, 2026 in the ChatGPT in-app browser on macOS. Its reported browser engine was Chrome 159.0.0.0. These are observed sizes for these exact files. Another browser or encoder version can produce different output.

| Source | Original bytes | PNG quality 100 | PNG quality 78 | PNG quality 20 |
| --- | --- | --- | --- | --- |
| Four-color blocks | 248 | 248, original kept | 248, original kept | 248, original kept |
| Transparent circle | 1,121 | 697 | 720 | 720 |
| Multicolored texture | 166,587 | 124,322 | 38,605 | 24,992 |

All outputs in this table remained 256 × 192. The flat image was already efficiently encoded. The transparent circle also showed that moving the quality slider downward can produce a slightly larger PNG. Measuring each candidate matters more than assuming a steady size reduction.

## Check what the PNG quality slider controls

I traced this tool's PNG path to its UPNG.js worker. Quality values below 100 set a color-count target. Quality 78 maps to 200 colors, quality 20 to 53 colors, and quality 100 passes zero to UPNG, which requests all-color encoding of the supplied canvas pixels. The target is a limit used during quantization, and an image may contain fewer colors already.

Color reduction can change pixel values. After decoding the downloaded texture, I found pixel changes at quality 78 and 20. At quality 100, its decoded RGBA pixels matched the opaque source. The PNG file itself still became smaller through a different encoding of those pixels.

Browser-native canvas.toBlob handles its quality argument for supported lossy formats such as JPEG and WebP. A tool that relies only on native PNG export may have a slider with no PNG quality effect. Binorytools uses the separate worker described above. I checked both the documented browser API and the site's implementation to establish that distinction. [MDN canvas.toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob), [UPNG encoder documentation](https://github.com/photopea/UPNG.js#encoder)

## Understand why the original file is returned

The compressor compares the candidate with the source when both dimensions and MIME type remain the same. If the encoded file is equal to or larger than the source, the download uses the original file. The preview explains that the encoded file is no smaller and the original was kept.

I compared all three flat-image downloads byte for byte with the source. They matched exactly. This behavior explains the unchanged size without requiring a failed encoder. A PNG encoder can choose different filters, palette layouts and compression strategies, each adding a different amount of overhead for a small image.

Check the output dimensions and format before expecting this fallback. Resizing and format conversion create a different output contract, so a larger result can still be returned and clearly labeled.

## Compare dimensions and WebP using the same source

I reopened each original for the following comparisons. For the PNG resize, I set Max width to 128 and Quality to 78. For WebP, I kept Max width at 256 and Quality at 78.

| Source | PNG at 128 × 96, quality 78 | WebP at 256 × 192, quality 78 |
| --- | --- | --- |
| Four-color blocks | 173 bytes | 762 bytes |
| Transparent circle | 562 bytes | 2,012 bytes |
| Multicolored texture | 10,597 bytes | 23,530 bytes |

WebP reduced the texture considerably, while both simple PNG graphics became larger after conversion. Halving width and height left one quarter of the pixels, changing the image's usable resolution. I checked the dimensions of the downloaded files alongside their byte counts. For a JPEG resizing workflow, continue with the existing WebP guide. [Resize a JPEG and export WebP](/guides/compress-image-webp/)

## Inspect transparency and the meaning of quality 100

The transparent fixture contains 30,036 fully transparent pixels, 8,536 half-transparent pixels and 10,580 opaque pixels. At the original dimensions, every downloaded PNG and WebP preserved those alpha values in this experiment. I also checked the browser's input and output previews for the circle and ring.

I found RGB changes in the transparent image even at quality 100. Canvas drawing and readback can change color values associated with partial or complete transparency. Quality 100 skips the worker's color reduction, while the browser still decodes and draws the input. File metadata can change during canvas export. A requirement for the original bytes is best checked by comparing the downloaded file with the source.

## My repair and verification checklist

1. Keep the original and record its exact bytes, dimensions and format.
2. Start with PNG quality 100 at the original dimensions, then test lower settings while inspecting edges and fine detail.
3. Read the preview's original-file message when the size stays unchanged.
4. Compare WebP from the same original if the destination accepts it, and measure that output too.
5. Reduce dimensions only when the target display or upload requirement permits it.
6. Open the downloaded image and verify transparency, dimensions and the detail the receiving application needs.

During this investigation I found an outdated FAQ saying the quality slider had little effect on PNG. I updated it to explain the current color-reduction worker, clarified the quality-100 note, and corrected the original-file message to cover equal-sized candidates. The downloadable examples make these checks repeatable as the tool evolves.
