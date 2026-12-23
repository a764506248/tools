import { maxImageBytes, maxLinkBytes, linkBytes } from "./sharing.js";

// No canvas, audio or installed font probes. Submit only a digest on explicit publication.
async function browserDigest() {
  const fields = [
    navigator.userAgent,
    navigator.language,
    navigator.hardwareConcurrency,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen.colorDepth,
    Math.min(screen.width, screen.height),
    Math.max(screen.width, screen.height),
    navigator.maxTouchPoints,
  ];
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(fields)),
  );
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export function setup(el, t, $) {
  const kind = $(".share-editor").dataset.kind,
    image = kind === "images";
  const form = $("#publish"),
    submit = $("#publish button"),
    status = $("#feedback"),
    fileInput = $("#picture");
  const result = $("#published"),
    link = $("#published-url"),
    history = $("#history"),
    quota = $("#quota");
  const defaultQuota = quota.textContent;
  const key = "published:" + kind;
  let entries = [],
    current,
    file,
    preview,
    busy = false;
  const messages = {
    daily: t(
      "Daily quota reached for this IP or browser. Try again after midnight (UTC+8).",
      "当前 IP 或浏览器已达到今日上限，请在北京时间零点后重试。",
      "IP またはブラウザの上限です。UTC+8 の午前0時以降にお試しください。",
    ),
    burst: t(
      "Too many requests. Try again in 10 seconds.",
      "请求过快，请 10 秒后重试。",
      "10 秒後に再試行してください。",
    ),
    size: !image
      ? t(
          "The original and encoded URL must each fit within 20,000 bytes.",
          "原网址和编码后的网址都不能超过 20,000 字节。",
          "元の URL とエンコード後の URL はどちらも 20,000 バイト以内にしてください。",
        )
      : t(
          "Choose an image up to 5 MB.",
          "请选用不超过 5 MB 的图片。",
          "5 MB 以下の画像を選択してください。",
        ),
    format: t(
      "Choose a valid JPG, PNG or WebP file, up to 40 megapixels.",
      "请使用有效的 JPG、PNG 或 WebP 图片，像素总数不超过 4000 万。",
      "4,000 万画素以内の JPG、PNG、WebP を選んでください。",
    ),
    url: t(
      "Enter a complete public HTTP or HTTPS URL without credentials.",
      "请输入完整的公开 HTTP 或 HTTPS 网址，不能带用户名或密码。",
      "認証情報を含まない公開 HTTP / HTTPS URL を入力してください。",
    ),
    storage: t(
      "Image storage unavailable. Please retry later.",
      "图片存储暂不可用，请稍后重试。",
      "ストレージを利用できません。後でもう一度お試しください。",
    ),
    unavailable: t(
      "Could not complete the request. Please try again.",
      "请求未完成，请重试。",
      "処理できませんでした。再度お試しください。",
    ),
  };
  function message(text = "", error = false) {
    status.textContent = text;
    status.classList.toggle("error", error);
  }
  function controls() {
    submit.disabled = busy || (image ? !file : tooLong());
    (fileInput || $("#destination")).disabled = busy;
    $("#remove-share").disabled = busy;
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(entries));
    } catch {
      message(
        t(
          "Save this link now. Browser history is unavailable.",
          "浏览器无法保存记录，请及时复制链接。",
          "履歴を保存できません。リンクをコピーしてください。",
        ),
      );
    }
    displayHistory();
  }
  function displayHistory() {
    history.hidden = !entries.length;
    const list = history.querySelector("div");
    list.replaceChildren();
    for (const entry of entries) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = entry.url;
      b.onclick = () => {
        if (busy) return;
        history.open = false;
        message();
        show(entry);
      };
      list.append(b);
    }
  }
  async function show(entry) {
    current = entry;
    link.textContent = entry.url;
    link.href = entry.url;
    result.hidden = false;
    if (!image) {
      const canvas = $("#share-qr");
      canvas.hidden = true;
      const download = $("#download-qr");
      download.disabled = true;
      try {
        const qr = (await import("qrcode")).default;
        if (current !== entry) return;
        await qr.toCanvas(canvas, entry.url, { width: 384, margin: 4 });
        if (current !== entry) return;
        canvas.removeAttribute("style");
        canvas.hidden = false;
        download.disabled = false;
      } catch {}
    }
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      message(t("Copied", "已复制", "コピーしました"));
    } catch {
      window.prompt(
        t("Copy this text", "请复制这段内容", "コピーしてください"),
        value,
      );
    }
  }
  $("#copy-url").onclick = () => copy(current.url);
  if (image) $("#copy-md").onclick = () => copy("![](" + current.url + ")");
  else $("#download-qr").onclick = () => {
    const entry = current;
    $("#share-qr").toBlob((png) => {
      if (current !== entry || !png) return;
      const url = URL.createObjectURL(png);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "short-link-" + entry.code + ".png";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };
  $("#remove-share").onclick = async () => {
    if (
      busy ||
      !confirm(
        t(
          "Delete this public link permanently? Its daily quota will not be restored.",
          "确认永久删除此公开链接及对应内容？删除不会返还今日额度。",
          "公開リンクを削除しますか？当日の枠は戻りません。",
        ),
      )
    )
      return;
    busy = true;
    controls();
    try {
      const res = await fetch("/api/shares/" + current.code, {
        method: "DELETE",
        headers: { "X-Delete-Token": current.token },
      });
      if (!res.ok && res.status !== 404) throw Error("delete");
      entries = entries.filter((x) => x.code !== current.code);
      result.hidden = true;
      current = null;
      message(t("Deleted", "已删除", "削除しました"));
      save();
    } catch {
      message(messages.unavailable, true);
    } finally {
      busy = false;
      controls();
    }
  };
  function changed() {
    message();
    current = null;
    result.hidden = true;
  }
  if (image) {
    const zone = $(".upload-zone"),
      thumb = $("#thumb"),
      fileInfo = $("#file-info"),
      initial = fileInfo.textContent;
    function choose(f) {
      if (busy || !f) return;
      changed();
      if (preview) URL.revokeObjectURL(preview);
      file = null;
      thumb.hidden = true;
      fileInfo.textContent = initial;
      if (f.size > maxImageBytes) message(messages.size, true);
      else if (!["image/jpeg", "image/png", "image/webp"].includes(f.type))
        message(messages.format, true);
      else {
        file = f;
        preview = URL.createObjectURL(f);
        thumb.src = preview;
        thumb.hidden = false;
        fileInfo.textContent =
          f.name + " · " + Math.ceil(f.size / 1024) + " KB";
      }
      controls();
    }
    fileInput.onchange = () => {
      choose(fileInput.files[0]);
      fileInput.value = "";
    };
    if (fileInput.files.length) fileInput.onchange();
    zone.ondragover = (e) => {
      e.preventDefault();
      zone.classList.add("drag");
    };
    zone.ondragleave = () => zone.classList.remove("drag");
    zone.ondrop = (e) => {
      e.preventDefault();
      zone.classList.remove("drag");
      choose(e.dataTransfer.files[0]);
    };
    document.addEventListener("paste", (e) => {
      if (e.clipboardData.files.length) choose(e.clipboardData.files[0]);
    });
  } else {
    $("#destination").oninput = () => {
      changed();
      controls();
    };
  }
  function tooLong() {
    const input = $("#destination");
    const bytes = linkBytes(input.value.trim());
    $("#link-bytes").textContent = bytes.toLocaleString("en-US");
    const over = bytes > maxLinkBytes;
    input.setAttribute("aria-invalid", String(over));
    if (over) message(messages.size, true);
    return over;
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy || (image ? !file : tooLong())) return;
    busy = true;
    controls();
    changed();
    message(
      image
        ? t("Uploading…", "上传中…", "アップロード中…")
        : t("Creating…", "正在生成…", "作成中…"),
    );
    try {
      const response = await fetch("/api/" + kind, {
        method: "POST",
        headers: {
          "X-Browser-Digest": await browserDigest(),
          "Content-Type": image ? file.type : "application/json",
        },
        body: image
          ? file
          : JSON.stringify({ url: $("#destination").value.trim() }),
      });
      const { url, code, token, remaining, reset, error } =
        await response.json();
      if (!response.ok) {
        if (error === "daily")
          quota.textContent = t("0 left today", "今日剩余 0", "本日残り 0 件");
        return message(messages[error] || messages.unavailable, true);
      }
      quota.textContent = t(
        remaining + " left today",
        "今日剩余 " + remaining,
        "本日残り " + remaining + " 件",
      );
      setTimeout(
        () => (quota.textContent = defaultQuota),
        Math.max(0, reset - Date.now()),
      );
      const entry = { url, code, token };
      entries = [entry, ...entries].slice(0, 100);
      message();
      save();
      await show(entry);
    } catch {
      message(messages.unavailable, true);
    } finally {
      busy = false;
      controls();
    }
  };
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(stored))
      entries = stored
        .filter(
          (x) =>
            /^https?:\/\//.test(x?.url) &&
            /^[\w-]{10,20}$/.test(x.code) &&
            /^[\w-]{32}$/.test(x.token),
        )
        .slice(0, 100);
  } catch {}
  displayHistory();
  controls();
}
