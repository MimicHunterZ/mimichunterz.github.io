import { resolve, sep } from "node:path";
import { defineConfig } from "astro/config";

const vault = resolve("content") + sep;
export default defineConfig({
	site: "https://mimichunterz.github.io/",
	devToolbar: { enabled: false },
	vite: {
		build: {
			rolldownOptions: {
				output: {
					codeSplitting: {
						groups: [{ name: "three", test: /\/three\/build\// }],
					},
				},
			},
		},
		plugins: [
			{
				name: "obsidian-preview",
				configureServer(server) {
					server.watcher.add(vault);
					server.watcher.on("all", (_, filename) => {
						if (
							!filename.startsWith(vault) ||
							filename
								.slice(vault.length)
								.split(sep)
								.some((s) => s.startsWith("."))
						)
							return;
						server.watcher.emit("change", resolve("src/lib/vault.ts"));
					});
				},
			},
		],
	},
});
