import { regexMatches } from "./regex-pattern.js";

self.onmessage = ({ data: { pattern, flags, text } }) => {
  try {
    postMessage({ matches: regexMatches(pattern, flags, text) });
  } catch (error) {
    postMessage({ error: error.message });
  }
};
