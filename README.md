# JSON 格式化与 Markdown 转换

下载完整仓库，保留 `markdown.js` 和 `vendor/`，直接用浏览器打开 `index.html` 即可使用，无需安装依赖或启动服务器。JSON 在浏览器内处理，不上传、不持久保存。预览中的外链图片会向对应网站发起请求。

在左侧粘贴 JSON，或导入、拖入本地文件。右侧实时显示格式化结果，点击箭头折叠对象或数组。可调整缩进、压缩输入、复制或下载完整结果。折叠不影响导出，长整数保留原文。

## 转为 Markdown

在右侧选择 **Markdown** 即可实时预览。点击左侧 **示例** 体验表格、任务列表、Mermaid 图表、数学公式和代码高亮。**查看源码** 可切换到 Markdown 文本。两种视图下，**复制** 和 **下载** 都导出 Markdown 源码。

- 对象键转成分级标题，简单数组转成列表。字段相同且值均为单行标量的对象数组转成表格。超过六级标题的嵌套结构保留为 JSON 代码块。
- 字符串支持 Markdown 语法。若已有完整文档，可输入 JSON 字符串或仅含 `markdown` 字符串字段的对象。预览禁用原始 HTML。
- 图表可使用 `mermaid` 围栏代码块，或直接放在 `mermaid` 字段中。渲染失败时保留图表源码。行内公式用 `$...$`，独立公式用 `$$...$$`。

```json
{
  "说明": "**示例**：计算 $a^2 + b^2$",
  "mermaid": "flowchart LR\n  A[输入 JSON] --> B[转换] --> C[预览]"
}
```

渲染依赖随仓库提供，包括 markdown-it 15.1.0、Highlight.js 11.13.0、KaTeX 0.19.1、@mdit/plugin-katex 1.2.1 和 Mermaid 11.17.2。许可证见 `vendor/`。

## 部署到 Cloudflare Pages

1. 打开 Cloudflare 控制台的 **Workers & Pages → 创建应用 → Pages**，选择导入现有 Git 仓库。
2. 连接 GitHub，选择 `darkelfzdy/zdy_json`。
3. 生产分支填 `main`，框架选 `None`，构建命令留空，构建输出目录填 `/`（仓库根目录）。
4. 保存并部署。之后推送到 `main` 时，Pages 会自动更新站点。
