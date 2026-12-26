import cover from "../../public/projects/mobileuse.webp";
import preview from "../assets/mobileuse-preview.webp?inline";

export const mobileUse = {
	repo: "MobileUse",
	serial: "MH–01",
	platforms: "Android · iOS 模拟器 · Flutter",
	url: "/projects/mobileuse/",
	cover,
	preview,
	github: "https://github.com/MimicHunterZ/MobileUse",
	description:
		"为 Coding Agent 打造的移动应用运行态调试工具。从界面追溯源码，在应用内检查状态，通过实际操作验证修改。",
};

export const projects = [mobileUse];

export function projectUrl(tag: string) {
	return projects.find(
		(p) => `项目/${p.repo}`.toLowerCase() === tag.toLowerCase(),
	)?.url;
}
