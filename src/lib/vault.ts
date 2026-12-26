import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, posix } from "node:path";
import { parse } from "yaml";

export const sections = {
	tech: "技术研究",
	projects: "开源项目",
	life: "生活记录",
	notes: "知识库",
} as const;
export type Section = keyof typeof sections;
export interface Note {
	path: string;
	url: string;
	title: string;
	slug: string;
	date: string;
	brief: string;
	section: Section;
	folder: string;
	tags: string[];
	projectTags: string[];
	body: string;
}
export function splitNote(source: string) {
	const raw = source.replace(/^\uFEFF/, "");
	if (!/^---[ \t]*\r?\n/.test(raw))
		return {
			meta: {} as Record<string, unknown>,
			body: raw,
			header: undefined,
		};
	const match = raw.match(
		/^---[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m,
	);
	if (!match) throw new Error("缺少 YAML 属性的结束分隔线");
	const meta: unknown = parse(match[1]) ?? {};
	if (typeof meta !== "object" || Array.isArray(meta))
		throw new Error("YAML 属性应为键值对");
	return {
		meta: meta as Record<string, unknown>,
		body: raw.slice(match[0].length),
		header: match[1],
	};
}
function field(value: unknown, name: string) {
	if (value == null) return "";
	if (typeof value !== "string") throw new Error(`${name} 应为文本`);
	return value.trim();
}
function list(value: unknown, name: string) {
	if (Array.isArray(value))
		return value.map((item) => field(item, name)).filter(Boolean);
	const text = field(value, name);
	return text
		? text
				.split(/[,，]/)
				.map((x) => x.trim())
				.filter(Boolean)
		: [];
}
function dateOf(value: unknown, filename: string) {
	const date = field(value, "date");
	if (!date) {
		const time = statSync(filename).mtime;
		return [
			time.getFullYear(),
			String(time.getMonth() + 1).padStart(2, "0"),
			String(time.getDate()).padStart(2, "0"),
		].join("-");
	}
	const d = new Date(date);
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
		Number.isNaN(d.getTime()) ||
		d.toISOString().slice(0, 10) !== date
	)
		throw new Error("date 应为有效的 YYYY-MM-DD 日期");
	return date;
}
function noteInfo(path: string, source: string, filename: string) {
	const { meta, body } = splitNote(source);
	const title = field(meta.title, "title") || basename(path).slice(0, -3);
	const slug =
		field(meta.slug, "slug") ||
		basename(path).slice(0, -3).toLowerCase().replace(/\s+/g, "-");
	if (!slug || /[\\/%?#\s]/.test(slug) || slug === "." || slug === "..")
		throw new Error(
			"slug 需要是单段网址，不能含空白、百分号、斜线、问号或井号",
		);
	const folders = path.split("/").slice(0, -1);
	const section =
		(Object.keys(sections) as Section[]).find(
			(k) => sections[k] === folders[0],
		) ?? "notes";
	if (sections[section] === folders[0]) folders.shift();
	const prose = body.replace(
		/^`{3,}[^\n]*\n[\s\S]*?^`{3,}.*$|^~{3,}[^\n]*\n[\s\S]*?^~{3,}.*$|%%[\s\S]*?%%/gm,
		"",
	);
	const inline = Array.from(
		prose.replace(/`[^`]*`/g, "").matchAll(/(?:^|\s)#([\p{L}\p{N}_/-]+)/gu),
		(m) => m[1],
	);
	const properties = list(meta.tags, "tags").map((tag) =>
		tag.replace(/^#/, ""),
	);
	const tags = [...new Set([...properties, ...inline])];
	const projectTags = properties.filter((tag) => tag.startsWith("项目/"));
	const brief =
		field(meta.description, "description") ||
		prose
			.split(/\r?\n\s*\r?\n/)
			.map((t) => t.trim())
			.find((t) => t && !/^(?:#|!|\||<|>)/.test(t))
			?.replace(/!?\[\[([^\]|]+\|)?([^\]]+)\]\]/g, "$2")
			.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
			.replace(/[*`]|==/g, "")
			.replace(/\s+/g, " ") ||
		"";
	const note: Note = {
		path,
		slug,
		url: `/posts/${encodeURIComponent(slug)}/`,
		title,
		body,
		date: dateOf(meta.date, filename),
		section,
		folder: folders.join("/"),
		tags,
		projectTags,
		brief,
	};
	return { note, aliases: list(meta.aliases, "aliases") };
}
export function loadVault(root = join(process.cwd(), "content")) {
	const notes: Note[] = [];
	const files = new Map<string, { url: string; note?: Note }>();
	const names = new Map<string, Set<string>>();
	const slugs = new Map<string, string>();
	const attachments: { path: string; url: string }[] = [];
	const key = (s: string) => s.normalize("NFC").toLowerCase();
	function addName(name: string, path: string) {
		const k = key(name);
		const bucket = names.get(k) ?? new Set<string>();
		bucket.add(path);
		names.set(k, bucket);
	}
	function scan(dir: string) {
		for (const file of readdirSync(join(root, dir), { withFileTypes: true })) {
			if (file.name.startsWith(".")) continue;
			const path = posix.join(dir, file.name);
			if (file.isSymbolicLink())
				throw new Error(`公开库不能引用符号链接 ${path}`);
			if (file.isDirectory()) {
				scan(path);
				continue;
			}
			if (!file.isFile()) continue;
			const filename = join(root, path);
			if (files.has(key(path)))
				throw new Error(`存在大小写或编码冲突的路径 ${path}`);
			addName(file.name, path);
			if (!/\.md$/i.test(file.name)) {
				const url = `/attachments/${path.split("/").map(encodeURIComponent).join("/")}`;
				attachments.push({ path, url });
				files.set(key(path), { url });
				continue;
			}
			try {
				const { note, aliases } = noteInfo(
					path,
					readFileSync(filename, "utf8"),
					filename,
				);
				const duplicate = slugs.get(key(note.slug));
				if (duplicate)
					throw new Error(
						`与 ${duplicate} 的 slug 重复，请为其中一篇设置独立的 slug`,
					);
				slugs.set(key(note.slug), path);
				notes.push(note);
				files.set(key(path), { url: note.url, note });
				for (const name of [file.name.slice(0, -3), ...aliases])
					addName(name, path);
			} catch (err) {
				throw new Error(
					`${path} — ${err instanceof Error ? err.message : err}`,
				);
			}
		}
	}
	try {
		scan("");
	} catch (err) {
		if (
			(err as NodeJS.ErrnoException).code !== "ENOENT" ||
			(err as NodeJS.ErrnoException).path !== root
		)
			throw err;
	}
	notes.sort(
		(a, b) =>
			b.date.localeCompare(a.date) || a.path.localeCompare(b.path, "zh-CN"),
	);
	function resolve(from: string, target: string, _embed: boolean) {
		const link = decodeURIComponent(target.trim()).replace(/\\/g, "/");
		const relative = posix.join(dirname(from), link);
		const candidates = link.startsWith("/")
			? [link.slice(1)]
			: link.startsWith(".")
				? [relative]
				: [relative, link];
		for (const candidate of candidates) {
			const path = key(posix.normalize(candidate));
			const hit = files.get(path) ?? files.get(`${path}.md`);
			if (hit) return hit;
		}
		const choices = names.get(key(link));
		if (choices?.size === 1) {
			const hit = files.get(key([...choices][0]));
			if (hit) return hit;
		}
		throw new Error(
			`${from} → ${target}：${choices ? "名称重复，请使用完整路径" : "公开库中未找到链接或附件"}`,
		);
	}
	function articlesForProject(repository: string) {
		const target = key(`项目/${repository}`);
		return notes.filter((note) =>
			note.projectTags.some((tag) => key(tag) === target),
		);
	}
	return { notes, resolve, attachments, articlesForProject };
}
