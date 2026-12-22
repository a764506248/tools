A QR code can successfully decode into a Wi-Fi configuration, a contact card or a short reference number. If you expected a website, inspect the raw payload first. Open the QR Code Decoder, choose the saved image and read the text result. Recognized HTTP(S) addresses appear as reviewable links beside the output.

## Compare a web link with a Wi-Fi payload

Generate two test images using the QR Code Generator and decode the saved PNG files. Use the following synthetic inputs in separate runs. The first should produce a web-address link. The second should display its Wi-Fi configuration as text and report that the payload has no HTTP(S) URL.

```text
https://example.org/menu?table=12
```

```text
WIFI:T:WPA;S:DemoGuest;P:example-password;;
```

The network name and password in this example are invented. Replace a real network password with test data before sharing a screenshot. A Wi-Fi payload configures a connection on compatible devices. Ask the network owner for a website address when that is what you need. A QR reader cannot infer a public page from a network name alone.

## Inspect a contact card or a reference number

A saved code may contain a contact-like payload with several lines. Compare the decoded text against the original before importing it into an address book. This minimal fixture has a name but no website field, so there is no website to extract from it.

```text
BEGIN:VCARD
VERSION:3.0
FN:Demo Person
END:VCARD
```

Another code might simply contain `ORDER-1042`. That string could refer to an entry in the issuer's application. Check the accompanying document or ask the issuer how the reference is intended to be used. Adding an assumed hostname would create a destination chosen by you, with no evidence that it matches the code's original meaning.

## Review an address before opening it

For a genuine website payload, check the complete hostname, path and query string in the decoded result. The decoder provides the address for review and waits for your click to open it. The URL Parser can split the address into its components when a long query string is hard to inspect.

A QR code that contains several whitespace-separated HTTP(S) URLs can produce several review links. Keep the full raw text when comparing such a payload, because context around an address may matter. Embedded-credential URLs remain available in the decoded text for inspection and are excluded from the convenience links.

## Retry an unreadable screenshot carefully

When the decoder reports that it found no code, try the original-resolution image. A compressed preview may erase small squares or merge adjacent ones. Crop away chat messages and other UI while keeping a clear border around the intended code. If multiple codes appear together, crop to the one you mean to inspect.

The reader uses native barcode detection when the browser provides it and a JavaScript fallback for other environments. The fallback tries two bounded image sizes and both normal and inverted patterns. Image quality still determines whether enough data survives for a successful scan. Native API availability varies, as shown in the [MDN BarcodeDetector documentation](https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector).

## Keep a reproducible decoding check

Save a copy of your synthetic input, its generated PNG and the decoded text. A successful round trip for the website fixture should retain `https`, the hostname, `/menu` and `table=12`. A successful round trip for the Wi-Fi fixture should retain its configuration text. Comparing each fixture with its own expected output gives a precise test for both cases and helps you describe an image-reading problem clearly.
