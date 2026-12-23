A menu QR code can scan correctly and still send customers to the wrong page. Before printing, verify the image, the short URL it encodes and the destination after the redirect. Keep those three checks separate so you can tell which piece needs to change if a proof fails.

## Start with the exact destination

Copy the public HTTPS address from the page you want readers to see. For a menu with language and table parameters, keep the full query string. An illustrative input is `https://example.org/menu?lang=en&table=12`. Replace the sample host with your actual menu before creating a public link. Open it in an anonymous browser session to check that visitors can reach it without your account.

Paste that input into BinoryTools URL Shortener and create the short link. Copy the resulting short URL into your project records. Then use **Download QR PNG** to save the image that encodes it. Use the downloaded file in the print layout so you can scan the same asset that readers will see.

## Read the QR image before testing the redirect

Open the downloaded PNG in QR Code Decoder and compare the raw result with the short URL you saved. The decoded text should match the short URL exactly. If it shows an older code, replace the image in the layout before testing anything on the server.

Then open the decoded short URL on a device without your signed-in browser session. Verify the final page, language and any required query values. Keep the final destination available and public for the time that the printed material will be used. Avoid putting a login token or other private credential in any address you plan to print.

## Compare the browser result with the final status

Use Redirect Checker to see the last response of a browser-readable redirect. Start with HEAD. If the destination rejects HEAD or responds differently from a normal visit, retry with GET. Cross-origin restrictions can hide a response from the checker, so use browser navigation as the hands-on confirmation for your printed code.

If visitors land on a different language or see a missing-page error, record the short link, the final page and the specific query values supplied. This gives you enough information to decide whether the artwork contains the wrong QR image, the stored address was wrong or the destination page itself needs a fix.

## Test a real print proof

Leave a clear margin around the QR code and preserve strong contrast between foreground and background. Place a proof at the same distance and lighting the audience will encounter. Test the print with the phones you have available, then enlarge the code or improve contrast if recognition is inconsistent. A successful scan of a zoomed-in screen image does not measure the printed experience.

Save the exact PNG, intended URL and date of the proof. The shortener stores management history in the browser used to create the link. Keep that browser history available if you expect to manage or delete the published link later. A downloaded PNG remains an image even if its short URL or destination becomes unavailable, so repeat the destination check before reprinting.

For a direct code with no intermediate short URL, use QR Code Generator with the target page address. To compare an existing QR image with its source address, follow the related screenshot extraction guide.
