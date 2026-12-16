// Input has already passed strict JSON validation. Index the original tokens
// rather than reserializing JS values (duplicate names and long IDs matter).
export function indexTree(source, t = (en) => en) {
  const nodes = [];
  let parent = null,
    key;
  for (const m of source.matchAll(
    /"(?:[^"\\]|\\.)*"|[{}\[\]]|[^\s"{}\[\],:]+/g,
  )) {
    const token = m[0];
    if (token === "}" || token === "]") {
      parent.end = m.index + 1;
      parent.after = nodes.length;
      parent = parent.parent;
      continue;
    }
    if (parent?.type === "object" && !key) {
      key = {
        start: m.index,
        end: m.index + token.length,
        name: JSON.parse(token),
      };
      continue;
    }
    if (nodes.length >= 100000)
      throw new RangeError(
        t(
          "Tree view supports 100,000 nodes. Use Format for larger documents.",
          "树视图最多显示 10 万个节点，较大文件请切换到格式化。",
          "ツリー表示は10万ノードまでです。整形表示に切り替えてください。",
        ),
      );
    const type =
      token === "{"
        ? "object"
        : token === "["
          ? "array"
          : token[0] === '"'
            ? "string"
            : token === "null"
              ? "null"
              : /^[tf]/.test(token)
                ? "boolean"
                : "number";
    const node = {
      id: nodes.length,
      parent,
      depth: parent ? parent.depth + 1 : 0,
      key,
      name: key?.name ?? (parent ? parent.count : "$"),
      type,
      start: m.index,
      end: m.index + token.length,
      after: nodes.length + 1,
      count: 0,
      value: type === "string" ? JSON.parse(token) : token,
    };
    if (parent) parent.count++;
    nodes.push(node);
    key = undefined;
    if (type === "object" || type === "array") parent = node;
  }
  return nodes;
}

export function pathOf(node) {
  const parts = [];
  for (let n = node; n.parent; n = n.parent) {
    const k = n.name;
    parts.push(
      typeof k === "number"
        ? "[" + k + "]"
        : /^[A-Za-z_][A-Za-z0-9_]*$/.test(k)
          ? "." + k
          : "[" + JSON.stringify(k) + "]",
    );
  }
  return "$" + parts.reverse().join("");
}

export function editSource(source, node, name, raw) {
  JSON.parse(raw);
  const prefix =
    node.key && name !== node.name
      ? source.slice(0, node.key.start) +
        JSON.stringify(name) +
        source.slice(node.key.end, node.start)
      : source.slice(0, node.start);
  return prefix + raw + source.slice(node.end);
}

export function treeControls(t, icon) {
  const action = (id, svg, label) =>
    `<button type="button" id="tree-${id}" title="${label}" aria-label="${label}">${icon(svg, 16)}</button>`;
  const search = t("Search keys and values", "搜索字段和值", "キーと値を検索");
  return `<div id="tree-view" hidden>
    <div class="tree-controls">
      <label>${icon("Search", 16)}<input id="tree-query" type="search" placeholder="${search}" aria-label="${search}" autocomplete="off"><span id="tree-count" aria-live="polite"></span></label>
      ${action("prev", "ChevronUp", t("Previous match", "上一个匹配项", "前の一致"))}
      ${action("next", "ChevronDown", t("Next match", "下一个匹配项", "次の一致"))}
      <span class="tree-divider"></span>
      ${action("expand", "ListTree", t("Expand all", "全部展开", "すべて展開"))}
      ${action("collapse", "FoldVertical", t("Collapse all", "全部折叠", "すべて折りたたむ"))}
      ${action("undo", "Undo2", t("Undo edit", "撤销编辑", "編集を元に戻す"))}
    </div>
    <div id="tree-list" tabindex="0" role="region" aria-label="${t("JSON tree", "JSON 树", "JSON ツリー")}"></div>
    <div class="tree-selection">
      <button id="tree-add">${icon("Plus", 15)}${t("Add", "新增", "追加")}</button>
      <button id="tree-remove">${icon("Trash", 15)}${t("Delete", "删除", "削除")}</button>
      <button id="tree-value">${icon("Copy", 15)}${t("Copy value", "复制值", "値をコピー")}</button>
      <span id="tree-notice" aria-live="polite"></span>
    </div>
    <div class="tree-path"><code id="tree-path" dir="ltr"></code>
      <button id="tree-copy">${icon("Copy", 14)}<span>${t("Copy JSONPath", "复制 JSONPath", "JSONPath をコピー")}</span></button>
    </div>
    <dialog id="tree-dialog" aria-labelledby="edit-heading"><form id="tree-form">
      <h2 id="edit-heading">${t("Edit node", "编辑节点", "ノードを編集")}</h2>
      <code id="edit-path"></code>
      <label id="edit-key-label">${t("Key", "字段名", "キー")}<input id="edit-key" autocomplete="off"></label>
      <label>${t("Type", "类型", "型")}<select id="edit-type"><option>string</option><option>number</option><option>boolean</option><option>null</option><option>object</option><option>array</option></select></label>
      <label>${t("Value", "值", "値")}<textarea spellcheck="false" id="edit-value" rows="4"></textarea></label>
      <p role="alert" id="edit-error"></p>
      <div><button type="button" id="edit-cancel">${t("Cancel", "取消", "キャンセル")}</button><button class="primary" id="edit-save">${t("Save changes", "保存修改", "保存")}</button></div>
    </form></dialog>
  </div>`;
}

export function createTree($, t, apply) {
  const list = $("#tree-list"),
    query = $("#tree-query"),
    dialog = $("#tree-dialog"),
    key = $("#edit-key"),
    raw = $("#edit-value"),
    type = $("#edit-type"),
    undo = $("#tree-undo");
  const copyLabel = $("#tree-copy span"),
    copyText = copyLabel.textContent;
  const folded = new Set(),
    history = [];
  let nodes = [],
    source = "",
    selected = 0,
    matches = [],
    current = 0,
    page = 0,
    copyTimer,
    operation = "edit";
  const pageSize = 300;
  const editLabel = t("Edit", "编辑", "編集");
  const pathLabel = t("Copy JSONPath", "复制 JSONPath", "JSONPath をコピー");
  function tag(name, cls, txt) {
    const item = document.createElement(name);
    item.className = cls;
    if (txt !== undefined) item.textContent = txt;
    return item;
  }
  function button(action, label, svg) {
    const b = tag("button", "tree-action");
    b.type = "button";
    b.dataset.action = action;
    b.title = label;
    b.setAttribute("aria-label", label);
    // Only fixed sprite names are used here. All JSON goes through textContent.
    b.innerHTML =
      '<svg class="icon" width="15" height="15" aria-hidden="true"><use href="/icons.svg#' +
      svg +
      '"/></svg>';
    return b;
  }
  function showPath() {
    const path = nodes[selected] ? pathOf(nodes[selected]) : "";
    $("#tree-path").textContent = path;
    $("#tree-path").title = path;
    $("#tree-copy").disabled = !path;
    copyLabel.textContent = copyText;
    $("#tree-notice").textContent = "";
    undo.disabled = !history.length;
    $("#tree-add").disabled = !["object", "array"].includes(
      nodes[selected]?.type,
    );
    $("#tree-remove").disabled = !nodes[selected]?.parent;
    $("#tree-value").disabled = !nodes[selected];
  }
  function token(cls, text) {
    const span = tag("span", cls, text);
    if (query.value) {
      const at = text.toLowerCase().indexOf(query.value.toLowerCase());
      if (at !== -1) {
        const end = at + query.value.length;
        span.replaceChildren(
          text.slice(0, at),
          tag("mark", "", text.slice(at, end)),
          text.slice(end),
        );
      }
    }
    return span;
  }
  function row(n) {
    const box = tag("div", "tree-row");
    box.dataset.node = n.id;
    box.style.setProperty("--level", Math.min(n.depth, 14));
    box.classList.toggle("chosen", n.id === selected);
    const closed = folded.has(n.id);
    if (n.count) {
      const toggle = button(
        "toggle",
        closed
          ? t("Expand", "展开", "展開")
          : t("Collapse", "折叠", "折りたたむ"),
        closed ? "ChevronRight" : "ChevronDown",
      );
      toggle.setAttribute("aria-expanded", String(!closed));
      box.append(toggle);
    } else box.append(tag("span", "tree-dot"));
    const line = tag("button", "tree-select");
    line.dataset.action = "select";
    const label =
      typeof n.name === "number"
        ? "[" + n.name + "]"
        : n.key
          ? JSON.stringify(n.name).slice(1, -1) || '""'
          : "$";
    line.setAttribute("aria-pressed", String(n.id === selected));
    const text = tag("span", "tree-text");
    text.append(token("key", label));
    if (n.type === "array" || n.type === "object") {
      text.append(
        tag(
          "span",
          "tree-length",
          n.type === "array" ? " [" + n.count + "]" : " {" + n.count + "}",
        ),
      );
    } else {
      text.append(
        ": ",
        token(
          n.type === "string"
            ? "string"
            : n.type === "number"
              ? "number"
              : "literal",
          source.slice(n.start, n.end),
        ),
      );
    }
    line.append(text, tag("span", "tree-type", n.type));
    box.append(
      line,
      button("copy", pathLabel, "Copy"),
      button("edit", editLabel, "Pencil"),
    );
    return box;
  }
  function draw(reveal = false) {
    const ids = [];
    for (let i = 0; i < nodes.length;) {
      ids.push(i);
      i = folded.has(i) ? nodes[i].after : i + 1;
    }
    if (reveal)
      page = Math.max(0, Math.floor(ids.indexOf(selected) / pageSize));
    page = Math.min(page, Math.max(0, Math.ceil(ids.length / pageSize) - 1));
    const fragment = document.createDocumentFragment();
    if (page > 0)
      fragment.append(pageButton(-1, t("Previous rows", "上一页", "前の行")));
    for (const id of ids.slice(page * pageSize, (page + 1) * pageSize))
      fragment.append(row(nodes[id]));
    if ((page + 1) * pageSize < ids.length)
      fragment.append(pageButton(1, t("More rows", "下一页", "次の行")));
    if (!nodes.length)
      fragment.append(
        tag(
          "p",
          "tree-empty",
          t(
            "Enter valid JSON to see the tree.",
            "输入有效 JSON 后显示树视图。",
            "有効な JSON を入力してください。",
          ),
        ),
      );
    list.replaceChildren(fragment);
    showPath();
    if (reveal) {
      const focus = list.querySelector(".chosen");
      if (focus) {
        const r = focus.getBoundingClientRect(),
          viewport = list.getBoundingClientRect();
        if (r.top < viewport.top || r.bottom > viewport.bottom)
          list.scrollTop += r.top - viewport.top - viewport.height / 2;
      }
    }
  }
  function pageButton(dir, text) {
    const b = tag("button", "tree-page", text);
    b.onclick = () => {
      page += dir;
      draw();
      list.scrollTop = 0;
    };
    return b;
  }
  function focusNode(n) {
    selected = n.id;
    list
      .querySelector(".chosen .tree-select")
      ?.setAttribute("aria-pressed", "false");
    list.querySelector(".chosen")?.classList.remove("chosen");
    list.querySelector('[data-node="' + n.id + '"]')?.classList.add("chosen");
    list
      .querySelector(".chosen .tree-select")
      ?.setAttribute("aria-pressed", "true");
    showPath();
  }
  function reveal(n) {
    if (!n) return;
    selected = n.id;
    for (let a = n.parent; a; a = a.parent) folded.delete(a.id);
    draw(true);
  }
  function count() {
    $("#tree-count").textContent = query.value
      ? matches.length
        ? current + 1 + "/" + matches.length
        : "0/0"
      : "";
    $("#tree-prev").disabled = $("#tree-next").disabled = !matches.length;
  }
  function search(move = true) {
    const q = query.value.toLowerCase();
    matches = q
      ? nodes.filter(
          (n) =>
            String(n.name).toLowerCase().includes(q) ||
            (!["object", "array"].includes(n.type) &&
              n.value.toLowerCase().includes(q)),
        )
      : [];
    current = move
      ? 0
      : Math.max(
          0,
          matches.findIndex((n) => n.id === selected),
        );
    count();
    if (move) {
      if (matches.length) reveal(matches[0]);
      else draw();
    }
  }
  function advance(by) {
    if (!matches.length) return;
    current = (current + by + matches.length) % matches.length;
    count();
    reveal(matches[current]);
  }
  query.oninput = () => search();
  query.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      advance(e.shiftKey ? -1 : 1);
    }
  };
  $("#tree-prev").onclick = () => advance(-1);
  $("#tree-next").onclick = () => advance(1);
  $("#tree-expand").onclick = () => {
    folded.clear();
    draw(true);
  };
  $("#tree-collapse").onclick = () => {
    for (const n of nodes) if (n.count) folded.add(n.id);
    selected = 0;
    draw(true);
  };
  async function copyPath() {
    const path = $("#tree-path").textContent;
    if (!path) return;
    try {
      await navigator.clipboard.writeText(path);
      if (path !== $("#tree-path").textContent) return;
      copyLabel.textContent = t("Copied", "已复制", "コピー済み");
    } catch {
      window.getSelection().selectAllChildren($("#tree-path"));
      copyLabel.textContent = t(
        "Ctrl/Cmd + C",
        "按 Ctrl/Cmd + C",
        "Ctrl/Cmd + C",
      );
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copyLabel.textContent = copyText), 1800);
  }
  $("#tree-copy").onclick = copyPath;
  function edit(n, action = "edit") {
    operation = action;
    $("#edit-heading").textContent =
      action === "add"
        ? t("Add a node", "新增节点", "ノードを追加")
        : action === "remove"
          ? t("Delete this node?", "删除此节点？", "このノードを削除しますか？")
          : t("Edit node", "编辑节点", "ノードを編集");
    $("#edit-save").textContent =
      action === "remove"
        ? t("Delete", "删除", "削除")
        : t("Save changes", "保存修改", "保存");
    $("#tree-dialog").dataset.operation = action;
    $("#edit-path").textContent = pathOf(n);
    $("#edit-key-label").hidden =
      action === "remove" || (action === "add" ? n.type !== "object" : !n.key);
    key.value = n.key ? n.name : "";
    if (n.key && /[\r\n]/.test(n.name))
      key.value = JSON.stringify(n.name).slice(1, -1);
    type.value = n.type;
    raw.value = n.type === "string" ? n.value : source.slice(n.start, n.end);
    raw.disabled = n.type === "null";
    $("#edit-error").textContent = "";
    if (action === "add") {
      key.value = "";
      type.value = "string";
      raw.value = "";
      raw.disabled = false;
    }
    type.disabled = action === "remove";
    raw.readOnly = action === "remove";
    dialog.showModal();
    (raw.disabled ? type : raw).focus();
  }
  type.onchange = () => {
    raw.disabled = type.value === "null";
    if (raw.disabled) raw.value = "null";
    else if (type.value === "boolean" && !/^(true|false)$/.test(raw.value))
      raw.value = "true";
    $("#edit-error").textContent = "";
  };
  $("#tree-add").onclick = () => {
    if (nodes[selected]) edit(nodes[selected], "add");
  };
  $("#tree-remove").onclick = () => {
    if (nodes[selected]?.parent) edit(nodes[selected], "remove");
  };
  $("#tree-value").onclick = async () => {
    const n = nodes[selected];
    if (!n) return;
    try {
      await navigator.clipboard.writeText(source.slice(n.start, n.end));
      $("#tree-notice").textContent = t("Copied", "已复制", "コピー済み");
    } catch {
      $("#tree-notice").textContent = t(
        "Copy is unavailable in this browser.",
        "浏览器未允许复制。",
        "コピーできませんでした。",
      );
    }
  };
  $("#edit-cancel").onclick = () => dialog.close();
  $("#tree-form").onsubmit = (e) => {
    e.preventDefault();
    const n = nodes[selected];
    try {
      const name =
        n.key && /[\r\n]/.test(n.name)
          ? JSON.parse('"' + key.value + '"')
          : key.value;
      let literal =
        type.value === "string" ? JSON.stringify(raw.value) : raw.value.trim();
      const val = JSON.parse(literal);
      const actual =
        val === null ? "null" : Array.isArray(val) ? "array" : typeof val;
      if (actual !== type.value) throw Error();
      if (
        n.type === "string" &&
        type.value === "string" &&
        raw.value === n.value.replace(/\r\n?/g, "\n")
      )
        literal = source.slice(n.start, n.end);
      const updated =
        operation === "remove"
          ? removeNode(source, n, nodes)
          : operation === "add"
            ? appendNode(source, n, key.value, literal, nodes)
            : editSource(source, n, name, literal);
      if (updated !== source) {
        // Refuse edits which would leave the document too large to reopen.
        if (type.value === "array" || type.value === "object") {
          indexTree(updated, t);
          if (updated.length > 16000000)
            throw new RangeError(
              t("Value too large.", "内容太大。", "値が大きすぎます。"),
            );
        }
        if (operation !== "edit") folded.clear();
        history.push({ source, selected });
        if (history.length > 10) history.shift();
        apply(updated);
      }
      dialog.close();
    } catch (err) {
      $("#edit-error").textContent =
        err instanceof RangeError || err.message === "This key already exists"
          ? err.message === "This key already exists"
            ? t(
                "This key already exists.",
                "字段名已存在。",
                "キーが既に存在します。",
              )
            : err.message
          : t(
              "Check the key and enter a valid value for this type.",
              "请检查字段名和值是否符合所选类型。",
              "キーと値が選択した型に合うか確認してください。",
            );
    }
  };
  undo.onclick = () => {
    const prev = history.pop();
    if (prev) {
      selected = prev.selected;
      apply(prev.source);
    }
  };
  list.onclick = (e) => {
    const item = e.target.closest("[data-node]");
    if (!item) return;
    const n = nodes[Number(item.dataset.node)];
    focusNode(n);
    switch (e.target.closest("button")?.dataset.action) {
      case "copy":
        copyPath();
        break;
      case "edit":
        edit(n);
        break;
      case "toggle":
        if (folded.has(n.id)) folded.delete(n.id);
        else folded.add(n.id);
        draw(true);
        list.querySelector(".chosen button")?.focus({ preventScroll: true });
        break;
    }
  };
  function reset() {
    if (
      !nodes.length &&
      !history.length &&
      list.childElementCount &&
      !query.value
    )
      return;
    history.length = 0;
    source = "";
    nodes = [];
    selected = 0;
    page = 0;
    folded.clear();
    query.value = "";
    search(false);
    draw();
    if (dialog.open) dialog.close();
    $("#tree-form").reset();
    $("#edit-path").textContent = "";
  }
  function render(input, edited) {
    if (input === source && nodes.length) return;
    if (!edited) reset();
    nodes = indexTree(input, t);
    source = input;
    if (!edited)
      for (const n of nodes) if (n.count && n.depth >= 3) folded.add(n.id);
    search(false);
    reveal(nodes[selected] || nodes[0]);
  }
  reset();
  return { reset, render };
}

export function removeNode(source, node, nodes) {
  if (!node.parent) throw Error("Cannot remove the root");
  const siblings = nodes.filter((n) => n.parent === node.parent),
    i = siblings.indexOf(node);
  const start = (n) => (n.key ? n.key.start : n.start);
  if (siblings.length === 1)
    return source.slice(0, start(node)) + source.slice(node.end);
  if (i < siblings.length - 1)
    return source.slice(0, start(node)) + source.slice(start(siblings[i + 1]));
  return source.slice(0, siblings[i - 1].end) + source.slice(node.end);
}
export function appendNode(source, parent, key, raw, nodes) {
  JSON.parse(raw);
  if (!["array", "object"].includes(parent.type))
    throw Error("Select an object or array");
  if (
    parent.type === "object" &&
    nodes.some((n) => n.parent === parent && n.name === key)
  )
    throw Error("This key already exists");
  const entry =
    (parent.count ? "," : "") +
    (parent.type === "object" ? JSON.stringify(key) + ":" : "") +
    raw;
  return source.slice(0, parent.end - 1) + entry + source.slice(parent.end - 1);
}
