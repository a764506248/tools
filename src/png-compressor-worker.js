import UPNG from "upng-js";

self.onmessage = ({ data: { pixels, width, height, quality } }) => {
  try {
    const colors =
      quality >= 1 ? 0 : Math.max(2, Math.round(quality * 254) + 2);
    const encoded = UPNG.encode([pixels], width, height, colors);
    self.postMessage({ encoded }, [encoded]);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
