import { Temporal as fallback } from "@js-temporal/polyfill";
import { discordExample, discordStyles } from "./discord-timestamp.js";

const temporal = globalThis.Temporal || fallback;

export function resolveDiscordDate(date, zone, occurrence) {
  const wall = temporal.PlainDateTime.from(date);
  const earlier = wall.toZonedDateTime(zone, { disambiguation: "earlier" });
  const later = wall.toZonedDateTime(zone, { disambiguation: "later" });
  if (
    !earlier.toPlainDateTime().equals(wall) ||
    !later.toPlainDateTime().equals(wall)
  )
    return { missing: true };
  if (earlier.epochMilliseconds !== later.epochMilliseconds && !occurrence)
    return { offsets: [earlier.offset, later.offset] };
  const chosen = occurrence === "later" ? later : earlier;
  return {
    seconds: Math.floor(chosen.epochMilliseconds / 1000),
    offset: chosen.offset,
  };
}

export function setup(el, t) {
  const get = (id) => el.querySelector("#" + id);
  const form = get("discord-time"),
    date = get("discord-date"),
    zone = get("discord-zone");
  const status = get("discord-status"),
    result = get("discord-result"),
    body = result.querySelector("tbody");
  const offsets = get("discord-offset"),
    occurrence = get("discord-disambiguation");
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const zones = new Set([
    "UTC",
    localZone,
    ...(Intl.supportedValuesOf?.("timeZone") || []),
    discordExample.zone,
  ]);
  get("discord-zones").append(
    ...[...zones].map((name) => {
      const option = document.createElement("option");
      option.value = name;
      return option;
    }),
  );
  form.onsubmit = (event) => event.preventDefault();
  let codes = [];
  function render() {
    result.hidden = true;
    body.replaceChildren();
    codes = [];
    status.textContent = "";
    offsets.hidden = true;
    if (!date.value || !zone.value.trim()) return;
    let time;
    try {
      time = resolveDiscordDate(
        date.value,
        zone.value.trim(),
        occurrence.value,
      );
    } catch {
      status.textContent = t(
        "Check the date or enter a valid IANA time zone, such as Asia/Shanghai.",
        "请检查日期，或输入有效的 IANA 时区，例如 Asia/Shanghai。",
        "日時と有効な IANA タイムゾーン（例 Asia/Tokyo）を確認してください。",
      );
      return;
    }
    if (time.missing) {
      status.textContent = t(
        "This local time was skipped during a clock change. Choose another time.",
        "此时间因时钟调整而不存在，请选其它时间。",
        "時計の切り替えで存在しない時刻です。別の時刻を選んでください。",
      );
      return;
    }
    if (time.offsets) {
      offsets.hidden = false;
      occurrence.replaceChildren(
        new Option(t("Choose offset", "选择偏移", "オフセットを選択"), ""),
        new Option(time.offsets[0], "earlier"),
        new Option(time.offsets[1], "later"),
      );
      return;
    }
    offsets.hidden = occurrence.options.length === 0;
    const instant = new Date(time.seconds * 1000);
    const minutes = Math.round((instant.getTime() - Date.now()) / 60000);
    const relative = new Intl.RelativeTimeFormat(undefined, {
      numeric: "auto",
    });
    const relativePreview =
      Math.abs(minutes) < 60
        ? relative.format(minutes, "minute")
        : Math.abs(minutes) < 1440
          ? relative.format(Math.round(minutes / 60), "hour")
          : relative.format(Math.round(minutes / 1440), "day");
    get("discord-instant").textContent =
      instant.toISOString().replace(".000Z", "Z") + " · UTC" + time.offset;
    for (const [style, format, labels] of discordStyles) {
      const code = `<t:${time.seconds}:${style}>`;
      codes.push(code);
      const row = body.insertRow();
      const snippet = document.createElement("code");
      snippet.textContent = code;
      const label = document.createElement("span");
      label.textContent = t(...labels);
      row.insertCell().append(label, document.createElement("br"), snippet);
      row.insertCell().textContent = format
        ? new Intl.DateTimeFormat(undefined, format).format(instant)
        : relativePreview;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = t("Copy", "复制", "コピー");
      copy.setAttribute(
        "aria-label",
        copy.textContent + " " + label.textContent,
      );
      copy.onclick = () => copyText(code);
      row.insertCell().append(copy);
    }
    result.hidden = false;
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = t(
        "Copied to clipboard.",
        "已复制。",
        "コピーしました。",
      );
    } catch {
      window.prompt(
        t("Copy this code", "复制此代码", "このコードをコピー"),
        value,
      );
    }
  }
  const update = () => {
    occurrence.replaceChildren();
    render();
  };
  date.oninput = zone.oninput = update;
  occurrence.onchange = render;
  get("discord-copy-all").onclick = () => copyText(codes.join("\n"));
  get("discord-now").onclick = () => {
    zone.value = localZone;
    date.value = temporal.Now.plainDateTimeISO(localZone).toString({
      smallestUnit: "second",
    });
    update();
  };
  get("discord-example").onclick = () => {
    zone.value = discordExample.zone;
    date.value = discordExample.date;
    update();
  };
  for (const control of form.querySelectorAll("input,button,select")) control.disabled = false;
  el.dataset.ready = "true";
  get("discord-now").click();
}
