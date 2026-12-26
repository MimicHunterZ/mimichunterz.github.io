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
