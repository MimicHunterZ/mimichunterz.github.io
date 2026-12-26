export const mobileUse = {
	repo: "MobileUse",
	serial: "MH–01",
	platforms: "Android · iOS 模拟器 · Flutter",
	url: "/projects/mobileuse/",
	cover: "/projects/mobileuse.webp",
	github: "https://github.com/MimicHunterZ/MobileUse",
	description:
		"给编程 Agent 用的移动应用调试工具。它能从屏幕上的控件追到源码，也能直接在运行中的应用里执行代码，检查对象的状态。",
};

export const projects = [mobileUse];

export function projectUrl(tag: string) {
	return projects.find(
		(p) => `项目/${p.repo}`.toLowerCase() === tag.toLowerCase(),
	)?.url;
}
