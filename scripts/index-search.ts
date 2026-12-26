import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync("dist/posts")) {
	execFileSync("pagefind", ["--site", "dist", "--glob", "posts/**/*.html"], {
		stdio: "inherit",
	});
}
