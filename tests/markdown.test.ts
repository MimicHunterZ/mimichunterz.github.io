import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";
import { renderMarkdown } from "../src/lib/markdown.ts";
import { loadVault } from "../src/lib/vault.ts";

function vault(t: TestContext, body: string) {
	const root = mkdtempSync(join(tmpdir(), "journal-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	for (const [file, source] of Object.entries({
		"技术研究/首页.md": `---\nslug: home\n---\n${body}`,
		"知识库/链接 范例.md":
			"---\nslug: example\n---\n## 标题 A\n\n嵌入正文和 [[首页|来源]]\n\n### 详情\n\n嵌入子章节\n\n## 标题 B\n\n未选择的段落",
		"plot.svg":
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"></svg>',
	})) {
		const path = join(root, file);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, source);
	}
	const { notes, resolve } = loadVault(root);
	const note = notes.find((item) => item.path === "技术研究/首页.md");
	assert.ok(note);
	return renderMarkdown(note, resolve);
}

test("目录沿用正文的标题锚点，保留同名标题，排除嵌入笔记的章节", async (t) => {
	const { toc, html } = await vault(
		t,
		[
			"# 起点",
			"## 标题 `A`",
			"### **详情**",
			"![[链接 范例#标题 A]]",
			"## 标题 A",
			"###### [[链接 范例|来源]]",
		].join("\n\n"),
	);
	assert.deepEqual(toc, [
		{ id: "起点", level: 1, title: "起点" },
		{ id: "标题-a", level: 2, title: "标题 A" },
		{ id: "详情", level: 3, title: "详情" },
		{ id: "标题-a-1", level: 2, title: "标题 A" },
		{ id: "链接-范例来源", level: 6, title: "来源" },
	]);
	for (const { level, id } of toc)
		assert.ok(html.includes(`<h${level} id="${id}">`));
});

test("普通链接和双链使用同一文章地址，嵌入章节仅包含当前章节和子章节", async (t) => {
	const { html, toc } = await vault(
		t,
		`[[链接 范例#标题 A|跳转]] 和 [来源](../知识库/链接%20范例.md)

![[链接 范例#标题 A]]

![[plot.svg|400x250]]
![图](../plot.svg)
<img src="../plot.svg" alt="示例">`,
	);
	assert.match(html, /href="\/posts\/example\/#标题-a">跳转</);
	assert.match(html, /href="\/posts\/example\/">来源</);
	assert.match(html, /href="\/posts\/home\/">来源</);
	assert.match(html, /嵌入子章节/);
	assert.doesNotMatch(html, /未选择的段落/);
	assert.match(html, /width="400" height="250"/);
	assert.equal(html.match(/src="\/attachments\/plot\.svg"/g)?.length, 3);
	assert.doesNotMatch(html, /<p><section/);
	assert.deepEqual(toc, []);
});

test("高亮、提示框和多行注释在正文内生效，代码内容保持原样", async (t) => {
	const { html } = await vault(
		t,
		[
			"> [!tip]- 题目",
			"> ==重点==",
			"",
			"%% 隐藏内容",
			"",
			"[[缺少的笔记]] %%",
			"",
			"`[[嵌套]] %% 保留 %% ==原样==`",
			"",
			"```kotlin",
			"val n = 42",
			"```",
			"",
			"```mermaid",
			"graph LR",
			"A --> B",
			"```",
			"",
			"$x^2$",
			"",
			"| 列一 | 列二 |",
			"| --- | --- |",
			"| a | b |",
		].join("\n"),
	);
	assert.match(html, /<details class="callout" data-type="tip">/);
	assert.match(html, /<summary class="callout-title">题目<\/summary>/);
	assert.match(html, /<mark>重点<\/mark>/);
	assert.doesNotMatch(html, /隐藏内容|缺少的笔记/);
	assert.ok(html.includes("<code>[[嵌套]] %% 保留 %% ==原样==</code>"));
	assert.match(html, /class="shiki/);
	assert.match(html, /<pre class="mermaid">graph LR/);
	assert.match(html, /class="katex"/);
	assert.match(html, /<table>/);
});

test("循环嵌入会指出笔记路径", async (t) => {
	await assert.rejects(vault(t, "![[首页]]"), /循环嵌入.*首页\.md/);
});
