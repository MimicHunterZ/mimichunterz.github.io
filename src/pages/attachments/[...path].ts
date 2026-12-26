import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { APIRoute } from "astro";
import { lookup } from "mrmime";
import { loadVault } from "../../lib/vault";
export function getStaticPaths() {
	return loadVault().attachments.map(({ path }) => ({
		params: { path },
		props: { path },
	}));
}
export const GET: APIRoute = async ({ props }) => {
	const path = props.path as string;
	const bytes = await readFile(join("content", path));
	return new Response(new Uint8Array(bytes), {
		headers: { "Content-Type": lookup(path) || "application/octet-stream" },
	});
};
