export const mobileUse = {
	repo: "MobileUse",
	serial: "MH–01",
	platforms: "Android · iOS 模拟器 · Flutter",
	url: "/projects/mobileuse/",
	cover: "/projects/mobileuse.webp",
	github: "https://github.com/MimicHunterZ/MobileUse",
	description: "让编程 Agent 从界面定位源码，在应用内执行代码、检查状态。",
};

export const projects = [mobileUse];

export function projectUrl(tag: string) {
	return projects.find(
		(p) => `项目/${p.repo}`.toLowerCase() === tag.toLowerCase(),
	)?.url;
}
