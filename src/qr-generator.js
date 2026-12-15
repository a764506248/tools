import QRCode from "qrcode";

export function setup(el, t, $) {
  const input = $("#input");
  const canvas = $("#preview canvas");
  const download = $("#download");
  const status = el.querySelector('[role="status"]');
  const message = status.querySelector("span");
  const empty = message.textContent;
  const tooLong = t(
    "This text is too long for one QR code. Shorten it to try again.",
    "内容超出二维码容量，请缩短后重试。",
    "QR コードの容量を超えています。入力を短くしてください。",
  );
  let frame;
  function reset(error) {
    canvas.hidden = true;
    status.hidden = false;
    status.classList.toggle("error", !!error);
    message.textContent = error || empty;
  }
  function update() {
    cancelAnimationFrame(frame);
    download.disabled = true;
    $("#length").textContent =
      input.value.length > 5596
        ? "…"
        : new TextEncoder().encode(input.value).length + " B";
    if (!input.value) return reset();
    // Even numeric-only data cannot exceed 5,596 digits at level M.
    if (input.value.length > 5596) return reset(tooLong);
    frame = requestAnimationFrame(async () => {
      try {
        await QRCode.toCanvas(canvas, input.value, {
          width: 768,
          margin: 4,
          errorCorrectionLevel: "M",
        });
        // Keep the PNG at full resolution while CSS sizes the preview.
        canvas.removeAttribute("style");
        status.hidden = true;
        canvas.hidden = false;
        download.disabled = false;
      } catch (error) {
        reset(
          error.message.includes("too big")
            ? tooLong
            : t(
                "Could not generate the QR code. Please try again.",
                "二维码生成失败，请重试。",
                "QR コードを作成できませんでした。もう一度お試しください。",
              ),
        );
      }
    });
  }
  input.oninput = update;
  $("#sample").onclick = () => {
    input.value = $("#how figure code").textContent;
    input.select();
    update();
  };
  $("#clear").onclick = () => {
    input.value = "";
    input.focus();
    update();
  };
  download.onclick = () => {
    const link = document.createElement("a");
    link.download = "qr-code-generator.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };
  update();
}
