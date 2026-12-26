import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { renderMarkdown } from "../src/lib/markdown.ts";
import { loadVault } from "../src/lib/vault.ts";

function workspace(t: TestContext) {
	const root = mkdtempSync(join(tmpdir(), "public-vault-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	return root;
}

test("新仓库可以没有笔记目录，Obsidian 配置和回收站不参与构建", (t) => {
	const root = join(workspace(t), "content");
	assert.deepEqual(loadVault(root).notes, []);
	mkdirSync(root);
	for (const name of [".obsidian", ".trash"]) {
		mkdirSync(join(root, name));
		writeFileSync(join(root, name, "workspace.json"), "{}");
		writeFileSync(join(root, name, "example.md"), "");
	}
	const { notes, attachments } = loadVault(root);
	assert.deepEqual(notes, []);
	assert.deepEqual(attachments, []);
});

test("文件名、目录、标签和别名来自同一份笔记，草稿属性不会排除公开内容", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, "技术研究", "Android"), { recursive: true });
	writeFileSync(
		join(root, "技术研究/Android/布局 记录.md"),
		"---\ndate: 2026-12-01\naliases: [布局]\ntags: [UI]\ndraft: true\n---\n## 标题\n\n简单描述。\n\n#开发 #UI",
	);
	writeFileSync(join(root, "中文.md"), "[[布局]]");
	writeFileSync(join(root, "图 示.png"), "");
	const { notes, resolve } = loadVault(root);
	const post = resolve("中文.md", "布局", false).note;
	assert.equal(notes.length, 2);
	assert.ok(post);
	assert.equal(post.title, "布局 记录");
	assert.equal(post.slug, "布局-记录");
	assert.equal(post.brief, "简单描述。");
	assert.equal(post.folder, "Android");
	assert.equal(post.section, "tech");
	assert.deepEqual(post.tags, ["UI", "开发"]);
	assert.equal(
		resolve(post.path, "图 示.png", true).url,
		`/attachments/${encodeURIComponent("图 示.png")}`,
	);
	assert.throws(
		() => resolve(post.path, "../../../其他笔记.md", false),
		/未找到/,
	);
});

test("项目标签跨目录关联文章，按日期倒序排列，同一篇可关联多个项目且不重复", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, "技术研究"));
	mkdirSync(join(root, "知识库"));
	writeFileSync(
		join(root, "技术研究/调试.md"),
		"---\ndate: 2026-12-01\ntags: 项目/mobileuse\n---\n调试笔记",
	);
	const body = "界面笔记。\n\n#开发";
	writeFileSync(
		join(root, "知识库/界面.md"),
		`---\ndate: 2026-12-02\ntags: [UI, 项目/MobileUse, 项目/mobileuse, "#项目/PocketMind"]\n---\n${body}`,
	);
	const vault = loadVault(root);
	const articles = vault.articlesForProject("MobileUse");
	assert.deepEqual(
		articles.map((a) => a.title),
		["界面", "调试"],
	);
	assert.deepEqual(vault.articlesForProject("PocketMind"), [articles[0]]);
	assert.equal(articles[0].body, body);
	assert.ok(articles[0].tags.includes("UI"));
	assert.ok(articles[0].tags.includes("开发"));
});

test("正文标签、目录名和相似仓库名不会产生项目关联", (t) => {
	const root = workspace(t);
	mkdirSync(join(root, "开源项目/MobileUse"), { recursive: true });
	writeFileSync(join(root, "开源项目/MobileUse/记录.md"), "普通笔记");
	writeFileSync(join(root, "正文.md"), "#项目/MobileUse");
	writeFileSync(
		join(root, "工具.md"),
		"---\ntags: [项目/MobileUseDemo, MobileUse]\n---\n",
	);
	const vault = loadVault(root);
	assert.deepEqual(vault.articlesForProject("MobileUse"), []);
	assert.ok(
		vault.notes
			.find((n) => n.title === "正文")
			?.tags.includes("项目/MobileUse"),
	);
});

test("对重复网址、缺失附件和跨库的符号链接给出文件名", async (t) => {
	const root = workspace(t);
	writeFileSync(join(root, "A.md"), "![[missing.png]]");
	const { notes, resolve } = loadVault(root);
	await assert.rejects(renderMarkdown(notes[0], resolve), /A.md.*missing.png/);
	writeFileSync(join(root, "B.md"), "---\nslug: a\n---\n");
	assert.throws(() => loadVault(root), /slug 重复/);
	writeFileSync(join(root, "B.md"), "");
	symlinkSync("..", join(root, "outside"));
	assert.throws(() => loadVault(root), /符号链接 outside/);
});

test("检查当前公开笔记的内部链接、附件和嵌入", async () => {
	const { notes, resolve } = loadVault();
	for (const note of notes) await renderMarkdown(note, resolve);
});
