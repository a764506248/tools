const button = document.querySelector("#pledge-button");
const count = document.querySelector("#pledge-count");
const label = document.querySelector("#pledge-label");
const status = document.querySelector("#pledge-status");

button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Recording your pledge…";
  try {
    const response = await fetch(button.dataset.endpoint, {
      method: "POST",
      credentials: "same-origin",
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Please try again shortly.");
    count.textContent = Number(result.total).toLocaleString("en-US");
    label.textContent = `${result.total === 1 ? "pledge" : "pledges"} to stop using Claude`;
    button.textContent = "Your pledge is recorded ✓";
    status.textContent = result.counted
      ? "Your pledge has been added. Thanks for making your choice count."
      : "Thanks. Your browser has already added one pledge.";
  } catch (error) {
    button.disabled = false;
    status.textContent = error.message;
  }
});

document.querySelectorAll("[data-copy-command]").forEach((copy) => {
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(
        copy.closest(".command").querySelector("code").textContent,
      );
      copy.textContent = "Copied ✓";
    } catch {
      copy.textContent = "Select the command to copy";
    }
  });
});
