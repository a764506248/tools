export function m3uPlaylist(source) {
  const lines = source
    .split(/\r?\n/)
    .map((line, index) => ({ value: line.trim(), number: index + 1 }))
    .filter((line) => line.value);
  if (!lines.length || lines.length > 1000)
    throw Error("Enter between 1 and 1,000 HTTP(S) media URLs, one per line.");
  const entries = lines.map(({ value: line, number }) => {
    let url;
    try {
      url = new URL(line);
    } catch {
      throw Error("Invalid media URL on line " + number);
    }
    if (
      !/^https?:\/\//i.test(line) ||
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      /[\u0000-\u0020\u007f]/.test(line)
    )
      throw Error(
        "Use an HTTP(S) URL without credentials or whitespace on line " +
          number,
      );
    let title = url.pathname.split("/").filter(Boolean).at(-1) || url.hostname;
    try {
      title = decodeURIComponent(title);
    } catch {
      /* Keep the encoded filename. */
    }
    title = title.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ");
    return "#EXTINF:-1," + title + "\n" + line;
  });
  return "#EXTM3U\n" + entries.join("\n") + "\n";
}
