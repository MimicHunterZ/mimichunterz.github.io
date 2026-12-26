import { strict as assert } from "node:assert";
import { test } from "node:test";
import { withMetadata } from "../scripts/publish.ts";
import { splitNote } from "../src/lib/vault.ts";

const stamp = (text: string) => withMetadata(text, "hello", "2026-12-26");

test("为新笔记补写首发日期和稳定链接，保留 BOM 和正文", () => {
	const body = "第一段\r\n\r\n---\r\n[[第二篇]]";
	const source = stamp(`\uFEFF${body}`);
	assert.equal(
		source,
		`\uFEFF---\r\nslug: hello\r\ndate: 2026-12-26\r\n---\r\n${body}`,
	);
	assert.equal(withMetadata(source, "renamed", "2027-01-03"), source);
});

test("保留已有属性、注释、结束标记和空行，仅补全空属性", () => {
	const source =
		"---   \r\ntitle: 我的笔记\r\nslug: old # 保留\r\ndate:\r\ntags: [Android, Flutter]\r\n... \r\n\r\n正文";
	const updated = stamp(source);
	assert.deepEqual(splitNote(updated).meta, {
		title: "我的笔记",
		slug: "old",
		date: "2026-12-26",
		tags: ["Android", "Flutter"],
	});
	assert.ok(updated.includes("# 保留"));
	assert.ok(updated.endsWith("... \r\n\r\n正文"));
	assert.ok(!/(?<!\r)\n/.test(updated));
});

test("空属性区可以直接补写元数据", () => {
	assert.equal(
		stamp("---\n---\n正文"),
		"---\nslug: hello\ndate: 2026-12-26\n---\n正文",
	);
});
