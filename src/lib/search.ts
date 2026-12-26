interface Pagefind {
	search(
		query: string,
	): Promise<{ results: { data(): Promise<{ url: string }> }[] }>;
}
const field = document.querySelector<HTMLInputElement>(".rd-find");
const buttons = document.querySelectorAll<HTMLButtonElement>("[data-filter]");
const rows = Array.from(
	document.querySelectorAll<HTMLAnchorElement>(".rd-row"),
	(row) => ({
		row,
		labels: JSON.parse(row.dataset.labels || "[]") as string[],
		url: decodeURI(row.pathname),
		content: [row.textContent, row.dataset.labels, row.dataset.body]
			.join(" ")
			.toLowerCase(),
	}),
);
const blank = document.querySelector<HTMLElement>(".rd-blank");
const count = document.querySelector<HTMLElement>(".rd-count");
const params = new URLSearchParams(location.search);
let active = params.get("tag") || "";
let engine: Promise<Pagefind> | undefined;
let revision = 0;
async function render() {
	if (!count || !blank || !rows.length) return;
	const run = ++revision;
	const query = field?.value.trim().toLowerCase() || "";
	for (const button of buttons)
		button.setAttribute(
			"aria-pressed",
			String(active === button.dataset.filter),
		);
	const url = new URL(location.href);
	for (const [name, value] of [
		["tag", active],
		["q", field?.value.trim() || ""],
	]) {
		if (value) url.searchParams.set(name, value);
		else url.searchParams.delete(name);
	}
	history.replaceState(history.state, "", url);
	let hits = new Set<string>();
	let failure = false;
	if (query && import.meta.env.PROD) {
		const entry = "/pagefind/pagefind.js";
		try {
			engine ??= import(/* @vite-ignore */ entry);
			const { results } = await (await engine).search(query);
			if (run !== revision) return;
			const matches = await Promise.all(results.map((r) => r.data()));
			hits = new Set(
				matches.map((r) =>
					decodeURI(
						`${new URL(r.url, location.origin).pathname.replace(
							/(index\.html|\/)$/,
							"",
						)}/`,
					),
				),
			);
		} catch {
			engine = undefined;
			failure = true;
		}
	}
	if (run !== revision) return;
	let visible = 0;
	for (const { row, labels, content, url } of rows) {
		row.hidden = Boolean(
			(active && !labels.includes(active)) ||
				(query && !content.includes(query) && !hits.has(url)),
		);
		if (!row.hidden) visible++;
	}
	blank.hidden = visible > 0 && !failure;
	blank.textContent = failure
		? "全文索引加载失败，当前仅匹配标题、摘要和标签。"
		: "没有匹配的文章。";
	count.textContent = `${visible} 篇`;
}
for (const button of buttons)
	button.addEventListener("click", () => {
		active = button.dataset.filter || "";
		void render();
	});
if (field) {
	field.value = params.get("q") || "";
	field.addEventListener("input", render);
	field.form?.addEventListener("submit", (e) => {
		e.preventDefault();
		void render();
	});
	field.focus({ preventScroll: true });
}
void render();
