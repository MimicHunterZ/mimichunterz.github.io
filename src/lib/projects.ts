export const mobileUse = {
	repo: "MobileUse",
	serial: "MH–01",
	platforms: "Android · iOS 模拟器 · Flutter",
	url: "/projects/mobileuse/",
	cover: "/projects/mobileuse.svg",
	github: "https://github.com/MimicHunterZ/MobileUse",
	description:
		"让编程 Agent 在运行中的应用里找到控件，定位到对应的源码，再回到界面验证修改。",
};

export const projects = [mobileUse];

export function projectUrl(tag: string) {
	return projects.find(
		(p) => `项目/${p.repo}`.toLowerCase() === tag.toLowerCase(),
	)?.url;
}
