self.onmessage = ({ data: { pattern, text } }) => {
  try {
    const regex = new RegExp(pattern, "gu"),
      matches = [];
    for (const m of text.matchAll(regex)) {
      matches.push({
        index: m.index,
        match: m[0],
        captures: m.slice(1),
        groups: m.groups,
      });
      if (matches.length === 1000) break;
    }
    postMessage({ matches });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
