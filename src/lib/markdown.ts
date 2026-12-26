import rehypeShiki from "@shikijs/rehype";
import { slug } from "github-slugger";
import type { Element, ElementContent, Root, Text } from "hast";
import { toString as elementText } from "hast-util-to-string";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";

type Note = { path: string; body: string };
type Resolve = (
	from: string,
	target: string,
	embed: boolean,
) => { url: string; note?: Note };
const parse = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkMath)
	.use(remarkRehype, { allowDangerousHtml: true })
	.use(rehypeRaw);
const headings = unified().use(rehypeSlug);
const html = unified()
	.use(rehypeKatex)
	.use(rehypeShiki, {
		themes: { light: "github-light", dark: "github-dark" },
		defaultColor: false,
		langs: [],
		lazy: true,
		addLanguageClass: true,
	})
	.use(rehypeStringify);

const text = (value: string): Text => ({ type: "text", value });
const el = (
	tagName: string,
	properties: Element["properties"],
	children: ElementContent[],
): Element => ({ type: "element", tagName, properties, children });

function withoutComments(source: string) {
	if (!source.includes("%%")) return source;
	const protectedRanges: [number, number][] = [];
	visit(parse.parse(source), (node) => {
		if (
			!node.position ||
			!["inlineCode", "code", "inlineMath", "math"].includes(node.type)
		)
			return;
		const { start, end } = node.position;
		if (start.offset !== undefined && end.offset !== undefined)
			protectedRanges.push([start.offset, end.offset]);
	});
	let start = -1,
		last = 0,
		output = "";
	for (const token of source.matchAll(/(?<!\\)%%/g)) {
		const offset = token.index;
		if (protectedRanges.some(([a, b]) => a <= offset && offset < b)) continue;
		if (start < 0) start = offset;
		else {
			output += source.slice(last, start);
			last = offset + 2;
			start = -1;
		}
	}
	return output + source.slice(last);
}

function callout(node: Element) {
	const p = node.children.find((child) => child.type === "element");
	if (p?.tagName !== "p") return;
	const label = p.children[0];
	if (label?.type !== "text") return;
	const match = label.value.match(/^\[!([\w-]+)\]([+-]?)[ \t]*/);
	if (!match) return;
	const [, kind, fold] = match;
	label.value = label.value.slice(match[0].length);
	const title: ElementContent[] = [];
	while (p.children.length) {
		const child = p.children.shift();
		if (!child || (child.type === "element" && child.tagName === "br")) break;
		if (child.type === "text") {
			const i = child.value.indexOf("\n");
			if (i !== -1) {
				if (i) title.push(text(child.value.slice(0, i)));
				if (i + 1 < child.value.length)
					p.children.unshift(text(child.value.slice(i + 1)));
				break;
			}
			if (!child.value) continue;
		}
		title.push(child);
	}
	if (!title.length) title.push(text(kind.toUpperCase()));
	node.tagName = fold ? "details" : "aside";
	node.properties = {
		className: ["callout"],
		dataType: kind.toLowerCase(),
		open: fold === "+",
	};
	if (!p.children.length)
		node.children = node.children.filter((child) => child !== p);
	node.children.unshift(
		el(fold ? "summary" : "div", { className: ["callout-title"] }, title),
	);
}

function image(src: string, label: string) {
	const props: Element["properties"] = { src, alt: label, loading: "lazy" };
	const size = label.match(/(?:^|\|)(\d+)(?:x(\d+))?$/);
	if (size) {
		props.alt = label.slice(0, size.index);
		props.width = Number(size[1]);
		if (size[2]) props.height = Number(size[2]);
	}
	return el("img", props, []);
}

function section(tree: Root, id: string, note: string) {
	const start = tree.children.findIndex(
		(child) => child.type === "element" && child.properties.id === id,
	);
	const header = tree.children[start];
	if (header?.type !== "element")
		throw new Error(`找不到嵌入的章节 ${note}#${id}`);
	const end = tree.children.findIndex(
		(child, i) =>
			i > start &&
			child.type === "element" &&
			/^h[1-6]$/.test(child.tagName) &&
			child.tagName <= header.tagName,
	);
	tree.children = tree.children.slice(start, end < 0 ? undefined : end);
}

function expand(
	note: Note,
	resolve: Resolve,
	trail: string[],
	fragment: string,
	sourceUrl: string,
) {
	if (trail.includes(note.path))
		throw new Error(`笔记循环嵌入 ${[...trail, note.path].join(" → ")}`);
	const tree = parse.runSync(parse.parse(withoutComments(note.body)));
	headings.runSync(tree);
	if (fragment) section(tree, fragment, note.path);
	function target(
		raw: string,
		embed: boolean,
	): ReturnType<Resolve> & { anchor: string } {
		if (/^(?:[a-z][\w+.-]*:|\/)/i.test(raw)) return { url: raw, anchor: "" };
		const [path, ...rest] = raw.split("#");
		const anchor = slug(decodeURIComponent(rest.join("#")).trim());
		const result = path ? resolve(note.path, path, embed) : { url: sourceUrl };
		return {
			...result,
			anchor,
			url: result.url + (anchor ? `#${anchor}` : ""),
		};
	}

	function tokens(value: string): ElementContent[] {
		const result: ElementContent[] = [];
		let offset = 0;
		for (const item of value.matchAll(
			/(!?)\[\[([^\]\n]+)\]\]|==([^=\n]+)==/g,
		)) {
			const [raw, bang, body, mark] = item;
			if (item.index > offset)
				result.push(text(value.slice(offset, item.index)));
			offset = item.index + raw.length;
			if (mark) {
				result.push(el("mark", {}, [text(mark)]));
				continue;
			}
			const [key, ...aliases] = body.split("|");
			const label =
				aliases.join("|").trim() ||
				key.trim().replace(/^#/, "").replace(/\.md$/i, "");
			const { url, note: child, anchor } = target(key.trim(), Boolean(bang));
			if (!bang) result.push(el("a", { href: url }, [text(label)]));
			else if (child) {
				const nested = expand(
					child,
					resolve,
					[...trail, note.path],
					anchor,
					url.split("#")[0],
				);
				result.push(
					el("section", { className: ["note-embed"] }, [
						el("a", { href: url, className: ["note-source"] }, [text(label)]),
						...nested.children.filter((n) => n.type !== "doctype"),
					]),
				);
			} else result.push(image(url, label));
		}
		if (offset < value.length) result.push(text(value.slice(offset)));
		return result;
	}

	function transform(node: ElementContent): ElementContent[] {
		if (node.type === "text") return tokens(node.value);
		if (node.type !== "element") return [node];
		const { tagName, properties } = node;
		if (tagName === "pre") {
			const code = node.children[0];
			if (
				code?.type === "element" &&
				Array.isArray(code.properties.className) &&
				code.properties.className.includes("language-mermaid")
			) {
				return [
					el("pre", { className: ["mermaid"] }, [text(elementText(code))]),
				];
			}
			return [node];
		}
		if (["code", "script", "style", "textarea"].includes(tagName))
			return [node];
		if (tagName === "blockquote") callout(node);
		if (tagName === "a" && typeof properties.href === "string")
			properties.href = target(properties.href, false).url;
		if (tagName === "img" && typeof properties.src === "string") {
			const src = target(properties.src, true).url;
			const img = image(src, String(properties.alt ?? ""));
			node.properties = { ...properties, ...img.properties };
		}
		if (sourceUrl && /^h[1-6]$/.test(tagName)) delete properties.id;
		node.children = node.children.flatMap(transform);
		if (
			tagName !== "p" ||
			!node.children.some(
				(child) => child.type === "element" && child.tagName === "section",
			)
		)
			return [node];
		const split: ElementContent[] = [];
		let group: ElementContent[] = [];
		for (const child of node.children) {
			if (child.type === "element" && child.tagName === "section") {
				if (group.length) split.push(el("p", {}, group));
				split.push(child);
				group = [];
			} else group.push(child);
		}
		if (group.length) split.push(el("p", {}, group));
		return split;
	}

	tree.children = tree.children.flatMap((node) =>
		node.type === "doctype" ? [] : transform(node),
	);
	return tree;
}

export interface Heading {
	id: string;
	level: number;
	title: string;
}

export async function renderMarkdown(note: Note, resolve: Resolve) {
	const tree = expand(note, resolve, [], "", "");
	const toc: Heading[] = [];
	visit(tree, "element", (node, _, parent) => {
		if (!/^h[1-6]$/.test(node.tagName)) return;
		if (parent?.type === "element" && parent.properties.dataFootnotes) return;
		const { id } = node.properties;
		const title = elementText(node).trim();
		if (typeof id === "string" && id && title)
			toc.push({ id, level: Number(node.tagName[1]), title });
	});
	return { html: html.stringify(await html.run(tree)), toc };
}
