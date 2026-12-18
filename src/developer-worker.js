import { performDeveloperTool } from "./developer-tools.js";
self.onmessage = async ({ data }) => {
  try {
    self.postMessage({
      result: await performDeveloperTool(data.id, data.source, data.options),
    });
  } catch (error) {
    self.postMessage({ error: error.message, code: error.code });
  }
};
