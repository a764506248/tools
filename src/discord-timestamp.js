export const discordStyles = [
  ["t", { timeStyle: "short" }, ["Short time", "简短时间", "短い時刻"]],
  [
    "T",
    { timeStyle: "medium" },
    ["Time with seconds", "含秒时间", "秒付き時刻"],
  ],
  ["d", { dateStyle: "short" }, ["Short date", "简短日期", "短い日付"]],
  ["D", { dateStyle: "long" }, ["Long date", "长日期", "長い日付"]],
  [
    "f",
    { dateStyle: "long", timeStyle: "short" },
    ["Date and time", "日期和时间", "日付と時刻"],
  ],
  [
    "F",
    { dateStyle: "full", timeStyle: "short" },
    ["Full date and time", "完整日期和时间", "曜日付き日時"],
  ],
  [
    "s",
    { dateStyle: "short", timeStyle: "short" },
    ["Short date and time", "简短日期和时间", "短い日時"],
  ],
  [
    "S",
    { dateStyle: "short", timeStyle: "medium" },
    ["Short date with seconds", "简短日期和含秒时间", "秒付きの短い日時"],
  ],
  ["R", null, ["Relative time", "相对时间", "相対時刻"]],
];
export const discordExample = {
  date: "2027-01-15T19:00",
  zone: "America/New_York",
};

export function discordEditor(t) {
  return `<form id="discord-time">
    <div class="options">
      <label>${t("Date and time", "日期与时间", "日時")} <input id="discord-date" disabled type="datetime-local" step="1" required></label>
      <label>${t("Event time zone", "活动时区", "イベントのタイムゾーン")}
        <input id="discord-zone" disabled required list="discord-zones" spellcheck="false" autocomplete="off" placeholder="America/New_York">
      </label>
      <datalist id="discord-zones"></datalist>
      <button id="discord-now" disabled type="button">${t("Now", "现在", "現在")}</button>
      <button id="discord-example" disabled type="button">${t("Use example", "填入示例", "サンプル")}</button>
    </div>
    <p class="work-hint">${t("Choose the event's time zone. Paste a generated code into a Discord message as plain text. Each reader sees it in their own time zone.", "选择活动所在时区，把生成的代码作为普通文本粘贴到 Discord。每位读者会看到自己的本地时间。", "イベントのタイムゾーンを選び、コードを Discord のメッセージに貼り付けます。表示は各閲覧者のタイムゾーンに合わせて変わります。")}</p>
    <div id="discord-offset" hidden><label>${t("This time occurs twice. Choose the UTC offset.", "此时间出现两次，请选择 UTC 偏移。", "この時刻は2回あります。UTC オフセットを選んでください。")} <select id="discord-disambiguation" disabled></select></label></div>
    <p role="status" id="discord-status"></p>
    <div class="notes" id="discord-result" hidden>
      <div class="bar"><strong>${t("Discord codes", "Discord 时间代码", "Discord コード")}</strong><button type="button" id="discord-copy-all" disabled>${t("Copy all", "复制全部", "すべてコピー")}</button></div>
      <p id="discord-instant"></p>
      <p class="work-hint">${t("Previews use this browser's local time and language.", "预览采用此浏览器的本地时间和语言。", "プレビューはこのブラウザのローカル時刻と言語を使います。")}</p>
      <table><thead><tr><th>${t("Code", "代码", "コード")}</th><th>${t("Local preview", "本地预览", "ローカル表示")}</th><th></th></tr></thead><tbody></tbody></table>
    </div>
  </form>`;
}
