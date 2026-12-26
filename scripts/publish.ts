import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseDocument } from "yaml";
import { loadVault, splitNote } from "../src/lib/vault.ts";

const repository = "MimicHunterZ/mimichunterz.github.io";

export function withMetadata(source: string, slug: string, date: string) {
	const { meta, header } = splitNote(source);
	const missing = Object.entries({ slug, date }).filter(
		([key]) => !String(meta[key] ?? "").trim(),
	);
	if (!missing.length) return source;
	const eol = source.includes("\r\n") ? "\r\n" : "\n";
	const bom = source.startsWith("\uFEFF") ? "\uFEFF" : "";
	const document = parseDocument(header ?? "");
	for (const [key, value] of missing) document.set(key, value);
	const yaml = document.toString({ lineWidth: 0 }).replaceAll("\n", eol);
	if (header === undefined)
		return `${bom}---${eol}${yaml}---${eol}${source.slice(bom.length)}`;
	const start = source.indexOf("\n") + 1;
	return source.slice(0, start) + yaml + source.slice(start + header.length);
}

function git(...args: string[]) {
	return execFileSync("git", ["-c", "core.quotePath=false", ...args], {
		encoding: "utf8",
	}).trimEnd();
}

function verifyTarget() {
	if (git("branch", "--show-current") !== "main")
		throw new Error("请在 main 分支发布");
	const remote = git("remote", "get-url", "--push", "--all", "origin");
	if (
		![
			`git@github.com:${repository}.git`,
			`https://github.com/${repository}.git`,
		].includes(remote)
	)
		throw new Error(`origin 必须仅推送到 ${repository}`);
	return remote;
}

function prepareNotes() {
	for (const note of loadVault().notes) {
		const path = join("content", note.path);
		const source = readFileSync(path, "utf8");
		const updated = withMetadata(source, note.slug, note.date);
		if (source !== updated) writeFileSync(path, updated);
	}
}

async function confirmPublish() {
	const prompt = createInterface({
		input: process.stdin,
		output: process.stdout,
	});
	try {
		const reply = await prompt.question(
			`确认将以上内容公开到 ${repository} 的 main 分支？[y/N] `,
		);
		return /^y(es)?$/i.test(reply.trim());
	} finally {
		prompt.close();
	}
}

async function publish() {
	const target = verifyTarget();
	const head = git("rev-parse", "--verify", "HEAD");
	const upstream = git("ls-remote", target, "refs/heads/main").split(/\s/)[0];
	if (upstream)
		execFileSync("git", ["merge-base", "--is-ancestor", upstream, head]);
	prepareNotes();
	for (const task of ["check", "build"])
		execFileSync("pnpm", [task], { stdio: "inherit" });

	if (git("status", "--porcelain", "--", "content"))
		git("add", "-A", "--", "content");
	const staged = git("diff", "--cached", "--stat", "--", "content");
	const index = git("write-tree");
	if (head === upstream && !staged) {
		console.log("没有待发布的变更");
		return;
	}
	if (head !== upstream) {
		console.log("即将公开的本地提交和文件变更");
		execFileSync(
			"git",
			[
				"-c",
				"core.quotePath=false",
				"--no-pager",
				"log",
				"--oneline",
				"--stat",
				upstream ? `${upstream}..${head}` : head,
			],
			{ stdio: "inherit" },
		);
	}
	if (staged) console.log(`即将提交的公开内容\n${staged}`);
	if (!(await confirmPublish())) {
		console.log("已取消发布，保留本地修改和暂存状态");
		return;
	}
	if (
		verifyTarget() !== target ||
		git("rev-parse", "HEAD") !== head ||
		git("write-tree") !== index ||
		git("diff", "--name-only", "--", "content")
	)
		throw new Error("确认期间仓库发生变化，请重新执行发布");
	if (staged)
		git("commit", "--only", "-m", "content: 更新公开笔记", "--", "content");
	execFileSync(
		"git",
		["push", "--no-follow-tags", "origin", "HEAD:refs/heads/main"],
		{ stdio: "inherit" },
	);
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	publish().catch((error: Error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
}
