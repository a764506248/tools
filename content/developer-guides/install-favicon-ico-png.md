A favicon can be generated correctly and still fail to appear in a tab. The easiest way to isolate the problem is to check the image, the link in the page’s head and the HTTP response independently. Start with a simple local icon fixture so you can tell what the browser actually loaded.

## Generate a package and check the small images

Open [Favicon Generator](/tools/favicon-generator/) and choose a logo image you control. Download the ZIP. It contains the multi-size ICO, separate PNGs, a web manifest and a file named `favicon-links.html`. Open `favicon-16x16.png` at its actual size. A wordmark that looks sharp at 512 pixels can be unreadable at 16. If that happens, export a simpler mark with a clear silhouette and generate the package again.

The generator scales the image inside a square canvas and keeps the surrounding area transparent. For a wide logo, prepare a compact variant of the mark before exporting. Check it against both light and dark tab backgrounds. The same logo’s transparent margin can make it look smaller than expected even if the file dimensions are correct.

## Add the icon links to the page head

Place the generated files at the document root if you use the sample paths below. Paste the generated lines into the head of each layout that should show the icon.

```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="64x64" href="/favicon-64x64.png">
<link rel="apple-touch-icon" sizes="180x180" href="/favicon-180x180.png">
<link rel="manifest" href="/site.webmanifest">
```

For a site deployed under `/project/`, adjust the leading paths to point there, for example `/project/favicon-64x64.png`. Keep the manifest’s icon files beside the manifest. Its icon references are relative to the manifest file; this lets the icon directory move with it. Inspect the final HTML of the deployed site to catch paths modified by a framework or site generator.

## Confirm each response in the browser

Open the declared PNG address in a new tab first. You should see the actual icon. Some deployments return an HTML app shell for a missing file with status 200, so check the response body and content type as well as the status. A real PNG served with an image content type establishes that the static asset is reachable.

Reload the page with DevTools Network open and filter for `favicon`. Check that the requested path matches the link tag, and remove stale icon declarations if the page has several from different layouts. Open an anonymous browser session to see whether a previous cached icon accounts for a discrepancy.

## Check the separate search appearance rules

A working browser-tab favicon is a useful first milestone. Google applies its own [favicon requirements and crawl behavior](https://developers.google.com/search/docs/appearance/favicon-in-search). Check the icon declaration on the homepage, make the icon URL reachable to crawlers and use a square file with a stable URL. Keep the image and site accessible through recrawls. Google controls whether and when the icon appears in search results.

Keep a minimal record of the file URL and the tested page. That makes the next icon change easier to diagnose than clearing browser data without knowing which asset was used.
