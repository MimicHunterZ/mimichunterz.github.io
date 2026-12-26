(() => {
	const root = document.documentElement;
	const bar = document.querySelector('meta[name="theme-color"]');
	const system = matchMedia("(prefers-color-scheme: dark)");
	const key = "pocket-journal-theme";
	let preference = "system";

	function apply() {
		const systemTheme = system.matches ? "dark" : "light";
		const theme = preference === "system" ? systemTheme : preference;
		for (const button of document.querySelectorAll("#theme-picker button")) {
			button.setAttribute("aria-pressed", String(button.value === preference));
		}
		if (root.dataset.theme === theme) return;
		root.dataset.theme = theme;
		bar.content = bar.dataset[theme];
		document.dispatchEvent(new Event("themechange"));
	}

	function restore() {
		try {
			const stored = localStorage.getItem(key);
			preference = stored === "dark" || stored === "light" ? stored : "system";
		} catch {
			// 浏览器禁用存储时，保留本页选择。
		}
		apply();
	}

	restore();
	system.addEventListener("change", apply);
	window.addEventListener("storage", (event) => {
		if (event.key === key || event.key === null) restore();
	});
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) restore();
	});

	document.addEventListener("DOMContentLoaded", () => {
		const picker = document.getElementById("theme-picker");
		const trigger = picker.querySelector("summary");
		function close() {
			picker.open = false;
			trigger.focus({ preventScroll: true });
		}
		for (const button of picker.querySelectorAll("button")) {
			button.addEventListener("click", () => {
				preference = button.value;
				try {
					localStorage.setItem(key, preference);
				} catch {
					// 浏览器禁用存储时，仍允许切换主题。
				}
				apply();
				close();
			});
		}
		function dismiss(event) {
			if (!picker.contains(event.target)) picker.open = false;
		}
		document.addEventListener("pointerdown", dismiss);
		document.addEventListener("focusin", dismiss);
		document.addEventListener(
			"keydown",
			(event) => {
				if (picker.open && event.key === "Escape") {
					event.stopPropagation();
					close();
				}
			},
			true,
		);
		apply();
	});
})();
