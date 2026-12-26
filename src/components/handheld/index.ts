import { createPanorama } from "./panorama.js";

export type PostPreview = {
	title: string;
	tag: string;
	brief: string;
	date: string;
	url: string;
};

const daySky = createPanorama();
const device = document.querySelector<HTMLCanvasElement>("#device");
const data = document.querySelector("#post-data");
if (!device || !data?.textContent) throw new Error("缺少掌机或文章索引");
const posts: PostPreview[] = JSON.parse(data.textContent);
const context = device.getContext("webgl2", {
	alpha: true,
	antialias: true,
	powerPreference: "low-power",
});
if (context) {
	void import("./controls.ts").then(({ mountHandheld }) => {
		mountHandheld(device, context, daySky, posts);
	});
} else {
	document.querySelector(".controls")?.setAttribute("hidden", "");
	document.querySelector(".device-error")?.removeAttribute("hidden");
}
