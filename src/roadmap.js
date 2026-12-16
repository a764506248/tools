// Each task appears once. Move released work into the catalog and link it below.
export const planned = [
  [
    "JSON",
    [
      [
        "JSON Editor",
        "Move and reorder fields in the tree. Adding, editing and deleting nodes are available now.",
        "在树中移动和重新排列字段，新增、编辑和删除节点现已可用。",
        "ツリー内の項目を移動・並べ替え。追加・編集・削除は利用できます。",
      ],
      [
        "JSON Schema Validator",
        "Check data against a schema and locate mismatches.",
        "按指定 Schema 校验数据并定位不匹配的字段。",
        "スキーマに照らして不一致の箇所を特定。",
      ],
      [
        "JSON Visualizer",
        "Map object relationships in a diagram.",
        "用关系图展示对象之间的关联。",
        "オブジェクト同士の関係を図で表示。",
      ],
      [
        "JSON to Dart",
        "Generate Dart models from sample data.",
        "用示例数据生成 Dart 模型。",
        "サンプルから Dart モデルを生成。",
      ],
      [
        "JSON5 to JSON",
        "Convert JSON5 syntax to strict JSON with a preview.",
        "将 JSON5 转成严格 JSON，预览转换前后的差异。",
        "JSON5 から厳密な JSON に変換して差分を確認。",
      ],
      [
        "JSON Merge",
        "Preview merge conflicts and choose an array merging rule.",
        "预览合并冲突，选择数组合并规则。",
        "マージの競合を表示して配列の結合ルールを選択。",
      ],
      [
        "JSON to Java / Python / Go / C#",
        "Generate typed models from JSON samples.",
        "从 JSON 样本生成常用语言的数据模型。",
        "JSON サンプルから各言語のモデルを生成。",
      ],
      [
        "JSON to SQL / SQL to JSON",
        "Convert records and review identifiers and value escaping.",
        "转换记录，预览表名、列名和转义后的值。",
        "レコードを変換して識別子と値のエスケープを確認。",
      ],
      [
        "JSON Fixer",
        "Preview a repair before applying it. The formatter already handles comments and trailing commas.",
        "预览修复前后的差异。现有格式化工具已能移除注释和末尾逗号。",
        "修正前後の差分を表示。コメントと末尾のカンマの削除は整形ツールで利用できます。",
      ],
    ],
  ],
  [
    ["Files & tables", "文件与表格", "ファイルと表"],
    [
      [
        "JSON to Excel",
        "Choose columns and download an XLSX file.",
        "选择列并下载 XLSX 文件。",
        "列を選んで XLSX を保存。",
      ],
      [
        "Excel to JSON",
        "Select a worksheet and map headers to keys.",
        "选择工作表，将列标题映射为键名。",
        "シートを選び列名をキーとして変換。",
      ],
      [
        "CSV to Excel / Excel to CSV",
        "Convert spreadsheets in both directions.",
        "在 CSV 和 Excel 之间双向转换。",
        "CSV と Excel を相互変換。",
      ],
      [
        "CSV Viewer",
        "Preview, search and filter table rows.",
        "预览、搜索和筛选表格行。",
        "表をプレビューして行を検索・絞り込み。",
      ],
      [
        "JSON to PDF",
        "Export a readable report from JSON.",
        "将 JSON 导出为便于阅读的 PDF。",
        "JSON を読みやすい PDF に変換。",
      ],
      [
        "Image to Base64 / Base64 to Image",
        "Preview an image and convert it to or from a data URL.",
        "预览图片并在图片和 Data URL 之间转换。",
        "画像をプレビューしてデータ URL と相互変換。",
      ],
    ],
  ],
  [
    ["Code & links", "代码与链接", "コードとリンク"],
    [
      [
        "UTM Builder",
        "Build campaign links for sharing and QR codes.",
        "为短链和二维码生成带跟踪参数的营销链接。",
        "キャンペーン用のリンクを作成。",
      ],
      [
        "Diff Checker",
        "Compare plain text and code side by side.",
        "并排比较普通文本和代码。",
        "テキストやコードを並べて比較。",
      ],
      [
        "XML Formatter & Validator",
        "Indent XML and find syntax errors.",
        "格式化 XML 并定位语法错误。",
        "XML を整形し構文エラーを検出。",
      ],
      [
        "SQL Formatter",
        "Format queries for different SQL dialects.",
        "按不同数据库的语法格式化 SQL。",
        "SQL 方言を選んでクエリを整形。",
      ],
      [
        "HTML Viewer & Formatter",
        "Preview HTML and format the source.",
        "预览 HTML 页面并格式化源码。",
        "HTML のプレビューと整形。",
      ],
      [
        "JavaScript Formatter",
        "Make compact JavaScript easier to read.",
        "展开压缩的 JavaScript 代码。",
        "圧縮された JavaScript を整形。",
      ],
      [
        "YAML Validator",
        "Find indentation issues in configuration files.",
        "检查配置文件的缩进和语法。",
        "設定ファイルのインデントと構文を確認。",
      ],
      [
        "Markdown Preview",
        "See a rendered preview as you type.",
        "输入时实时预览 Markdown。",
        "Markdown のライブプレビュー。",
      ],
    ],
  ],
]
  .map(([group, rows]) => [group, rows.filter(([name]) => /JSON/.test(name))])
  .filter(([, rows]) => rows.length);

export function roadmap(t, root, icon) {
  const count = planned.reduce((sum, [, rows]) => sum + rows.length, 0);
  return `<div class="plan"><h1>${t("Tool roadmap", "工具开发计划", "開発ロードマップ")}</h1>
    <p class="lead">${t("See what you can use now and what we plan to build. Priorities may change. There are no fixed release dates.", "这里记录已经上线和计划开发的功能。开发顺序可能调整，暂未确定上线日期。", "公開済みの機能と今後の予定です。優先順位は変更される場合があり、公開日は未定です。")}</p>
    <h2>${t("Available now", "已上线", "公開済み")}</h2>
    <a class="plan-live" href="${root}/tools/json-viewer/">${icon("CircleCheck", 23)}<div><strong>JSON Viewer</strong>
    <p>${t("Search the tree, copy JSONPath and edit keys and values in full screen.", "展开 JSON 树，搜索字段和值，复制 JSONPath，全屏编辑并撤销修改。", "ツリー検索、JSONPath のコピー、全画面でのキーと値の編集。")}</p></div>${icon("ArrowRight")}</a>
    <a class="plan-live" href="${root}/#mode=query">${icon("Search", 23)}<div><strong>JSONPath</strong><p>${t("Query JSON using paths, wildcards, slices and filters.", "使用路径、通配符、切片和条件筛选查询 JSON。", "パス・ワイルドカード・スライス・フィルターで JSON を検索。")}</p></div>${icon("ArrowRight")}</a>
    <h2>${t("Planned", "待开发", "開発予定")} <span>${count}</span></h2>
    ${planned.map(([group, rows]) => `<section><h3>${Array.isArray(group) ? t(...group) : group}</h3><ul>${rows.map(([name, ...desc]) => `<li>${icon("Circle", 17)}<div><strong>${name}</strong><p>${t(...desc)}</p></div></li>`).join("")}</ul></section>`).join("")}
    <a class="plan-browse" href="${root}/tools/">${t("Browse all available tools", "查看全部已上线工具", "公開済みのツール一覧")}${icon("ArrowRight", 16)}</a></div>`;
}
