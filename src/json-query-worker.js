import { queryJSON } from "./json-query.js";
self.onmessage = ({ data: { source, expression } }) => {
  try {
    self.postMessage(queryJSON(source, expression));
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
